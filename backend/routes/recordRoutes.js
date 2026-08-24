const express = require('express');
const router = express.Router();
const {
  createConsultation,
  getMedicalRecords,
  getMedicalRecordById,
  getPrescriptions,
  respondToPrescription
} = require('../controllers/recordController');
const { protect, isDoctor, isHospitalAdministrator } = require('../middleware/authMiddleware');

router.post('/consultations', protect, isDoctor, createConsultation);
router.get('/medical-records', protect, getMedicalRecords);
router.get('/medical-records/:id', protect, getMedicalRecordById);
router.get('/prescriptions', protect, getPrescriptions);
router.patch('/prescriptions/:id/approve', protect, isHospitalAdministrator, respondToPrescription);

module.exports = router;
