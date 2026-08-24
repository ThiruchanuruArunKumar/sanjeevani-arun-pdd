const db = require('../config/db');
const { createAuditLog } = require('../utils/helpers');

// Get all active departments (for dropdowns and cards)
const getDepartments = async (req, res) => {
  try {
    const listRes = await db.query(
      'SELECT id, name, description, is_active FROM departments ORDER BY name ASC'
    );
    res.json(listRes.rows);
  } catch (error) {
    console.error('Error fetching departments:', error);
    res.status(500).json({ message: 'Server error listing departments' });
  }
};

// Get doctors in a department (with optional real-time slot conflict check)
const getDoctorsInDepartment = async (req, res) => {
  const { id } = req.params;
  const { date, time } = req.query;

  try {
    let queryStr = `
      SELECT d.id, d.full_name, d.qualification, d.specialization, d.experience, u.email
    `;

    const params = [id];

    if (date && time) {
      queryStr += `,
        (
          SELECT COUNT(*)::int
          FROM appointments a
          WHERE a.doctor_id = d.id
            AND a.status IN ('DOCTOR_ASSIGNED', 'APPOINTMENT_SCHEDULED', 'PRESCRIPTION_PENDING')
            AND (
              (a.scheduled_date = $2 OR (a.scheduled_date IS NULL AND a.preferred_date = $2))
              AND (a.scheduled_time = $3 OR (a.scheduled_time IS NULL AND a.preferred_time = $3))
            )
        ) as busy_slot_count,
        (
          SELECT COUNT(*)::int
          FROM appointments a
          WHERE a.doctor_id = d.id
            AND a.status IN ('DOCTOR_ASSIGNED', 'APPOINTMENT_SCHEDULED', 'PRESCRIPTION_PENDING')
            AND (a.scheduled_date = $2 OR (a.scheduled_date IS NULL AND a.preferred_date = $2))
        ) as busy_date_count
      `;
      params.push(date, time);
    } else if (date) {
      queryStr += `,
        0 as busy_slot_count,
        (
          SELECT COUNT(*)::int
          FROM appointments a
          WHERE a.doctor_id = d.id
            AND a.status IN ('DOCTOR_ASSIGNED', 'APPOINTMENT_SCHEDULED', 'PRESCRIPTION_PENDING')
            AND (a.scheduled_date = $2 OR (a.scheduled_date IS NULL AND a.preferred_date = $2))
        ) as busy_date_count
      `;
      params.push(date);
    } else {
      queryStr += `, 0 as busy_slot_count, 0 as busy_date_count`;
    }

    queryStr += `
      FROM doctors d
      JOIN users u ON d.user_id = u.id
      WHERE d.department_id = $1 AND u.status = 'APPROVED'
      ORDER BY d.full_name ASC
    `;

    const docRes = await db.query(queryStr, params);
    res.json(docRes.rows);
  } catch (error) {
    console.error('Error fetching doctors in department:', error);
    res.status(500).json({ message: 'Server error listing doctors' });
  }
};

// Admin: Create Department
const createDepartment = async (req, res) => {
  const { name, description } = req.body;

  if (!name) {
    return res.status(400).json({ message: 'Department name is required' });
  }

  try {
    const checkRes = await db.query('SELECT * FROM departments WHERE name = $1', [name]);
    if (checkRes.rows.length > 0) {
      return res.status(400).json({ message: 'A department with this name already exists' });
    }

    const newDep = await db.query(
      'INSERT INTO departments (name, description) VALUES ($1, $2) RETURNING *',
      [name, description]
    );

    await createAuditLog(
      req.user.id,
      'ADMIN',
      'CREATE_DEPARTMENT',
      'departments',
      newDep.rows[0].id,
      `Created department ${name}`
    );

    res.status(201).json({ message: 'Department created successfully!', department: newDep.rows[0] });

  } catch (error) {
    console.error('Error creating department:', error);
    res.status(500).json({ message: 'Server error creating department' });
  }
};

// Admin: Update Department
const updateDepartment = async (req, res) => {
  const { id } = req.params;
  const { name, description, isActive } = req.body;

  try {
    const checkDep = await db.query('SELECT * FROM departments WHERE id = $1', [id]);
    if (checkDep.rows.length === 0) {
      return res.status(404).json({ message: 'Department not found' });
    }

    const checkName = await db.query('SELECT * FROM departments WHERE name = $1 AND id != $2', [name, id]);
    if (checkName.rows.length > 0) {
      return res.status(400).json({ message: 'A department with this name already exists' });
    }

    const updated = await db.query(
      `UPDATE departments 
       SET name = $1, description = $2, is_active = $3, updated_at = NOW() 
       WHERE id = $4 RETURNING *`,
      [name, description, isActive, id]
    );

    await createAuditLog(
      req.user.id,
      'ADMIN',
      'UPDATE_DEPARTMENT',
      'departments',
      id,
      `Updated department ${name} (Status active=${isActive})`
    );

    res.json({ message: 'Department updated successfully!', department: updated.rows[0] });

  } catch (error) {
    console.error('Error updating department:', error);
    res.status(500).json({ message: 'Server error updating department' });
  }
};

module.exports = {
  getDepartments,
  getDoctorsInDepartment,
  createDepartment,
  updateDepartment
};
