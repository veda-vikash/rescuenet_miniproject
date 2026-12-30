const express = require('express');
const router = express.Router();
const { createSOS, getSOSList, getSOSMapMarkers, updateSOS, deleteSOS } = require('../controllers/sosController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.get('/map', getSOSMapMarkers);
router.route('/')
  .get(protect, getSOSList)
  .post(protect, authorize('citizen', 'admin'), createSOS);

router.route('/:id')
  .put(protect, authorize('admin', 'volunteer', 'ngo'), updateSOS)
  .delete(protect, deleteSOS);

module.exports = router;
