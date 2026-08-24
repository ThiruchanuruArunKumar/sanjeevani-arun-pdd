const db = require('../config/db');
const { createAuditLog, createNotification } = require('../utils/helpers');

// Submit Patient Feedback
const submitFeedback = async (req, res) => {
  const { appointmentId, doctorRating, departmentRating, comments } = req.body;

  if (!appointmentId || !doctorRating || !departmentRating) {
    return res.status(400).json({ message: 'Appointment ID, doctor rating, and department rating are required.' });
  }

  const docRating = parseInt(doctorRating);
  const deptRating = parseInt(departmentRating);

  if (docRating < 1 || docRating > 5 || deptRating < 1 || deptRating > 5) {
    return res.status(400).json({ message: 'Ratings must be between 1 and 5 stars.' });
  }

  try {
    // 1. Fetch patient profile
    const patRes = await db.query('SELECT id FROM patients WHERE user_id = $1', [req.user.id]);
    if (patRes.rows.length === 0) {
      return res.status(404).json({ message: 'Patient profile not found.' });
    }
    const patientId = patRes.rows[0].id;

    // 2. Fetch appointment details and verify eligibility
    // - Must belong to this patient
    // - Must be COMPLETED
    const apptRes = await db.query(
      `SELECT status, doctor_id, department_id, patient_id 
       FROM appointments 
       WHERE id = $1`,
      [appointmentId]
    );

    if (apptRes.rows.length === 0) {
      return res.status(404).json({ message: 'Appointment not found.' });
    }

    const appt = apptRes.rows[0];

    if (appt.patient_id !== patientId) {
      return res.status(403).json({ message: 'Forbidden. You can only provide feedback for your own appointments.' });
    }

    if (appt.status !== 'COMPLETED') {
      return res.status(400).json({ message: 'Feedback can only be submitted after the appointment has been completed.' });
    }

    // 3. Prevent duplicate feedback
    const duplicateRes = await db.query('SELECT id FROM feedback WHERE appointment_id = $1', [appointmentId]);
    if (duplicateRes.rows.length > 0) {
      return res.status(400).json({ message: 'You have already submitted feedback for this appointment.' });
    }

    // Begin transaction
    await db.query('BEGIN');

    // 4. Save feedback
    const feedbackRes = await db.query(
      `INSERT INTO feedback (appointment_id, patient_id, doctor_id, department_id, doctor_rating, department_rating, comments)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      [appointmentId, patientId, appt.doctor_id, appt.department_id, docRating, deptRating, comments || '']
    );
    const feedbackId = feedbackRes.rows[0].id;

    // Log status history (for the final feedback tracker step)
    await db.query(
      `INSERT INTO appointment_status_history (appointment_id, previous_status, new_status, changed_by, comment)
       VALUES ($1, $2, $3, $4, $5)`,
      [appointmentId, 'COMPLETED', 'FEEDBACK_SUBMITTED', req.user.id, 'Patient submitted feedback survey.']
    );

    await db.query('COMMIT');

    // Notify doctor
    const docUserRes = await db.query('SELECT user_id, full_name FROM doctors WHERE id = $1', [appt.doctor_id]);
    if (docUserRes.rows.length > 0) {
      await createNotification(
        docUserRes.rows[0].user_id,
        `New Patient Feedback received (Rating: ${docRating}/5).`,
        'FEEDBACK_RECEIVED',
        feedbackId
      );
    }

    // Notify Admins
    const admins = await db.query("SELECT id FROM users WHERE role = 'ADMIN'");
    for (const admin of admins.rows) {
      await createNotification(
        admin.id,
        `New feedback submitted for Dr. ${docUserRes.rows[0].full_name} (Doctor: ${docRating}/5, Dept: ${deptRating}/5).`,
        'FEEDBACK_RECEIVED',
        feedbackId
      );
    }

    // Audit log
    await createAuditLog(
      req.user.id,
      'PATIENT',
      'SUBMIT_FEEDBACK',
      'feedback',
      feedbackId,
      `Submitted feedback for appointment ID ${appointmentId} (Doc Rating: ${docRating}, Dept Rating: ${deptRating}).`
    );

    res.status(201).json({ message: 'Feedback submitted successfully! Thank you.' });

  } catch (error) {
    await db.query('ROLLBACK');
    console.error('Error submitting feedback:', error);
    res.status(500).json({ message: 'Server error saving feedback details' });
  }
};

// Get feedback lists (Admin only / Doctor gets their own reviews)
const getFeedbackList = async (req, res) => {
  const role = req.user.role;

  try {
    if (role === 'ADMIN') {
      const reviews = await db.query(
        `SELECT f.*, p.full_name as patient_name, d.full_name as doctor_name, dept.name as department_name
         FROM feedback f
         JOIN patients p ON f.patient_id = p.id
         JOIN doctors d ON f.doctor_id = d.id
         JOIN departments dept ON f.department_id = dept.id
         ORDER BY f.created_at DESC`
      );
      res.json(reviews.rows);

    } else if (role === 'DOCTOR') {
      const docRes = await db.query('SELECT id FROM doctors WHERE user_id = $1', [req.user.id]);
      const doctorId = docRes.rows[0].id;

      const reviews = await db.query(
        `SELECT f.id, f.doctor_rating, f.comments, f.created_at, p.full_name as patient_name
         FROM feedback f
         JOIN patients p ON f.patient_id = p.id
         WHERE f.doctor_id = $1
         ORDER BY f.created_at DESC`,
        [doctorId]
      );
      res.json(reviews.rows);
    } else {
      res.status(403).json({ message: 'Access denied.' });
    }
  } catch (error) {
    console.error('Error listing feedback:', error);
    res.status(500).json({ message: 'Server error listing feedback records' });
  }
};

module.exports = {
  submitFeedback,
  getFeedbackList
};
