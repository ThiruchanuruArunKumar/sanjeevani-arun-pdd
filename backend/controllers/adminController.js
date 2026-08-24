const db = require('../config/db');
const { createAuditLog, createNotification } = require('../utils/helpers');

// Search & List Patients
const getPatients = async (req, res) => {
  const { query } = req.query;

  try {
    let queryStr = `
      SELECT p.*, u.email, u.status
      FROM patients p
      JOIN users u ON p.user_id = u.id
      WHERE 1=1
    `;
    const params = [];

    if (query) {
      queryStr += ` AND (p.patient_id ILIKE $1 OR p.full_name ILIKE $1 OR p.phone ILIKE $1 OR u.email ILIKE $1)`;
      params.push(`%${query}%`);
    }

    queryStr += ' ORDER BY p.created_at DESC';

    const patients = await db.query(queryStr, params);
    res.json(patients.rows);
  } catch (error) {
    console.error('Error fetching patients:', error);
    res.status(500).json({ message: 'Server error listing patients' });
  }
};

// Search & List Doctors
const getDoctors = async (req, res) => {
  const { departmentId, status, query } = req.query;

  try {
    let queryStr = `
      SELECT d.*, u.email, u.status, dept.name as department_name,
             COALESCE(ROUND(AVG(f.doctor_rating), 1), 0.0) as avg_rating,
             COUNT(f.id) as review_count
      FROM doctors d
      JOIN users u ON d.user_id = u.id
      LEFT JOIN departments dept ON d.department_id = dept.id
      LEFT JOIN feedback f ON f.doctor_id = d.id
      WHERE 1=1
    `;
    const params = [];
    let paramCount = 1;

    if (departmentId) {
      queryStr += ` AND d.department_id = $${paramCount++}`;
      params.push(departmentId);
    }
    if (status) {
      queryStr += ` AND u.status = $${paramCount++}`;
      params.push(status);
    }
    if (query) {
      queryStr += ` AND (d.full_name ILIKE $${paramCount++} OR u.email ILIKE $${paramCount - 1} OR d.phone ILIKE $${paramCount - 1})`;
      params.push(`%${query}%`);
    }

    queryStr += ` GROUP BY d.id, u.id, dept.id`;
    queryStr += ' ORDER BY d.created_at DESC';

    const doctors = await db.query(queryStr, params);
    res.json(doctors.rows);
  } catch (error) {
    console.error('Error fetching doctors:', error);
    res.status(500).json({ message: 'Server error listing doctors' });
  }
};

// Approve/Reject/Suspend Patient Account
const updatePatientStatus = async (req, res) => {
  const { id } = req.params; // Patient User ID (or Patient ID)
  const { status, note } = req.body; // status: APPROVED, REJECTED, SUSPENDED

  if (!['APPROVED', 'REJECTED', 'SUSPENDED'].includes(status)) {
    return res.status(400).json({ message: 'Invalid status value. Must be APPROVED, REJECTED, or SUSPENDED.' });
  }

  try {
    // Check if patient exists
    const userRes = await db.query('SELECT u.id, u.email, p.full_name FROM users u JOIN patients p ON p.user_id = u.id WHERE p.id = $1', [id]);
    if (userRes.rows.length === 0) {
      return res.status(404).json({ message: 'Patient profile not found.' });
    }
    const user = userRes.rows[0];

    await db.query('UPDATE users SET status = $1, updated_at = NOW() WHERE id = $2', [status, user.id]);

    // Send Notification
    await createNotification(
      user.id,
      `Your account has been ${status.toLowerCase()} by the Hospital Administrator.${note ? ` Note: ${note}` : ''}`,
      `ACCOUNT_${status}`,
      user.id
    );

    // Audit log
    await createAuditLog(
      req.user.id,
      'ADMIN',
      `${status}_PATIENT`,
      'patients',
      id,
      `Hospital Administrator updated patient ${user.full_name} status to ${status}.`
    );

    res.json({ message: `Patient account has been successfully ${status.toLowerCase()}.` });

  } catch (error) {
    console.error('Error updating patient status:', error);
    res.status(500).json({ message: 'Server error updating account status.' });
  }
};

// Approve/Reject/Suspend Doctor and Assign Department
const updateDoctorStatus = async (req, res) => {
  const { id } = req.params; // Doctor ID
  const { status, departmentId, note } = req.body; // status: APPROVED, REJECTED, SUSPENDED

  if (!['APPROVED', 'REJECTED', 'SUSPENDED'].includes(status)) {
    return res.status(400).json({ message: 'Invalid status value. Must be APPROVED, REJECTED, or SUSPENDED.' });
  }

  try {
    // Check doctor exists
    const docRes = await db.query(
      `SELECT d.*, u.email, u.id as user_id 
       FROM doctors d 
       JOIN users u ON d.user_id = u.id 
       WHERE d.id = $1`,
      [id]
    );

    if (docRes.rows.length === 0) {
      return res.status(404).json({ message: 'Doctor profile not found.' });
    }

    const doctor = docRes.rows[0];

    await db.query('BEGIN');

    // Update user status
    await db.query('UPDATE users SET status = $1, updated_at = NOW() WHERE id = $2', [status, doctor.user_id]);

    // If departmentId is provided, update it in doctors profile
    if (departmentId) {
      // Validate department exists
      const deptCheck = await db.query('SELECT id, name FROM departments WHERE id = $1', [departmentId]);
      if (deptCheck.rows.length === 0) {
        await db.query('ROLLBACK');
        return res.status(400).json({ message: 'Selected department does not exist.' });
      }

      await db.query('UPDATE doctors SET department_id = $1, updated_at = NOW() WHERE id = $2', [departmentId, id]);
    }

    await db.query('COMMIT');

    // Notify Doctor
    await createNotification(
      doctor.user_id,
      `Your account registration status was updated to ${status.toLowerCase()} by the Hospital Administrator.${note ? ` Note: ${note}` : ''}`,
      `ACCOUNT_${status}`,
      doctor.user_id
    );

    // Audit log
    await createAuditLog(
      req.user.id,
      'ADMIN',
      `${status}_DOCTOR`,
      'doctors',
      id,
      `Hospital Administrator updated Doctor ${doctor.full_name} status to ${status}${departmentId ? ` and assigned to Department ID ${departmentId}` : ''}.`
    );

    res.json({ message: `Doctor account status has been successfully ${status.toLowerCase()}.` });

  } catch (error) {
    await db.query('ROLLBACK');
    console.error('Error updating doctor status:', error);
    res.status(500).json({ message: 'Server error updating account status.' });
  }
};

module.exports = {
  getPatients,
  getDoctors,
  updatePatientStatus,
  updateDoctorStatus
};
