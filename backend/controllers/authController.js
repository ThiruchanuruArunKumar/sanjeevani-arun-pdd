const db = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { createAuditLog, createNotification } = require('../utils/helpers');

// Generate JWT token
const generateToken = (user) => {
  const payload = typeof user === 'object' ? { id: user.id, role: user.role } : { id: user };
  return jwt.sign(payload, process.env.JWT_SECRET || 'sanjeevani_ai_secret_key_change_in_production', {
    expiresIn: '30d'
  });
};

// Register Patient
const registerPatient = async (req, res) => {
  const {
    email,
    password,
    fullName,
    dob,
    gender,
    phone,
    address,
    emergencyContact,
    bloodGroup
  } = req.body;

  try {
    // 1. Check if user already exists
    const userExists = await db.query('SELECT * FROM users WHERE email = $1', [email]);
    if (userExists.rows.length > 0) {
      return res.status(400).json({ message: 'User with this email already exists' });
    }

    // 2. Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Start a database transaction
    await db.query('BEGIN');

    // 3. Create User record
    const userRes = await db.query(
      'INSERT INTO users (email, password_hash, role, status) VALUES ($1, $2, $3, $4) RETURNING id, email, role, status',
      [email, passwordHash, 'PATIENT', 'PENDING']
    );
    const userId = userRes.rows[0].id;

    // 4. Generate unique Patient ID
    const nextIdRes = await db.query("SELECT COALESCE(MAX(id), 0) + 1 AS next_id FROM patients");
    const nextId = nextIdRes.rows[0].next_id;
    const patientId = `SAN-PAT-${String(nextId).padStart(6, '0')}`;

    // 5. Create Patient profile
    const patientRes = await db.query(
      `INSERT INTO patients (user_id, patient_id, full_name, dob, gender, phone, address, emergency_contact, blood_group) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
      [userId, patientId, fullName, dob, gender, phone, address, emergencyContact, bloodGroup]
    );

    await db.query('COMMIT');

    // Audit and notify
    await createAuditLog(
      userId,
      'PATIENT',
      'REGISTER',
      'patients',
      patientRes.rows[0].id,
      `Patient registered with ID ${patientId}. Account status is PENDING.`
    );

    // Notify administrators
    const admins = await db.query("SELECT id FROM users WHERE role = 'ADMIN'");
    for (const admin of admins.rows) {
      await createNotification(admin.id, `New Patient registration: ${fullName} (${patientId}) awaits approval.`, 'NEW_REGISTRATION', userId);
    }

    res.status(201).json({
      message: 'Registration successful! Your account is pending review by the Hospital Administrator.',
      user: {
        id: userId,
        email: email,
        role: 'PATIENT',
        status: 'PENDING',
        patientDetails: patientRes.rows[0]
      }
    });

  } catch (error) {
    await db.query('ROLLBACK');
    console.error('Error during patient registration:', error);
    res.status(500).json({ message: 'Server error, registration failed', error: error.message });
  }
};

// Register Doctor
const registerDoctor = async (req, res) => {
  const {
    email,
    password,
    fullName,
    phone,
    qualification,
    specialization,
    experience,
    preferredDepartmentId
  } = req.body;

  try {
    // 1. Check if user already exists
    const userExists = await db.query('SELECT * FROM users WHERE email = $1', [email]);
    if (userExists.rows.length > 0) {
      return res.status(400).json({ message: 'User with this email already exists' });
    }

    // 2. Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Start a transaction
    await db.query('BEGIN');

    // 3. Create User record
    const userRes = await db.query(
      'INSERT INTO users (email, password_hash, role, status) VALUES ($1, $2, $3, $4) RETURNING id, email, role, status',
      [email, passwordHash, 'DOCTOR', 'PENDING']
    );
    const userId = userRes.rows[0].id;

    // 4. Create Doctor profile (department remains null until approved, but preferredDeptId can be used by admin)
    const doctorRes = await db.query(
      `INSERT INTO doctors (user_id, full_name, phone, qualification, specialization, experience, department_id) 
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [userId, fullName, phone, qualification, specialization, experience, preferredDepartmentId || null]
    );

    await db.query('COMMIT');

    // Audit and notify
    await createAuditLog(
      userId,
      'DOCTOR',
      'REGISTER',
      'doctors',
      doctorRes.rows[0].id,
      `Doctor registered: ${fullName}. Account status is PENDING.`
    );

    // Notify administrators
    const admins = await db.query("SELECT id FROM users WHERE role = 'ADMIN'");
    for (const admin of admins.rows) {
      await createNotification(admin.id, `New Doctor registration: Dr. ${fullName} awaits approval.`, 'NEW_REGISTRATION', userId);
    }

    res.status(201).json({
      message: 'Registration successful! Your account is pending review by the Hospital Administrator.',
      user: {
        id: userId,
        email: email,
        role: 'DOCTOR',
        status: 'PENDING',
        doctorDetails: doctorRes.rows[0]
      }
    });

  } catch (error) {
    await db.query('ROLLBACK');
    console.error('Error during doctor registration:', error);
    res.status(500).json({ message: 'Server error, registration failed', error: error.message });
  }
};

// Login User
const loginUser = async (req, res) => {
  const { email, password, expectedRole } = req.body;

  try {
    // 1. Fetch user from DB
    const userRes = await db.query('SELECT * FROM users WHERE email = $1', [email]);
    if (userRes.rows.length === 0) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const user = userRes.rows[0];

    // 2. Validate password
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // 2b. Validate optional portal/role constraint when supplied by web portal tabs
    if (expectedRole && ['ADMIN', 'DOCTOR', 'PATIENT'].includes(expectedRole) && user.role !== expectedRole) {
      return res.status(403).json({
        message: `Invalid credentials for the ${expectedRole} portal.`
      });
    }

    // 3. Validate status
    if (user.status !== 'APPROVED') {
      let statusMsg = '';
      switch (user.status) {
        case 'PENDING':
          statusMsg = 'Your account registration is currently pending review by the Hospital Administrator. Please wait for authorization.';
          break;
        case 'REJECTED':
          statusMsg = 'Your account registration was rejected by the Hospital Administrator.';
          break;
        case 'SUSPENDED':
          statusMsg = 'Your account has been suspended by the Hospital Administrator. Please contact support.';
          break;
        default:
          statusMsg = `Access denied. Your account status is ${user.status}.`;
      }
      return res.status(403).json({ message: statusMsg, status: user.status });
    }

    // 4. Fetch additional profile details based on role
    let profileDetails = null;
    if (user.role === 'PATIENT') {
      const patientRes = await db.query('SELECT * FROM patients WHERE user_id = $1', [user.id]);
      if (patientRes.rows.length > 0) {
        profileDetails = patientRes.rows[0];
      }
    } else if (user.role === 'DOCTOR') {
      const doctorRes = await db.query(
        `SELECT d.*, dept.name as department_name 
         FROM doctors d 
         LEFT JOIN departments dept ON d.department_id = dept.id 
         WHERE d.user_id = $1`,
        [user.id]
      );
      if (doctorRes.rows.length > 0) {
        profileDetails = doctorRes.rows[0];
      }
    }

    // 5. Generate token and return
    const token = generateToken(user);

    // Audit login
    await createAuditLog(
      user.id,
      user.role,
      'LOGIN',
      'users',
      user.id,
      `${user.role} logged in successfully.`
    );

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        status: user.status,
        profile: profileDetails
      }
    });

  } catch (error) {
    console.error('Error during login:', error);
    res.status(500).json({ message: 'Server error, login failed', error: error.message });
  }
};

// Check Auth Status (Self details)
const getMe = async (req, res) => {
  try {
    const user = req.user;
    let profileDetails = null;

    if (user.role === 'PATIENT') {
      const patientRes = await db.query('SELECT * FROM patients WHERE user_id = $1', [user.id]);
      if (patientRes.rows.length > 0) {
        profileDetails = patientRes.rows[0];
      }
    } else if (user.role === 'DOCTOR') {
      const doctorRes = await db.query(
        `SELECT d.*, dept.name as department_name 
         FROM doctors d 
         LEFT JOIN departments dept ON d.department_id = dept.id 
         WHERE d.user_id = $1`,
        [user.id]
      );
      if (doctorRes.rows.length > 0) {
        profileDetails = doctorRes.rows[0];
      }
    }

    res.json({
      id: user.id,
      email: user.email,
      role: user.role,
      status: user.status,
      profile: profileDetails
    });
  } catch (error) {
    console.error('Error fetching current user:', error);
    res.status(500).json({ message: 'Server error fetching user details' });
  }
};

// Update User Profile Details
const updateProfile = async (req, res) => {
  const user = req.user;

  try {
    if (user.role === 'PATIENT') {
      const { fullName, phone, dob, gender, address, emergencyContact, bloodGroup } = req.body;
      
      await db.query(
        `UPDATE patients 
         SET full_name = $1, phone = $2, dob = $3, gender = $4, address = $5, emergency_contact = $6, blood_group = $7, updated_at = NOW() 
         WHERE user_id = $8`,
        [fullName, phone, dob, gender, address, emergencyContact, bloodGroup, user.id]
      );

      await createAuditLog(
        user.id,
        'PATIENT',
        'UPDATE_PROFILE',
        'patients',
        user.id,
        `Patient ${fullName} updated profile details.`
      );

    } else if (user.role === 'DOCTOR') {
      const { fullName, phone, qualification, specialization, experience } = req.body;
      
      await db.query(
        `UPDATE doctors 
         SET full_name = $1, phone = $2, qualification = $3, specialization = $4, experience = $5, updated_at = NOW() 
         WHERE user_id = $6`,
        [fullName, phone, qualification, specialization, parseInt(experience), user.id]
      );

      await createAuditLog(
        user.id,
        'DOCTOR',
        'UPDATE_PROFILE',
        'doctors',
        user.id,
        `Doctor Dr. ${fullName} updated profile details.`
      );
    }

    // Return the updated details
    let profileDetails = null;
    if (user.role === 'PATIENT') {
      const patientRes = await db.query('SELECT * FROM patients WHERE user_id = $1', [user.id]);
      profileDetails = patientRes.rows[0];
    } else if (user.role === 'DOCTOR') {
      const doctorRes = await db.query(
        `SELECT d.*, dept.name as department_name 
         FROM doctors d 
         LEFT JOIN departments dept ON d.department_id = dept.id 
         WHERE d.user_id = $1`,
        [user.id]
      );
      profileDetails = doctorRes.rows[0];
    }

    res.json({
      message: 'Profile updated successfully!',
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        status: user.status,
        profile: profileDetails
      }
    });

  } catch (error) {
    console.error('Error updating user profile details:', error);
    res.status(500).json({ message: 'Server error updating profile details' });
  }
};

module.exports = {
  registerPatient,
  registerDoctor,
  loginUser,
  getMe,
  updateProfile
};
