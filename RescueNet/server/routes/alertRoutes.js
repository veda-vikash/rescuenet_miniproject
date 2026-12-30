const express = require('express');
const router = express.Router();
const { getAlerts, createAlert, updateAlert, deleteAlert } = require('../controllers/alertController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.route('/')
  .get(getAlerts)
  .post(protect, authorize('admin'), createAlert);

router.route('/:id')
  .put(protect, authorize('admin'), updateAlert)
  .delete(protect, authorize('admin'), deleteAlert);

module.exports = router;
