const express = require('express');
const router = express.Router();
const {
  getPatients,
  getDoctors,
  updatePatientStatus,
  updateDoctorStatus
} = require('../controllers/adminController');
const { protect, isHospitalAdministrator } = require('../middleware/authMiddleware');

router.get('/patients', protect, isHospitalAdministrator, getPatients);
router.get('/doctors', protect, isHospitalAdministrator, getDoctors);
router.patch('/patients/:id/approve', protect, isHospitalAdministrator, updatePatientStatus);
router.patch('/doctors/:id/approve', protect, isHospitalAdministrator, updateDoctorStatus);

module.exports = router;
