const express = require('express');
const router = express.Router();
const { getShelters, createShelter, updateShelter, deleteShelter } = require('../controllers/shelterController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.route('/')
  .get(getShelters)
  .post(protect, authorize('admin'), createShelter);

router.route('/:id')
  .put(protect, authorize('admin'), updateShelter)
  .delete(protect, authorize('admin'), deleteShelter);

module.exports = router;
