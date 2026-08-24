const express = require('express');
const router = express.Router();
const { getDepartments, getDoctorsInDepartment, createDepartment, updateDepartment } = require('../controllers/departmentController');
const { protect, isHospitalAdministrator } = require('../middleware/authMiddleware');

router.get('/', getDepartments);
router.get('/:id/doctors', getDoctorsInDepartment);
router.post('/', protect, isHospitalAdministrator, createDepartment);
router.put('/:id', protect, isHospitalAdministrator, updateDepartment);

module.exports = router;
