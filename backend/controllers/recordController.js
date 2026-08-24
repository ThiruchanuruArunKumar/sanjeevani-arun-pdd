const db = require('../config/db');
const { createAuditLog, createNotification } = require('../utils/helpers');

// Helper to log status history for appointments
const logStatusHistory = async (appointmentId, previousStatus, newStatus, changedById, comment) => {
  await db.query(
    `INSERT INTO appointment_status_history (appointment_id, previous_status, new_status, changed_by, comment)
     VALUES ($1, $2, $3, $4, $5)`,
    [appointmentId, previousStatus, newStatus, changedById, comment]
  );
};

// 1. Doctor: Create Consultation and Prescription
const createConsultation = async (req, res) => {
  const {
    appointmentId,
    diagnosis,
    symptoms,
    clinicalNotes,
    tests,
    followUpInstructions,
    followUpDate,
    prescriptionItems // Array of { medicine_name, dosage, frequency, duration, before_food, instructions }
  } = req.body;

  try {
    // Fetch doctor details
    const docRes = await db.query('SELECT id, full_name, department_id FROM doctors WHERE user_id = $1', [req.user.id]);
    if (docRes.rows.length === 0) {
      return res.status(404).json({ message: 'Doctor profile not found.' });
    }
    const doctorId = docRes.rows[0].id;
    const docDeptId = docRes.rows[0].department_id;

    // Check appointment eligibility
    const apptRes = await db.query('SELECT status, patient_id, doctor_id, department_id FROM appointments WHERE id = $1', [appointmentId]);
    if (apptRes.rows.length === 0) {
      return res.status(404).json({ message: 'Appointment not found' });
    }
    const appt = apptRes.rows[0];

    // Enforce doctor assignment and department check
    if (appt.doctor_id !== doctorId || appt.department_id !== docDeptId) {
      return res.status(403).json({ message: 'Forbidden. You are not authorized to write consultations for this appointment.' });
    }

    if (appt.status === 'COMPLETED' || appt.status === 'CANCELLED') {
      return res.status(400).json({ message: `Cannot submit consultation. Appointment is already ${appt.status}.` });
    }

    await db.query('BEGIN');

    // 1. Insert Medical Record
    const recordRes = await db.query(
      `INSERT INTO medical_records (patient_id, doctor_id, department_id, appointment_id, diagnosis, symptoms, clinical_notes, tests, follow_up_instructions, follow_up_date)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id`,
      [appt.patient_id, doctorId, docDeptId, appointmentId, diagnosis, symptoms, clinicalNotes, tests, followUpInstructions, followUpDate || null]
    );
    const medicalRecordId = recordRes.rows[0].id;

    // 2. Insert Prescription if items are present
    let prescriptionId = null;
    let hasPrescription = Array.isArray(prescriptionItems) && prescriptionItems.length > 0;
    
    if (hasPrescription) {
      const prescRes = await db.query(
        `INSERT INTO prescriptions (medical_record_id, patient_id, doctor_id, appointment_id, status)
         VALUES ($1, $2, $3, $4, 'PENDING_ADMIN_APPROVAL') RETURNING id`,
        [medicalRecordId, appt.patient_id, doctorId, appointmentId]
      );
      prescriptionId = prescRes.rows[0].id;

      // Insert prescription items
      for (const item of prescriptionItems) {
        await db.query(
          `INSERT INTO prescription_items (prescription_id, medicine_name, dosage, frequency, duration, before_food, instructions)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [prescriptionId, item.medicineName, item.dosage, item.frequency, item.duration, item.beforeFood || false, item.instructions || '']
        );
      }
    }

    // 3. Update appointment status
    const nextStatus = hasPrescription ? 'PRESCRIPTION_PENDING' : 'COMPLETED';
    await db.query(
      'UPDATE appointments SET status = $1, updated_at = NOW() WHERE id = $2',
      [nextStatus, appointmentId]
    );

    // Log status history
    await logStatusHistory(
      appointmentId,
      appt.status,
      nextStatus,
      req.user.id,
      hasPrescription ? 'Consultation completed. Prescription submitted to Hospital Administrator.' : 'Consultation completed.'
    );

    await db.query('COMMIT');

    // Notify patient
    const patUserRes = await db.query('SELECT user_id FROM patients WHERE id = $1', [appt.patient_id]);
    const patientUserId = patUserRes.rows[0].user_id;
    await createNotification(
      patientUserId,
      `Your consultation with Dr. ${docRes.rows[0].full_name} is complete.${hasPrescription ? ' Prescription is pending administrator approval.' : ''}`,
      'CONSULTATION_COMPLETED',
      appointmentId
    );

    // Notify Admins if prescription is pending
    if (hasPrescription) {
      const admins = await db.query("SELECT id FROM users WHERE role = 'ADMIN'");
      for (const admin of admins.rows) {
        await createNotification(
          admin.id,
          `Prescription from Dr. ${docRes.rows[0].full_name} awaits your approval.`,
          'PRESCRIPTION_AWAITING_APPROVAL',
          prescriptionId
        );
      }
    }

    // Audit log
    await createAuditLog(
      req.user.id,
      'DOCTOR',
      'CREATE_CONSULTATION',
      'medical_records',
      medicalRecordId,
      `Created medical record and ${hasPrescription ? 'prescription' : 'consultation notes'} for appointment ID ${appointmentId}`
    );

    res.status(201).json({
      message: 'Consultation successfully recorded!',
      medicalRecordId,
      prescriptionId
    });

  } catch (error) {
    await db.query('ROLLBACK');
    console.error('Error creating consultation:', error);
    res.status(500).json({ message: 'Server error saving consultation details' });
  }
};

// 2. Get medical records list (Privacy-enforced)
const getMedicalRecords = async (req, res) => {
  const role = req.user.role;
  const { patientId } = req.query; // Querying another patient's records (for family)

  try {
    if (role === 'ADMIN') {
      // Admin sees everything
      const records = await db.query(
        `SELECT mr.*, p.full_name as patient_name, p.patient_id as patient_id_str,
                d.full_name as doctor_name, dept.name as department_name
         FROM medical_records mr
         JOIN patients p ON mr.patient_id = p.id
         JOIN doctors d ON mr.doctor_id = d.id
         JOIN departments dept ON mr.department_id = dept.id
         ORDER BY mr.created_at DESC`
      );
      return res.json(records.rows);

    } else if (role === 'DOCTOR') {
      // Doctor sees records for patients they are authorized for (assigned patients)
      const docRes = await db.query('SELECT id FROM doctors WHERE user_id = $1', [req.user.id]);
      const doctorId = docRes.rows[0].id;

      // If a specific patientId is requested, filter to that patient
      // but still verify the doctor has at least one appointment with them
      let doctorQuery = `
        SELECT mr.*, p.full_name as patient_name, p.patient_id as patient_id_str,
                d.full_name as doctor_name, dept.name as department_name,
                pr.id as prescription_id, pr.status as prescription_status
         FROM medical_records mr
         JOIN patients p ON mr.patient_id = p.id
         JOIN doctors d ON mr.doctor_id = d.id
         JOIN departments dept ON mr.department_id = dept.id
         LEFT JOIN prescriptions pr ON pr.medical_record_id = mr.id
         -- Restrict to patients that have at least one appointment with this doctor
         WHERE p.id IN (SELECT DISTINCT patient_id FROM appointments WHERE doctor_id = $1)
      `;
      const doctorParams = [doctorId];

      if (patientId) {
        doctorQuery += ` AND mr.patient_id = $2`;
        doctorParams.push(parseInt(patientId));
      }

      doctorQuery += ` ORDER BY mr.created_at DESC`;

      const records = await db.query(doctorQuery, doctorParams);
      return res.json(records.rows);

    } else if (role === 'PATIENT') {
      const patRes = await db.query('SELECT id FROM patients WHERE user_id = $1', [req.user.id]);
      const currentPatientId = patRes.rows[0].id;

      let targetId = currentPatientId;

      if (patientId && parseInt(patientId) !== currentPatientId) {
        // Checking family member's records
        // Enforce boundary check
        const shareCheck = await db.query(
          `SELECT fp.share_history 
           FROM family_connections fc
           JOIN family_permissions fp ON fp.connection_id = fc.id
           WHERE fc.status = 'ACCEPTED' 
             AND fp.sharer_id = $1 -- The owner of records
             AND (
                 (fc.requester_id = $1 AND fc.target_id = $2)
                 OR (fc.target_id = $1 AND fc.requester_id = $2)
             )
             AND fp.share_history = true`,
          [patientId, currentPatientId]
        );

        if (shareCheck.rows.length === 0) {
          return res.status(403).json({ message: 'Access denied. You do not have permission to view this family member\'s visit history.' });
        }
        targetId = parseInt(patientId);
      }

      const records = await db.query(
        `SELECT mr.*, d.full_name as doctor_name, dept.name as department_name,
                pr.id as prescription_id, pr.status as prescription_status
         FROM medical_records mr
         JOIN doctors d ON mr.doctor_id = d.id
         JOIN departments dept ON mr.department_id = dept.id
         LEFT JOIN prescriptions pr ON pr.medical_record_id = mr.id
         WHERE mr.patient_id = $1
         ORDER BY mr.created_at DESC`,
        [targetId]
      );
      return res.json(records.rows);
    }

  } catch (error) {
    console.error('Error fetching medical records:', error);
    res.status(500).json({ message: 'Server error listing medical records.' });
  }
};

// 3. Get single medical record detail (including prescription items)
const getMedicalRecordById = async (req, res) => {
  const { id } = req.params;

  try {
    const recordRes = await db.query(
      `SELECT mr.*, p.full_name as patient_name, p.patient_id as patient_id_str, p.dob, p.gender,
              d.full_name as doctor_name, d.qualification as doctor_qual,
              dept.name as department_name
       FROM medical_records mr
       JOIN patients p ON mr.patient_id = p.id
       JOIN doctors d ON mr.doctor_id = d.id
       JOIN departments dept ON mr.department_id = dept.id
       WHERE mr.id = $1`,
      [id]
    );

    if (recordRes.rows.length === 0) {
      return res.status(404).json({ message: 'Medical record not found.' });
    }

    const record = recordRes.rows[0];

    // Access authorization check
    if (req.user.role === 'PATIENT') {
      const patRes = await db.query('SELECT id FROM patients WHERE user_id = $1', [req.user.id]);
      const currentPatientId = patRes.rows[0].id;

      if (record.patient_id !== currentPatientId) {
        const shareCheck = await db.query(
          `SELECT fp.share_history 
           FROM family_connections fc
           JOIN family_permissions fp ON fp.connection_id = fc.id
           WHERE fc.status = 'ACCEPTED' 
             AND fp.sharer_id = $1 
             AND (
                 (fc.requester_id = $1 AND fc.target_id = $2)
                 OR (fc.target_id = $1 AND fc.requester_id = $2)
             )
             AND fp.share_history = true`,
          [record.patient_id, currentPatientId]
        );

        if (shareCheck.rows.length === 0) {
          return res.status(403).json({ message: 'Access denied. You do not have permission to view this medical record.' });
        }
      }
    } else if (req.user.role === 'DOCTOR') {
      // Doctor must check if they are authorized for this patient
      const docRes = await db.query('SELECT id FROM doctors WHERE user_id = $1', [req.user.id]);
      const currentDoctorId = docRes.rows[0].id;

      const authCheck = await db.query(
        'SELECT id FROM appointments WHERE doctor_id = $1 AND patient_id = $2',
        [currentDoctorId, record.patient_id]
      );
      if (authCheck.rows.length === 0 && record.doctor_id !== currentDoctorId) {
        return res.status(403).json({ message: 'Access denied. You can only view records of your own patients.' });
      }
    }

    // Get prescription and items
    const prescRes = await db.query('SELECT * FROM prescriptions WHERE medical_record_id = $1', [id]);
    let prescription = null;
    let prescriptionItems = [];

    if (prescRes.rows.length > 0) {
      prescription = prescRes.rows[0];
      const itemsRes = await db.query('SELECT * FROM prescription_items WHERE prescription_id = $1', [prescription.id]);
      prescriptionItems = itemsRes.rows;
    }

    res.json({
      record,
      prescription,
      prescriptionItems
    });

  } catch (error) {
    console.error('Error fetching medical record details:', error);
    res.status(500).json({ message: 'Server error retrieving clinical record details' });
  }
};

// 4. Get Prescriptions (Role-isolated, privacy-enforced)
const getPrescriptions = async (req, res) => {
  const role = req.user.role;
  const { patientId } = req.query; // Querying family prescriptions

  try {
    if (role === 'ADMIN') {
      const list = await db.query(
        `SELECT pr.*, p.full_name as patient_name, p.patient_id as patient_id_str,
                d.full_name as doctor_name
         FROM prescriptions pr
         JOIN patients p ON pr.patient_id = p.id
         JOIN doctors d ON pr.doctor_id = d.id
         ORDER BY pr.created_at DESC`
      );
      return res.json(list.rows);

    } else if (role === 'DOCTOR') {
      const docRes = await db.query('SELECT id FROM doctors WHERE user_id = $1', [req.user.id]);
      const doctorId = docRes.rows[0].id;

      const list = await db.query(
        `SELECT pr.*, p.full_name as patient_name, p.patient_id as patient_id_str
         FROM prescriptions pr
         JOIN patients p ON pr.patient_id = p.id
         WHERE pr.doctor_id = $1
         ORDER BY pr.created_at DESC`,
        [doctorId]
      );
      return res.json(list.rows);

    } else if (role === 'PATIENT') {
      const patRes = await db.query('SELECT id FROM patients WHERE user_id = $1', [req.user.id]);
      const currentPatientId = patRes.rows[0].id;

      let targetId = currentPatientId;

      if (patientId && parseInt(patientId) !== currentPatientId) {
        // Enforce family permissions
        const shareCheck = await db.query(
          `SELECT fp.share_prescriptions 
           FROM family_connections fc
           JOIN family_permissions fp ON fp.connection_id = fc.id
           WHERE fc.status = 'ACCEPTED' 
             AND fp.sharer_id = $1 
             AND (
                 (fc.requester_id = $1 AND fc.target_id = $2)
                 OR (fc.target_id = $1 AND fc.requester_id = $2)
             )
             AND fp.share_prescriptions = true`,
          [patientId, currentPatientId]
        );

        if (shareCheck.rows.length === 0) {
          return res.status(403).json({ message: 'Access denied. You do not have permission to view this family member\'s prescriptions.' });
        }
        targetId = parseInt(patientId);
      }

      // Patients see ALL prescriptions (PENDING_ADMIN_APPROVAL, APPROVED, REJECTED)
      // so they can track the full medication lifecycle, not just approved ones
      const list = await db.query(
        `SELECT pr.*, d.full_name as doctor_name,
                mr.diagnosis, mr.created_at as consultation_date
         FROM prescriptions pr
         JOIN doctors d ON pr.doctor_id = d.id
         LEFT JOIN medical_records mr ON pr.medical_record_id = mr.id
         WHERE pr.patient_id = $1
         ORDER BY pr.created_at DESC`,
        [targetId]
      );
      return res.json(list.rows);
    }
  } catch (error) {
    console.error('Error listing prescriptions:', error);
    res.status(500).json({ message: 'Server error listing prescriptions' });
  }
};

// 5. Admin: Approve/Reject Prescription
const respondToPrescription = async (req, res) => {
  const { id } = req.params; // Prescription ID
  const { action, adminNotes } = req.body; // action: APPROVED or REJECTED

  if (!['APPROVED', 'REJECTED'].includes(action)) {
    return res.status(400).json({ message: 'Invalid action. Must be APPROVED or REJECTED.' });
  }

  try {
    const prescRes = await db.query(
      `SELECT pr.*, p.user_id as patient_user_id, d.user_id as doctor_user_id, d.full_name as doctor_name
       FROM prescriptions pr
       JOIN patients p ON pr.patient_id = p.id
       JOIN doctors d ON pr.doctor_id = d.id
       WHERE pr.id = $1`,
      [id]
    );

    if (prescRes.rows.length === 0) {
      return res.status(404).json({ message: 'Prescription record not found.' });
    }

    const prescription = prescRes.rows[0];

    if (prescription.status !== 'PENDING_ADMIN_APPROVAL') {
      return res.status(400).json({ message: `Cannot change status. Prescription status is already ${prescription.status}.` });
    }

    await db.query('BEGIN');

    // Update prescription
    await db.query(
      `UPDATE prescriptions 
       SET status = $1, admin_notes = $2, updated_at = NOW() 
       WHERE id = $3`,
      [action, adminNotes || '', id]
    );

    // Update appointment status to COMPLETED if approved, or CORRECTION_REQUESTED if rejected
    const apptStatus = action === 'APPROVED' ? 'COMPLETED' : 'PRESCRIPTION_PENDING';
    await db.query('UPDATE appointments SET status = $1, updated_at = NOW() WHERE id = $2', [apptStatus, prescription.appointment_id]);

    // Log status history
    await logStatusHistory(
      prescription.appointment_id,
      'PRESCRIPTION_PENDING',
      apptStatus,
      req.user.id,
      `Hospital Administrator ${action === 'APPROVED' ? 'Approved' : 'Rejected'} prescription. Notes: ${adminNotes || 'None'}`
    );

    await db.query('COMMIT');

    // Notify patient
    await createNotification(
      prescription.patient_user_id,
      `Your prescription from Dr. ${prescription.doctor_name} has been ${action === 'APPROVED' ? 'approved' : 'rejected'} by the administrator.`,
      action === 'APPROVED' ? 'PRESCRIPTION_APPROVED' : 'PRESCRIPTION_REJECTED',
      id
    );

    // Notify doctor
    await createNotification(
      prescription.doctor_user_id,
      `Prescription for appointment ID ${prescription.appointment_id} has been ${action === 'APPROVED' ? 'approved' : 'rejected'} by the administrator.`,
      action === 'APPROVED' ? 'PRESCRIPTION_APPROVED' : 'PRESCRIPTION_REJECTED',
      id
    );

    // Audit log
    await createAuditLog(
      req.user.id,
      'ADMIN',
      action === 'APPROVED' ? 'APPROVE_PRESCRIPTION' : 'REJECT_PRESCRIPTION',
      'prescriptions',
      id,
      `Hospital Administrator ${action === 'APPROVED' ? 'Approved' : 'Rejected'} prescription ID ${id}.`
    );

    res.json({ message: `Prescription has been successfully ${action.toLowerCase()}.` });

  } catch (error) {
    await db.query('ROLLBACK');
    console.error('Error processing prescription response:', error);
    res.status(500).json({ message: 'Server error processing prescription response.' });
  }
};

module.exports = {
  createConsultation,
  getMedicalRecords,
  getMedicalRecordById,
  getPrescriptions,
  respondToPrescription
};
