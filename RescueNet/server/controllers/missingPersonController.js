const MissingPerson = require('../models/MissingPerson');
const { sendNotification } = require('../utils/notify');

// @desc    Get missing person reports
// @route   GET /api/missing-persons
// @access  Public (verified) / Admin (all) / User (own)
const getMissingPersons = async (req, res, next) => {
  try {
    const { status, search, verifiedOnly, reportedBy } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (verifiedOnly === 'true' && reportedBy) {
      filter.$or = [{ isVerified: true }, { reportedBy }];
    } else if (verifiedOnly === 'true') {
      filter.isVerified = true;
    } else if (reportedBy) {
      filter.reportedBy = reportedBy;
    }

    if (search) {
      const searchOr = [
        { name: { $regex: search, $options: 'i' } },
        { lastSeenLocation: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
      if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, { $or: searchOr }];
        delete filter.$or;
      } else {
        filter.$or = searchOr;
      }
    }

    const reports = await MissingPerson.find(filter)
      .populate('reportedBy', 'name email phone')
      .sort({ createdAt: -1 });
    res.json(reports);
  } catch (err) {
    next(err);
  }
};

// @desc    Submit missing person report
// @route   POST /api/missing-persons
// @access  Private
const createMissingPerson = async (req, res, next) => {
  try {
    const photoUrl = req.file ? `/uploads/${req.file.filename}` : req.body.photoUrl || '';
    const lat = req.body.lat ? Number(req.body.lat) : 13.0827;
    const lng = req.body.lng ? Number(req.body.lng) : 80.2707;

    const report = await MissingPerson.create({
      reportedBy: req.user._id,
      name: req.body.name,
      age: Number(req.body.age),
      gender: req.body.gender,
      photoUrl,
      lastSeenLocation: req.body.lastSeenLocation,
      location: { lat, lng },
      lastSeenDate: req.body.lastSeenDate || new Date(),
      description: req.body.description,
      contactNumber: req.body.contactNumber || req.user.phone || 'Not provided',
      isVerified: req.user.role === 'admin' || req.user.role === 'ngo',
    });

    const io = req.app.get('io');
    await sendNotification(io, {
      recipientRole: 'ngo',
      type: 'missing',
      title: `Missing Person Alert: ${report.name}`,
      message: `Last seen at ${report.lastSeenLocation}.`,
    });
    await sendNotification(io, {
      recipientRole: 'volunteer',
      type: 'missing',
      title: `Missing Person Alert: ${report.name}`,
      message: `Last seen at ${report.lastSeenLocation}.`,
    });

    res.status(201).json(report);
  } catch (err) {
    next(err);
  }
};

// @desc    Update missing person report (verify, sighting update, or Found status)
// @route   PUT /api/missing-persons/:id
// @access  Private (Admin, NGO, Volunteer)
const updateMissingPerson = async (req, res, next) => {
  try {
    const allowedUpdates = {};
    if (req.body.status !== undefined) allowedUpdates.status = req.body.status;
    if (req.body.sightingNotes !== undefined) allowedUpdates.sightingNotes = req.body.sightingNotes;
    if (req.body.isVerified !== undefined && (req.user.role === 'admin' || req.user.role === 'ngo')) {
      allowedUpdates.isVerified = req.body.isVerified;
    }

    const report = await MissingPerson.findByIdAndUpdate(req.params.id, allowedUpdates, {
      new: true,
      runValidators: true,
    }).populate('reportedBy', 'name email phone');

    if (!report) return res.status(404).json({ message: 'Report not found' });
    res.json(report);
  } catch (err) {
    next(err);
  }
};

// @desc    Delete missing person report
// @route   DELETE /api/missing-persons/:id
// @access  Private (Admin or owner)
const deleteMissingPerson = async (req, res, next) => {
  try {
    const report = await MissingPerson.findById(req.params.id);
    if (!report) return res.status(404).json({ message: 'Report not found' });

    if (req.user.role !== 'admin' && report.reportedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    await report.deleteOne();
    res.json({ message: 'Missing person report deleted' });
  } catch (err) {
    next(err);
  }
};

module.exports = { getMissingPersons, createMissingPerson, updateMissingPerson, deleteMissingPerson };
