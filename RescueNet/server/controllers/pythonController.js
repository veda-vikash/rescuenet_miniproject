const User = require('../models/User');
const AidRequest = require('../models/AidRequest');
const SOS = require('../models/SOS');
const Shelter = require('../models/Shelter');
const MissingPerson = require('../models/MissingPerson');
const RescueTask = require('../models/RescueTask');
const {
  analyzeRequestWithPython,
  recommendVolunteersWithPython,
  getAnalyticsFromPython,
  checkPythonHealth,
} = require('../utils/pythonClient');

// @desc    Check Python API health
// @route   GET /api/python/health
// @access  Public
const pythonHealth = async (req, res) => {
  const result = await checkPythonHealth();
  res.json(result);
};

// @desc    Analyze a relief request via Python API
// @route   POST /api/python/analyze-request
// @access  Private
const analyzeAidRequest = async (req, res, next) => {
  try {
    const result = await analyzeRequestWithPython({
      category: req.body.category || 'Food',
      quantity: req.body.quantity || '',
      description: req.body.description || '',
      urgency: req.body.urgency || 'Medium',
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
};

// @desc    Recommend best volunteers for a request using Python API
// @route   POST /api/python/recommend-volunteers
// @access  Private (NGO, Admin)
const recommendVolunteers = async (req, res, next) => {
  try {
    const { location, category, urgency } = req.body;
    const volunteers = await User.find({ role: 'volunteer', isActive: true })
      .select('name email phone skills availability location')
      .lean();

    const activeTaskCounts = await RescueTask.aggregate([
      { $match: { status: { $in: ['Pending', 'Accepted', 'In Progress'] } } },
      { $group: { _id: '$assignedVolunteer', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(activeTaskCounts.map((item) => [String(item._id), item.count]));

    const formattedVolunteers = volunteers.map((v) => ({
      _id: String(v._id),
      name: v.name,
      availability: v.availability || 'available',
      skills: v.skills || [],
      location: v.location || { lat: 13.0827, lng: 80.2707 },
      activeTaskCount: countMap.get(String(v._id)) || 0,
    }));

    const result = await recommendVolunteersWithPython({
      requestLocation: location || { lat: 13.0827, lng: 80.2707 },
      category: category || 'Food',
      urgency: urgency || 'High',
      volunteers: formattedVolunteers,
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
};

// @desc    Get Python demand & shelter analytics
// @route   GET /api/python/analytics
// @access  Private
const getPythonAnalytics = async (req, res, next) => {
  try {
    const [aidRequests, sosList, shelters, missingPersons] = await Promise.all([
      AidRequest.find().select('category urgency status location').lean(),
      SOS.find().select('emergencyType priority status location').lean(),
      Shelter.find().select('name capacity availableBeds status location').lean(),
      MissingPerson.find().select('status').lean(),
    ]);

    const analytics = await getAnalyticsFromPython({
      aidRequests,
      sosList,
      shelters,
      missingPersons,
    });

    res.json(analytics);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  pythonHealth,
  analyzeAidRequest,
  recommendVolunteers,
  getPythonAnalytics,
};
