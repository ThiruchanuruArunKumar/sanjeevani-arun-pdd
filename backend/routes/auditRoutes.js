const express = require('express');
const router = express.Router();
const { getAuditLogs } = require('../controllers/auditController');
const { protect, isHospitalAdministrator } = require('../middleware/authMiddleware');

router.get('/', protect, isHospitalAdministrator, getAuditLogs);

module.exports = router;
