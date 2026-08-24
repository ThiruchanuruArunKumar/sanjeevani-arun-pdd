const express = require('express');
const router = express.Router();
const {
  searchPatient,
  sendConnectionRequest,
  getConnections,
  respondToRequest,
  updatePermissions
} = require('../controllers/familyController');
const { protect, isPatient } = require('../middleware/authMiddleware');

router.get('/search', protect, isPatient, searchPatient);
router.post('/requests', protect, isPatient, sendConnectionRequest);
router.get('/connections', protect, isPatient, getConnections);
router.patch('/requests/:id', protect, isPatient, respondToRequest);
router.patch('/permissions/:id', protect, isPatient, updatePermissions);

module.exports = router;
