const User = require('../models/User');
const Shelter = require('../models/Shelter');
const Alert = require('../models/Alert');
const SOS = require('../models/SOS');
const MissingPerson = require('../models/MissingPerson');
const AidRequest = require('../models/AidRequest');
const Campaign = require('../models/Campaign');
const Donation = require('../models/Donation');
const RescueTask = require('../models/RescueTask');

// @desc    Get platform statistics
// @route   GET /api/stats
// @access  Public (summary) / Private (detailed)
const getPlatformStats = async (req, res, next) => {
  try {
    const [
      totalUsers,
      totalCitizens,
      totalVolunteers,
      availableVolunteers,
      totalNGOs,
      totalShelters,
      openShelters,
      activeAlerts,
      totalSOS,
      activeSOS,
      resolvedSOS,
      missingReports,
      pendingAid,
      totalCampaigns,
      activeCampaigns,
      donations,
      tasks,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'citizen' }),
      User.countDocuments({ role: 'volunteer' }),
      User.countDocuments({ role: 'volunteer', availability: 'available' }),
      User.countDocuments({ role: 'ngo' }),
      Shelter.countDocuments(),
      Shelter.countDocuments({ status: 'Open' }),
      Alert.countDocuments({ isActive: true }),
      SOS.countDocuments(),
      SOS.countDocuments({ status: { $ne: 'Resolved' } }),
      SOS.countDocuments({ status: 'Resolved' }),
      MissingPerson.countDocuments({ status: 'Missing' }),
      AidRequest.countDocuments({ status: { $ne: 'Delivered' } }),
      Campaign.countDocuments(),
      Campaign.countDocuments({ status: 'Active' }),
      Donation.find().lean(),
      RescueTask.find().lean(),
    ]);

    const totalMonetaryDonations = donations
      .filter((d) => d.donationType === 'Monetary')
      .reduce((sum, d) => sum + (Number(d.amount) || 0), 0);

    const sosByStatus = await SOS.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    const donationsByType = await Donation.aggregate([
      { $group: { _id: '$donationType', count: { $sum: 1 }, totalAmount: { $sum: '$amount' } } },
    ]);

    const aidByCategory = await AidRequest.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]);

    res.json({
      counts: {
        totalUsers,
        totalCitizens,
        totalVolunteers,
        availableVolunteers,
        totalNGOs,
        totalShelters,
        openShelters,
        activeAlerts,
        totalSOS,
        activeSOS,
        resolvedSOS,
        missingReports,
        pendingAid,
        totalCampaigns,
        activeCampaigns,
        totalDonations: donations.length,
        totalMonetaryDonations,
        totalTasks: tasks.length,
        completedTasks: tasks.filter((t) => t.status === 'Completed').length,
      },
      charts: {
        sosByStatus: sosByStatus.map((s) => ({ name: s._id, value: s.count })),
        donationsByType: donationsByType.map((d) => ({ name: d._id, count: d.count, amount: d.totalAmount })),
        aidByCategory: aidByCategory.map((a) => ({ name: a._id, count: a.count })),
      },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getPlatformStats };
