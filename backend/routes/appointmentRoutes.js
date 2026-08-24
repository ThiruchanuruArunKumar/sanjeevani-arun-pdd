const express = require('express');
const router = express.Router();
const {
  requestAppointment,
  getAppointments,
  getAppointmentById,
  assignAppointment,
  respondToAssignment,
  cancelAppointment,
  requestSosAppointment
} = require('../controllers/appointmentController');
const { protect, isHospitalAdministrator, isDoctor, isPatient } = require('../middleware/authMiddleware');

router.post('/', protect, isPatient, requestAppointment);
router.post('/sos', protect, isPatient, requestSosAppointment);
router.get('/', protect, getAppointments);
router.get('/:id', protect, getAppointmentById);
router.patch('/:id/cancel', protect, cancelAppointment);
router.post('/:id/assign', protect, isHospitalAdministrator, assignAppointment);
router.post('/:id/respond', protect, isDoctor, respondToAssignment);

module.exports = router;
