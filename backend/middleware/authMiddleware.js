const jwt = require('jsonwebtoken');
const db = require('../config/db');

// Protect routes
const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      // Get token from header
      token = req.headers.authorization.split(' ')[1];

      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'sanjeevani_ai_secret_key_change_in_production');

      // Fetch user from DB to verify status and role (single source of truth)
      const userRes = await db.query('SELECT id, email, role, status FROM users WHERE id = $1', [decoded.id]);

      if (userRes.rows.length === 0) {
        return res.status(401).json({ message: 'Not authorized, user not found' });
      }

      const user = userRes.rows[0];

      // Ensure JWT role claim (when present) matches current DB role
      if (decoded.role && decoded.role !== user.role) {
        return res.status(401).json({ message: 'Not authorized, role mismatch detected' });
      }

      if (user.status !== 'APPROVED') {
        return res.status(403).json({ message: `Access denied. Your account status is ${user.status}. Only APPROVED accounts can perform transactions.` });
      }

      // Attach user object to request
      req.user = user;
      next();
    } catch (error) {
      console.error('JWT Token Verification Error:', error);
      res.status(401).json({ message: 'Not authorized, token validation failed' });
    }
  }

  if (!token) {
    res.status(401).json({ message: 'Not authorized, no token provided' });
  }
};

// Check if user is Hospital Administrator
const isHospitalAdministrator = (req, res, next) => {
  if (req.user && req.user.role === 'ADMIN') {
    next();
  } else {
    res.status(403).json({ message: 'Forbidden. Access restricted to Hospital Administrators only.' });
  }
};

// Check if user is Doctor
const isDoctor = (req, res, next) => {
  if (req.user && req.user.role === 'DOCTOR') {
    next();
  } else {
    res.status(403).json({ message: 'Forbidden. Access restricted to Doctors only.' });
  }
};

// Check if user is Patient
const isPatient = (req, res, next) => {
  if (req.user && req.user.role === 'PATIENT') {
    next();
  } else {
    res.status(403).json({ message: 'Forbidden. Access restricted to Patients only.' });
  }
};

module.exports = {
  protect,
  isHospitalAdministrator,
  isDoctor,
  isPatient
};
