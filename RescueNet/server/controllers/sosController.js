const SOS = require('../models/SOS');
const RescueTask = require('../models/RescueTask');
const { sendNotification } = require('../utils/notify');

// @desc    Create emergency SOS request
// @route   POST /api/sos
// @access  Private (Citizen / Admin)
const createSOS = async (req, res, next) => {
  try {
    const { emergencyType, description, contactNumber, location, priority } = req.body;

    if (!location || location.lat === undefined || location.lng === undefined) {
      return res.status(400).json({ message: 'Location coordinates (lat, lng) are required' });
    }

    const sos = await SOS.create({
      citizen: req.user._id,
      emergencyType,
      description,
      contactNumber: contactNumber || req.user.phone || 'Not provided',
      location,
      priority: priority || 'High',
    });

    const populated = await sos.populate('citizen', 'name email phone');

    const io = req.app.get('io');
    const sosNotif = {
      type: 'sos',
      title: `New ${sos.priority} SOS: ${sos.emergencyType}`,
      message: `${req.user.name} reported ${sos.emergencyType} at ${sos.location.address || `${sos.location.lat.toFixed(4)}, ${sos.location.lng.toFixed(4)}`}`,
      eventName: 'new_sos',
      payload: populated,
    };
    await Promise.all([
      sendNotification(io, { ...sosNotif, recipientRole: 'admin' }),
      sendNotification(io, { ...sosNotif, recipientRole: 'ngo' }),
      sendNotification(io, { ...sosNotif, recipientRole: 'volunteer' }),
    ]);

    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
};

// @desc    Get all SOS requests (public map summary or full for admin/volunteer/ngo)
// @route   GET /api/sos
// @access  Private / Public filtered
const getSOSList = async (req, res, next) => {
  try {
    const { status, priority } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (priority) filter.priority = priority;

    if (req.user && req.user.role === 'citizen') {
      filter.citizen = req.user._id;
    }

    const list = await SOS.find(filter)
      .populate('citizen', 'name email phone')
      .populate('assignedTo', 'name email phone role organizationName')
      .sort({ createdAt: -1 });

    res.json(list);
  } catch (err) {
    next(err);
  }
};

// @desc    Get active SOS markers for map
// @route   GET /api/sos/map
// @access  Public
const getSOSMapMarkers = async (req, res, next) => {
  try {
    const markers = await SOS.find({ status: { $ne: 'Resolved' } })
      .select('emergencyType priority status location description createdAt')
      .sort({ createdAt: -1 })
      .limit(100);
    res.json(markers);
  } catch (err) {
    next(err);
  }
};

// @desc    Update SOS status or assign rescue team
// @route   PUT /api/sos/:id
// @access  Private (Admin, Volunteer, NGO)
const updateSOS = async (req, res, next) => {
  try {
    const sos = await SOS.findById(req.params.id);
    if (!sos) return res.status(404).json({ message: 'SOS request not found' });

    const { status, assignedTo, assignedRole, priority, notes } = req.body;

    if (status) {
      sos.status = status;
      if (status === 'Resolved') sos.resolvedAt = new Date();
    }
    if (priority) sos.priority = priority;
    if (notes !== undefined) sos.notes = notes;

    if (assignedTo) {
      sos.assignedTo = assignedTo;
      sos.assignedRole = assignedRole || 'volunteer';
      if (sos.status === 'Pending') sos.status = 'Assigned';

      // Automatically create a RescueTask if assigned to a volunteer
      if (sos.assignedRole === 'volunteer') {
        const existingTask = await RescueTask.findOne({ relatedSOS: sos._id, assignedVolunteer: assignedTo });
        if (!existingTask) {
          await RescueTask.create({
            title: `SOS Response: ${sos.emergencyType}`,
            description: sos.description,
            priority: sos.priority,
            assignedVolunteer: assignedTo,
            assignedBy: req.user._id,
            relatedSOS: sos._id,
            location: sos.location,
            status: 'Pending',
          });
        }
      }
    }

    await sos.save();
    const populated = await SOS.findById(sos._id)
      .populate('citizen', 'name email phone')
      .populate('assignedTo', 'name email phone role organizationName');

    const io = req.app.get('io');
    await sendNotification(io, {
      recipient: sos.citizen,
      type: 'sos',
      title: `SOS Status Updated: ${sos.status}`,
      message: `Your ${sos.emergencyType} SOS request is now ${sos.status}.`,
      eventName: 'sos_updated',
      payload: populated,
    });

    if (assignedTo) {
      await sendNotification(io, {
        recipient: assignedTo,
        type: 'task',
        title: `New Rescue Assignment: ${sos.emergencyType}`,
        message: `You have been assigned to a ${sos.priority} priority SOS at ${sos.location.address || 'marked coordinates'}.`,
        eventName: 'task_assigned',
        payload: populated,
      });
    }

    res.json(populated);
  } catch (err) {
    next(err);
  }
};

// @desc    Delete SOS request
// @route   DELETE /api/sos/:id
// @access  Private (Admin or owner)
const deleteSOS = async (req, res, next) => {
  try {
    const sos = await SOS.findById(req.params.id);
    if (!sos) return res.status(404).json({ message: 'SOS request not found' });

    if (req.user.role !== 'admin' && sos.citizen.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to delete this SOS request' });
    }

    await sos.deleteOne();
    res.json({ message: 'SOS request removed' });
  } catch (err) {
    next(err);
  }
};

module.exports = { createSOS, getSOSList, getSOSMapMarkers, updateSOS, deleteSOS };
