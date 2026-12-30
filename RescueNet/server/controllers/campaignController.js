const Campaign = require('../models/Campaign');
const { sendNotification } = require('../utils/notify');

// @desc    Get all relief campaigns
// @route   GET /api/campaigns
// @access  Public / Private
const getCampaigns = async (req, res, next) => {
  try {
    const { status, ngoId } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (ngoId) filter.ngo = ngoId;

    const campaigns = await Campaign.find(filter)
      .populate('ngo', 'name organizationName email phone isVerified')
      .populate('volunteers', 'name email phone skills availability')
      .sort({ createdAt: -1 });
    res.json(campaigns);
  } catch (err) {
    next(err);
  }
};

// @desc    Create relief campaign
// @route   POST /api/campaigns
// @access  Private (NGO, Admin)
const createCampaign = async (req, res, next) => {
  try {
    const { requiredResources } = req.body;
    const normalized = Array.isArray(requiredResources)
      ? requiredResources
      : typeof requiredResources === 'string'
      ? requiredResources.split(',').map((r) => r.trim()).filter(Boolean)
      : [];

    const campaign = await Campaign.create({
      ...req.body,
      requiredResources: normalized,
      ngo: req.user._id,
    });

    const populated = await campaign.populate('ngo', 'name organizationName email');

    const io = req.app.get('io');
    await sendNotification(io, {
      recipientRole: 'volunteer',
      type: 'campaign',
      title: `New Relief Campaign: ${campaign.title}`,
      message: `${req.user.organizationName || req.user.name} launched a campaign in ${campaign.location}.`,
    });

    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
};

// @desc    Update campaign
// @route   PUT /api/campaigns/:id
// @access  Private (NGO owner, Admin)
const updateCampaign = async (req, res, next) => {
  try {
    const campaign = await Campaign.findById(req.params.id);
    if (!campaign) return res.status(404).json({ message: 'Campaign not found' });

    if (req.user.role !== 'admin' && campaign.ngo.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to update this campaign' });
    }

    const updateData = { ...req.body };
    if (typeof updateData.requiredResources === 'string') {
      updateData.requiredResources = updateData.requiredResources
        .split(',')
        .map((r) => r.trim())
        .filter(Boolean);
    }

    const updated = await Campaign.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true,
    })
      .populate('ngo', 'name organizationName email')
      .populate('volunteers', 'name email phone skills availability');

    res.json(updated);
  } catch (err) {
    next(err);
  }
};

// @desc    Volunteer joins or leaves a campaign
// @route   POST /api/campaigns/:id/join
// @access  Private (Volunteer)
const toggleJoinCampaign = async (req, res, next) => {
  try {
    const campaign = await Campaign.findById(req.params.id);
    if (!campaign) return res.status(404).json({ message: 'Campaign not found' });

    const idx = campaign.volunteers.findIndex((v) => v.toString() === req.user._id.toString());
    if (idx === -1) {
      campaign.volunteers.push(req.user._id);
    } else {
      campaign.volunteers.splice(idx, 1);
    }

    await campaign.save();
    const populated = await Campaign.findById(campaign._id)
      .populate('ngo', 'name organizationName email')
      .populate('volunteers', 'name email phone skills availability');

    res.json(populated);
  } catch (err) {
    next(err);
  }
};

// @desc    Delete campaign
// @route   DELETE /api/campaigns/:id
// @access  Private (NGO owner, Admin)
const deleteCampaign = async (req, res, next) => {
  try {
    const campaign = await Campaign.findById(req.params.id);
    if (!campaign) return res.status(404).json({ message: 'Campaign not found' });

    if (req.user.role !== 'admin' && campaign.ngo.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    await campaign.deleteOne();
    res.json({ message: 'Campaign deleted' });
  } catch (err) {
    next(err);
  }
};

module.exports = { getCampaigns, createCampaign, updateCampaign, toggleJoinCampaign, deleteCampaign };
