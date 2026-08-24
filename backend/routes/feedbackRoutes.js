const express = require('express');
const router = express.Router();
const { submitFeedback, getFeedbackList } = require('../controllers/feedbackController');
const { protect, isPatient } = require('../middleware/authMiddleware');

router.post('/', protect, isPatient, submitFeedback);
router.get('/', protect, getFeedbackList);

module.exports = router;
