const express = require('express');
const router = express.Router();
const {
  getCampaigns,
  createCampaign,
  updateCampaign,
  toggleJoinCampaign,
  deleteCampaign,
} = require('../controllers/campaignController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.route('/')
  .get(getCampaigns)
  .post(protect, authorize('ngo', 'admin'), createCampaign);

router.post('/:id/join', protect, authorize('volunteer'), toggleJoinCampaign);

router.route('/:id')
  .put(protect, authorize('ngo', 'admin'), updateCampaign)
  .delete(protect, authorize('ngo', 'admin'), deleteCampaign);

module.exports = router;
