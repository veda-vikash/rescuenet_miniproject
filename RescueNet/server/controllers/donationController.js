const Donation = require('../models/Donation');
const Campaign = require('../models/Campaign');

// @desc    Get all donations
// @route   GET /api/donations
// @access  Private (NGO, Admin)
const getDonations = async (req, res, next) => {
  try {
    const { donationType, status } = req.query;
    const filter = {};
    if (donationType) filter.donationType = donationType;
    if (status) filter.status = status;

    if (req.user.role === 'ngo') {
      filter.recordedBy = req.user._id;
    }

    const donations = await Donation.find(filter)
      .populate('recordedBy', 'name organizationName role')
      .populate('campaign', 'title')
      .sort({ createdAt: -1 });
    res.json(donations);
  } catch (err) {
    next(err);
  }
};

// @desc    Record a new donation
// @route   POST /api/donations
// @access  Private (NGO, Admin)
const createDonation = async (req, res, next) => {
  try {
    const donation = await Donation.create({
      ...req.body,
      recordedBy: req.user._id,
    });

    if (donation.donationType === 'Monetary' && donation.campaign && donation.amount > 0) {
      await Campaign.findByIdAndUpdate(donation.campaign, {
        $inc: { raisedAmount: Number(donation.amount) },
      });
    }

    const populated = await Donation.findById(donation._id)
      .populate('recordedBy', 'name organizationName role')
      .populate('campaign', 'title');

    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
};

// @desc    Update donation status
// @route   PUT /api/donations/:id
// @access  Private (NGO, Admin)
const updateDonation = async (req, res, next) => {
  try {
    const donation = await Donation.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    })
      .populate('recordedBy', 'name organizationName role')
      .populate('campaign', 'title');

    if (!donation) return res.status(404).json({ message: 'Donation not found' });
    res.json(donation);
  } catch (err) {
    next(err);
  }
};

// @desc    Delete donation
// @route   DELETE /api/donations/:id
// @access  Private (Admin, owner NGO)
const deleteDonation = async (req, res, next) => {
  try {
    const donation = await Donation.findById(req.params.id);
    if (!donation) return res.status(404).json({ message: 'Donation not found' });

    if (req.user.role !== 'admin' && donation.recordedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    await donation.deleteOne();
    res.json({ message: 'Donation record removed' });
  } catch (err) {
    next(err);
  }
};

module.exports = { getDonations, createDonation, updateDonation, deleteDonation };
