const express = require('express');
const router = express.Router();
const {
  pythonHealth,
  analyzeAidRequest,
  recommendVolunteers,
  getPythonAnalytics,
} = require('../controllers/pythonController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.get('/health', pythonHealth);
router.post('/analyze-request', protect, analyzeAidRequest);
router.post('/recommend-volunteers', protect, authorize('ngo', 'admin'), recommendVolunteers);
router.get('/analytics', protect, getPythonAnalytics);

module.exports = router;
