const express = require('express');
const router = express.Router();
const {
  getDonations,
  createDonation,
  updateDonation,
  deleteDonation,
} = require('../controllers/donationController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.route('/')
  .get(protect, authorize('ngo', 'admin'), getDonations)
  .post(protect, authorize('ngo', 'admin'), createDonation);

router.route('/:id')
  .put(protect, authorize('ngo', 'admin'), updateDonation)
  .delete(protect, authorize('ngo', 'admin'), deleteDonation);

module.exports = router;
