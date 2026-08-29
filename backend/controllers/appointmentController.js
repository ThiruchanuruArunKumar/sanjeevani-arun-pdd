const db = require('../config/db');
const { createAuditLog, createNotification } = require('../utils/helpers');

// Helper to log status history
const logStatusHistory = async (appointmentId, previousStatus, newStatus, changedById, comment) => {
  await db.query(
    `INSERT INTO appointment_status_history (appointment_id, previous_status, new_status, changed_by, comment)
     VALUES ($1, $2, $3, $4, $5)`,
    [appointmentId, previousStatus, newStatus, changedById, comment]
  );
};

// 1. Patient: Request Appointment
const requestAppointment = async (req, res) => {
  const {
    symptoms,
    condition,
    severity,
    description,
    preferredDate,
    preferredTime,
    sufferingDays,
    suffering_days
  } = req.body;

  try {
    // Get patient profile ID
    const patRes = await db.query('SELECT id, full_name FROM patients WHERE user_id = $1', [req.user.id]);
    if (patRes.rows.length === 0) {
      return res.status(404).json({ message: 'Patient profile not found.' });
    }
    const patientId = patRes.rows[0].id;
    const patientName = patRes.rows[0].full_name;

    const status = 'SUBMITTED_TO_ADMIN';
    const sufferingVal = sufferingDays || suffering_days || null;

    // Insert appointment
    const newAppt = await db.query(
      `INSERT INTO appointments (patient_id, symptoms, condition, severity, description, preferred_date, preferred_time, status, suffering_days)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
      [patientId, symptoms, condition || symptoms, severity, description, preferredDate, preferredTime, status, sufferingVal]
    );
    const appointmentId = newAppt.rows[0].id;

    // Log status history
    await logStatusHistory(appointmentId, null, status, req.user.id, 'Appointment requested by patient.');

    // Create notifications for Admins
    const admins = await db.query("SELECT id FROM users WHERE role = 'ADMIN'");
    for (const admin of admins.rows) {
      await createNotification(
        admin.id,
        `New Appointment request: ${patientName} complains of ${condition || symptoms} (${severity} severity).`,
        'NEW_APPOINTMENT_REQUEST',
        appointmentId
      );
    }

    // Audit log
    await createAuditLog(
      req.user.id,
      'PATIENT',
      'REQUEST_APPOINTMENT',
      'appointments',
      appointmentId,
      `Requested appointment with severity ${severity}.`
    );

    res.status(201).json({ message: 'Appointment requested successfully!', appointmentId });

  } catch (error) {
    console.error('Error requesting appointment:', error);
    res.status(500).json({ message: 'Server error requesting appointment.' });
  }
};

// 2. Get appointments (Role-isolated)
const getAppointments = async (req, res) => {
  const role = req.user.role;

  try {
    if (role === 'ADMIN') {
      // Admin sees everything, with filters
      const { departmentId, doctorId, status, date } = req.query;
      let queryStr = `
        SELECT a.*, p.full_name as patient_name, p.patient_id as patient_id_str, p.dob, p.gender, p.phone, p.blood_group,
               d.full_name as doctor_name, dept.name as department_name
        FROM appointments a
        JOIN patients p ON a.patient_id = p.id
        LEFT JOIN doctors d ON a.doctor_id = d.id
        LEFT JOIN departments dept ON a.department_id = dept.id
        WHERE 1=1
      `;
      const params = [];
      let paramCount = 1;

      if (departmentId) {
        queryStr += ` AND a.department_id = $${paramCount++}`;
        params.push(departmentId);
      }
      if (doctorId) {
        queryStr += ` AND a.doctor_id = $${paramCount++}`;
        params.push(doctorId);
      }
      if (status) {
        queryStr += ` AND a.status = $${paramCount++}`;
        params.push(status);
      }
      if (date) {
        queryStr += ` AND a.preferred_date = $${paramCount++}`;
        params.push(date);
      }

      queryStr += ' ORDER BY a.created_at DESC';

      const appts = await db.query(queryStr, params);
      return res.json(appts.rows);

    } else if (role === 'DOCTOR') {
      // Doctor sees ONLY assigned appointments in their own department
      const docRes = await db.query('SELECT id, department_id FROM doctors WHERE user_id = $1', [req.user.id]);
      if (docRes.rows.length === 0) {
        return res.status(404).json({ message: 'Doctor profile not found.' });
      }
      const doctorId = docRes.rows[0].id;
      const deptId = docRes.rows[0].department_id;

      // Doctor is restricted: must match doctor_id AND department_id
      const appts = await db.query(
        `SELECT a.*, p.full_name as patient_name, p.patient_id as patient_id_str, p.dob, p.gender,
                dept.name as department_name
         FROM appointments a
         JOIN patients p ON a.patient_id = p.id
         LEFT JOIN departments dept ON a.department_id = dept.id
         WHERE a.doctor_id = $1
         ORDER BY a.created_at DESC`,
        [doctorId]
      );
      return res.json(appts.rows);

    } else if (role === 'PATIENT') {
      // Patient sees their own appointments
      const patRes = await db.query('SELECT id FROM patients WHERE user_id = $1', [req.user.id]);
      if (patRes.rows.length === 0) {
        return res.status(404).json({ message: 'Patient profile not found.' });
      }
      const patientId = patRes.rows[0].id;

      const appts = await db.query(
        `SELECT a.*, d.full_name as doctor_name, dept.name as department_name
         FROM appointments a
         LEFT JOIN doctors d ON a.doctor_id = d.id
         LEFT JOIN departments dept ON a.department_id = dept.id
         WHERE a.patient_id = $1
         ORDER BY a.created_at DESC`,
        [patientId]
      );
      return res.json(appts.rows);
    }

  } catch (error) {
    console.error('Error fetching appointments:', error);
    res.status(500).json({ message: 'Server error fetching appointments.' });
  }
};

// 3. Get appointment details (with history timeline)
const getAppointmentById = async (req, res) => {
  const { id } = req.params;

  try {
    // 1. Fetch appointment details
    const apptRes = await db.query(
      `SELECT a.*, p.full_name as patient_name, p.patient_id as patient_id_str, p.dob, p.gender, p.blood_group,
              p.user_id as patient_user_id,
              d.full_name as doctor_name, d.qualification as doctor_qual, d.user_id as doctor_user_id,
              dept.name as department_name
       FROM appointments a
       JOIN patients p ON a.patient_id = p.id
       LEFT JOIN doctors d ON a.doctor_id = d.id
       LEFT JOIN departments dept ON a.department_id = dept.id
       WHERE a.id = $1`,
      [id]
    );

    if (apptRes.rows.length === 0) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    const appt = apptRes.rows[0];

    // 2. Validate Access Control
    if (req.user.role === 'PATIENT') {
      const patRes = await db.query('SELECT id FROM patients WHERE user_id = $1', [req.user.id]);
      const currentPatientId = patRes.rows[0].id;

      // Access is allowed if:
      // a) Patient owns the appointment
      // b) Patient is connected to the owner via family connections and has permission to share history
      if (appt.patient_id !== currentPatientId) {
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
          [appt.patient_id, currentPatientId]
        );

        if (shareCheck.rows.length === 0) {
          return res.status(403).json({ message: 'Access denied. You do not have permission to view this family member\'s clinical records.' });
        }
      }
    } else if (req.user.role === 'DOCTOR') {
      const docRes = await db.query('SELECT id, department_id FROM doctors WHERE user_id = $1', [req.user.id]);
      const currentDoctorId = docRes.rows[0].id;
      const docDeptId = docRes.rows[0].department_id;

      // Doctor must be assigned AND match the department of the appointment
      if (appt.doctor_id !== currentDoctorId || appt.department_id !== docDeptId) {
        return res.status(403).json({ message: 'Access Denied. You are not authorized to view this case.' });
      }
    }

    // 3. Fetch status history timeline
    const historyRes = await db.query(
      `SELECT ash.*, u.role as changer_role,
              CASE 
                WHEN u.role = 'ADMIN' THEN 'Hospital Administrator'
                WHEN u.role = 'DOCTOR' THEN 'Doctor'
                ELSE 'Patient'
              END as changer_title
       FROM appointment_status_history ash
       JOIN users u ON ash.changed_by = u.id
       WHERE ash.appointment_id = $1
       ORDER BY ash.created_at ASC`,
      [id]
    );

    // 4. Check if medical record / prescription exists
    const recordRes = await db.query('SELECT id FROM medical_records WHERE appointment_id = $1', [id]);
    const recordId = recordRes.rows.length > 0 ? recordRes.rows[0].id : null;

    res.json({
      appointment: appt,
      history: historyRes.rows,
      medicalRecordId: recordId
    });

  } catch (error) {
    console.error('Error fetching appointment details:', error);
    res.status(500).json({ message: 'Server error fetching appointment details' });
  }
};

// 4. Admin: Assign Case (Triage)
const assignAppointment = async (req, res) => {
  const { id } = req.params;
  const { departmentId, doctorId, comment } = req.body;

  try {
    // 1. Fetch current appointment details
    const apptCheck = await db.query('SELECT status, patient_id FROM appointments WHERE id = $1', [id]);
    if (apptCheck.rows.length === 0) {
      return res.status(404).json({ message: 'Appointment not found' });
    }
    const currentStatus = apptCheck.rows[0].status;
    const patientId = apptCheck.rows[0].patient_id;

    // Verify doctor exists and belongs to the department
    const doctorCheck = await db.query(
      'SELECT id, user_id, full_name, department_id FROM doctors WHERE id = $1 AND department_id = $2',
      [doctorId, departmentId]
    );
    if (doctorCheck.rows.length === 0) {
      return res.status(400).json({ message: 'Selected doctor is not registered in the selected department.' });
    }
    const doctor = doctorCheck.rows[0];

    // Begin transaction
    await db.query('BEGIN');

    // Update appointment
    const nextStatus = 'DOCTOR_ASSIGNED';
    await db.query(
      `UPDATE appointments 
       SET department_id = $1, doctor_id = $2, status = $3, updated_at = NOW() 
       WHERE id = $4`,
      [departmentId, doctorId, nextStatus, id]
    );

    // Log history
    await logStatusHistory(id, currentStatus, nextStatus, req.user.id, comment || `Assigned to Doctor: ${doctor.full_name}`);

    await db.query('COMMIT');

    // Notify Doctor
    await createNotification(
      doctor.user_id,
      `New Case Assigned: You have been assigned to review an appointment case.`,
      'APPOINTMENT_ASSIGNED',
      id
    );

    // Fetch patient user ID to notify
    const patUserRes = await db.query('SELECT user_id FROM patients WHERE id = $1', [patientId]);
    await createNotification(
      patUserRes.rows[0].user_id,
      `Your appointment is being reviewed. Assigned to Dr. ${doctor.full_name}.`,
      'DOCTOR_ASSIGNED',
      id
    );

    // Audit
    await createAuditLog(
      req.user.id,
      'ADMIN',
      'ASSIGN_APPOINTMENT',
      'appointments',
      id,
      `Assigned appointment ID ${id} to Doctor ${doctor.full_name} (Dept ID ${departmentId}).`
    );

    res.json({ message: 'Case assigned successfully!' });

  } catch (error) {
    await db.query('ROLLBACK');
    console.error('Error assigning appointment:', error);
    res.status(500).json({ message: 'Server error assigning case' });
  }
};

// 5. Doctor: Accept/Reject Assignment
const respondToAssignment = async (req, res) => {
  const { id } = req.params;
  const { action, scheduledDate, scheduledTime, meetingInstructions, comment } = req.body; // action: ACCEPT or REJECT

  if (!['ACCEPT', 'REJECT'].includes(action)) {
    return res.status(400).json({ message: 'Invalid action. Must be ACCEPT or REJECT.' });
  }

  try {
    // Get doctor profile ID
    const docRes = await db.query('SELECT id, full_name, department_id FROM doctors WHERE user_id = $1', [req.user.id]);
    if (docRes.rows.length === 0) {
      return res.status(404).json({ message: 'Doctor profile not found.' });
    }
    const doctorId = docRes.rows[0].id;
    const docDeptId = docRes.rows[0].department_id;

    // Fetch appointment and check permissions
    const apptRes = await db.query('SELECT status, patient_id, doctor_id, department_id FROM appointments WHERE id = $1', [id]);
    if (apptRes.rows.length === 0) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    const appt = apptRes.rows[0];

    // Enforce doctor and department boundary check
    if (appt.doctor_id !== doctorId || appt.department_id !== docDeptId) {
      return res.status(403).json({ message: 'Forbidden. You are not authorized to respond to this assignment.' });
    }

    if (appt.status !== 'DOCTOR_ASSIGNED') {
      return res.status(400).json({ message: `Cannot respond. Current status is ${appt.status}.` });
    }

    await db.query('BEGIN');

    let nextStatus;
    if (action === 'ACCEPT') {
      if (!scheduledDate || !scheduledTime) {
        await db.query('ROLLBACK');
        return res.status(400).json({ message: 'Scheduled date and time are required to accept the appointment.' });
      }

      nextStatus = 'APPOINTMENT_SCHEDULED';
      await db.query(
        `UPDATE appointments 
         SET status = $1, scheduled_date = $2, scheduled_time = $3, meeting_instructions = $4, updated_at = NOW() 
         WHERE id = $5`,
        [nextStatus, scheduledDate, scheduledTime, meetingInstructions, id]
      );
      
      await logStatusHistory(id, appt.status, nextStatus, req.user.id, comment || `Accepted & Scheduled for ${scheduledDate} at ${scheduledTime}.`);
    } else {
      nextStatus = 'DOCTOR_REJECTED';
      await db.query(
        `UPDATE appointments SET status = $1, doctor_id = NULL, updated_at = NOW() WHERE id = $2`,
        [nextStatus, id]
      );
      
      await logStatusHistory(id, appt.status, nextStatus, req.user.id, comment || 'Doctor rejected assignment request.');
    }

    await db.query('COMMIT');

    // Notify patient
    const patUserRes = await db.query('SELECT user_id FROM patients WHERE id = $1', [appt.patient_id]);
    const patientUserId = patUserRes.rows[0].user_id;

    if (action === 'ACCEPT') {
      await createNotification(
        patientUserId,
        `Your appointment with Dr. ${docRes.rows[0].full_name} has been scheduled for ${scheduledDate} at ${scheduledTime}.`,
        'APPOINTMENT_SCHEDULED',
        id
      );
    } else {
      // Notify Admin
      const admins = await db.query("SELECT id FROM users WHERE role = 'ADMIN'");
      for (const admin of admins.rows) {
        await createNotification(
          admin.id,
          `Dr. ${docRes.rows[0].full_name} rejected appointment assignment ID ${id}.`,
          'DOCTOR_REJECTED',
          id
        );
      }
    }

    // Audit log
    await createAuditLog(
      req.user.id,
      'DOCTOR',
      action === 'ACCEPT' ? 'ACCEPT_ASSIGNMENT' : 'REJECT_ASSIGNMENT',
      'appointments',
      id,
      `${action === 'ACCEPT' ? 'Accepted' : 'Rejected'} appointment ID ${id}.`
    );

    res.json({ message: `Response processed successfully: ${action}` });

  } catch (error) {
    await db.query('ROLLBACK');
    console.error('Error responding to assignment:', error);
    res.status(500).json({ message: 'Server error processing assignment response.' });
  }
};

// 6. Patient/Admin: Cancel Appointment
const cancelAppointment = async (req, res) => {
  const { id } = req.params;
  const { reason } = req.body;

  try {
    const apptRes = await db.query(
      `SELECT a.*, p.user_id as patient_user_id, d.user_id as doctor_user_id 
       FROM appointments a
       JOIN patients p ON a.patient_id = p.id
       LEFT JOIN doctors d ON a.doctor_id = d.id
       WHERE a.id = $1`,
      [id]
    );

    if (apptRes.rows.length === 0) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    const appt = apptRes.rows[0];

    // Auth check: Admin or the Patient who requested it
    if (req.user.role === 'PATIENT' && appt.patient_user_id !== req.user.id) {
      return res.status(403).json({ message: 'Access denied. You cannot cancel this appointment.' });
    }

    if (appt.status === 'COMPLETED' || appt.status === 'CANCELLED') {
      return res.status(400).json({ message: `Cannot cancel an appointment that is already ${appt.status}.` });
    }

    const nextStatus = 'CANCELLED';
    await db.query('BEGIN');

    await db.query(
      `UPDATE appointments SET status = $1, cancel_reason = $2, updated_at = NOW() WHERE id = $3`,
      [nextStatus, reason || 'Cancelled by user', id]
    );

    await logStatusHistory(id, appt.status, nextStatus, req.user.id, reason || 'Cancelled');

    await db.query('COMMIT');

    // Notify parties
    if (req.user.role === 'PATIENT') {
      // Notify Doctor if assigned
      if (appt.doctor_user_id) {
        await createNotification(
          appt.doctor_user_id,
          `Appointment ID ${id} was cancelled by the patient.`,
          'APPOINTMENT_CANCELLED',
          id
        );
      }
      // Notify Admin
      const admins = await db.query("SELECT id FROM users WHERE role = 'ADMIN'");
      for (const admin of admins.rows) {
        await createNotification(
          admin.id,
          `Appointment ID ${id} was cancelled by the patient.`,
          'APPOINTMENT_CANCELLED',
          id
        );
      }
    } else {
      // Cancelled by Admin, notify patient & doctor
      await createNotification(
        appt.patient_user_id,
        `Your appointment was cancelled by the Hospital Administrator. Reason: ${reason || 'Not specified'}`,
        'APPOINTMENT_CANCELLED',
        id
      );
      if (appt.doctor_user_id) {
        await createNotification(
          appt.doctor_user_id,
          `Appointment ID ${id} was cancelled by the Hospital Administrator.`,
          'APPOINTMENT_CANCELLED',
          id
        );
      }
    }

    // Audit log
    await createAuditLog(
      req.user.id,
      req.user.role,
      'CANCEL_APPOINTMENT',
      'appointments',
      id,
      `Cancelled appointment ID ${id}. Reason: ${reason}`
    );

    res.json({ message: 'Appointment cancelled successfully.' });

  } catch (error) {
    await db.query('ROLLBACK');
    console.error('Error cancelling appointment:', error);
    res.status(500).json({ message: 'Server error cancelling appointment' });
  }
};

const requestSosAppointment = async (req, res) => {
  const { symptoms, departmentId, doctorId: requestedDoctorId } = req.body;

  try {
    // 1. Get patient profile ID
    const patRes = await db.query('SELECT id, full_name FROM patients WHERE user_id = $1', [req.user.id]);
    if (patRes.rows.length === 0) {
      return res.status(404).json({ message: 'Patient profile not found.' });
    }
    const patientId = patRes.rows[0].id;
    const patientName = patRes.rows[0].full_name;

    // 2. Find a doctor — prefer the one selected by the patient, fallback to first available
    let docRes;
    if (requestedDoctorId) {
      // Try to use the patient-selected doctor (must belong to the chosen department)
      docRes = await db.query(
        `SELECT d.id, d.user_id, d.full_name 
         FROM doctors d 
         JOIN users u ON d.user_id = u.id
         WHERE d.id = $1 AND d.department_id = $2 AND u.status = 'APPROVED'`,
        [requestedDoctorId, departmentId]
      );
    }

    // Fallback: auto-pick first available doctor in department
    if (!docRes || docRes.rows.length === 0) {
      docRes = await db.query(
        `SELECT d.id, d.user_id, d.full_name 
         FROM doctors d 
         JOIN users u ON d.user_id = u.id
         WHERE d.department_id = $1 AND u.status = 'APPROVED'
         ORDER BY d.id
         LIMIT 1`,
        [departmentId]
      );
    }

    if (docRes.rows.length === 0) {
      return res.status(400).json({ message: 'No active doctors are currently registered in this department for emergency SOS triage routing. Please select another department.' });
    }

    const doctorId = docRes.rows[0].id;
    const doctorUserId = docRes.rows[0].user_id;
    const doctorName = docRes.rows[0].full_name;

    const status = 'DOCTOR_ASSIGNED';

    await db.query('BEGIN');

    // 3. Insert appointment as critical SOS (bypassing admin triage)
    const newAppt = await db.query(
      `INSERT INTO appointments (patient_id, symptoms, condition, severity, description, preferred_date, preferred_time, status, department_id, doctor_id)
       VALUES ($1, $2, $3, $4, $5, CURRENT_DATE, $6, $7, $8, $9) RETURNING id`,
      [patientId, symptoms, 'EMERGENCY SOS: ' + symptoms, 'CRITICAL', 'Urgent Emergency SOS case submitted directly by patient.', 'NOW (Emergency)', status, departmentId, doctorId]
    );
    const appointmentId = newAppt.rows[0].id;

    // 4. Log status history
    await logStatusHistory(appointmentId, null, status, req.user.id, 'Critical SOS request. Bypassed administrator triage queue.');

    await db.query('COMMIT');

    // 5. Notify assigned Doctor
    await createNotification(
      doctorUserId,
      `EMERGENCY SOS: You have been assigned an emergency triage case from ${patientName} immediately!`,
      'SOS_ASSIGNMENT',
      appointmentId
    );

    // 6. Notify Admins
    const admins = await db.query("SELECT id FROM users WHERE role = 'ADMIN'");
    for (const admin of admins.rows) {
      await createNotification(
        admin.id,
        `EMERGENCY SOS ALERT: ${patientName} bypassed admin triage directly to Dr. ${doctorName}.`,
        'SOS_ALERT',
        appointmentId
      );
    }

    // 7. Audit log
    await createAuditLog(
      req.user.id,
      'PATIENT',
      'SOS_EMERGENCY_REQUEST',
      'appointments',
      appointmentId,
      `Triggered emergency SOS. routed directly to Dr. ${doctorName}.`
    );

    res.status(201).json({ message: 'Emergency SOS request dispatched successfully!', appointmentId });

  } catch (error) {
    await db.query('ROLLBACK');
    console.error('Error handling emergency SOS:', error);
    res.status(500).json({ message: 'Server error dispatching emergency SOS.' });
  }
};

module.exports = {
  requestAppointment,
  getAppointments,
  getAppointmentById,
  assignAppointment,
  respondToAssignment,
  cancelAppointment,
  requestSosAppointment
};
