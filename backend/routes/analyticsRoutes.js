const express = require('express');
const router = express.Router();
const { getAdminAnalytics } = require('../controllers/analyticsController');
const { protect, isHospitalAdministrator } = require('../middleware/authMiddleware');

router.get('/', protect, isHospitalAdministrator, getAdminAnalytics);

module.exports = router;
