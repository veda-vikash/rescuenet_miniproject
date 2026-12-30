const express = require('express');
const router = express.Router();
const {
  getAidRequests,
  createAidRequest,
  updateAidRequest,
  deleteAidRequest,
} = require('../controllers/aidRequestController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.route('/')
  .get(protect, getAidRequests)
  .post(protect, authorize('citizen', 'admin'), createAidRequest);

router.route('/:id')
  .put(protect, authorize('admin', 'ngo', 'volunteer'), updateAidRequest)
  .delete(protect, deleteAidRequest);

module.exports = router;
