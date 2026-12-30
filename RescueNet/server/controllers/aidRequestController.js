const AidRequest = require('../models/AidRequest');
const RescueTask = require('../models/RescueTask');
const { sendNotification } = require('../utils/notify');
const { sendEmailNotification } = require('../utils/emailService');
const { analyzeRequestWithPython } = require('../utils/pythonClient');

// @desc    Get aid requests
// @route   GET /api/aid-requests
// @access  Private
const getAidRequests = async (req, res, next) => {
  try {
    const { status, category, urgency, workMode } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (category) filter.category = category;
    if (urgency) filter.urgency = urgency;
    if (workMode) filter.workMode = workMode;

    if (req.user.role === 'citizen') {
      filter.citizen = req.user._id;
    }

    const requests = await AidRequest.find(filter)
      .populate('citizen', 'name email phone address')
      .populate('assignedTo', 'name email role organizationName phone')
      .populate('assignedVolunteer', 'name email phone availability skills')
      .sort({ createdAt: -1 });
    res.json(requests);
  } catch (err) {
    next(err);
  }
};

// @desc    Create aid request
// @route   POST /api/aid-requests
// @access  Private (Citizen / Admin)
const createAidRequest = async (req, res, next) => {
  try {
    const aiAnalysis = await analyzeRequestWithPython({
      category: req.body.category,
      quantity: req.body.quantity,
      description: req.body.description,
      urgency: req.body.urgency || 'Medium',
    });

    const targetAudience = ['Both', 'NGO', 'Volunteer'].includes(req.body.targetAudience)
      ? req.body.targetAudience
      : 'Both';

    const aid = await AidRequest.create({
      ...req.body,
      targetAudience,
      aiAnalysis,
      citizen: req.user._id,
    });
    const populated = await AidRequest.findById(aid._id)
      .populate('citizen', 'name email phone address')
      .populate('assignedTo', 'name email role organizationName phone')
      .populate('assignedVolunteer', 'name email phone availability skills');

    const io = req.app.get('io');
    const notifyPayload = {
      type: 'aid',
      title: `New ${aid.category} Request (${aid.urgency})`,
      message: `${req.user.name} needs ${aid.quantity} of ${aid.category} at ${aid.location?.address || 'pinned map location'}.`,
      eventName: 'new_aid_request',
      payload: populated,
    };

    if (targetAudience === 'NGO' || targetAudience === 'Both') {
      await sendNotification(io, { ...notifyPayload, recipientRole: 'ngo' });
    }
    if (targetAudience === 'Volunteer' || targetAudience === 'Both') {
      await sendNotification(io, { ...notifyPayload, recipientRole: 'volunteer' });
    }

    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
};

// @desc    Update aid request (NGO help direct, NGO allocate to volunteer, or Volunteer independent help)
// @route   PUT /api/aid-requests/:id
// @access  Private (Admin, NGO, Volunteer)
const updateAidRequest = async (req, res, next) => {
  try {
    const aid = await AidRequest.findById(req.params.id).populate('citizen', 'name email phone');
    if (!aid) return res.status(404).json({ message: 'Aid request not found' });

    const { status, assignedTo, assignedVolunteer, workMode, action, volunteerId, notes } = req.body;
    const io = req.app.get('io');

    // 1. NGO allocates user requirement to a specific Volunteer
    if (action === 'allocate_volunteer' && (volunteerId || assignedVolunteer)) {
      const targetVolId = volunteerId || assignedVolunteer;
      aid.assignedTo = req.user._id;
      aid.assignedVolunteer = targetVolId;
      aid.workMode = 'ngo_allocated';
      aid.status = status || 'Assigned';
      await aid.save();

      const existingTask = await RescueTask.findOne({
        relatedAidRequest: aid._id,
        assignedVolunteer: targetVolId,
      });

      if (!existingTask) {
        const createdTask = await RescueTask.create({
          title: `NGO Relief: ${aid.category} (${aid.quantity})`,
          description: `${aid.description}${notes ? ` | NGO Note: ${notes}` : ''} | Requester: ${aid.citizen?.name || 'User'} (${aid.citizen?.phone || 'N/A'})`,
          priority: aid.urgency || 'High',
          assignedVolunteer: targetVolId,
          assignedBy: req.user._id,
          workSource: 'ngo',
          relatedAidRequest: aid._id,
          location: aid.location,
          status: 'Pending',
        });

        const populatedTask = await RescueTask.findById(createdTask._id)
          .populate('assignedVolunteer', 'name email phone availability')
          .populate('assignedBy', 'name role organizationName');

        await sendNotification(io, {
          recipient: targetVolId,
          type: 'task',
          title: `NGO Assigned Work: ${aid.category}`,
          message: `${req.user.organizationName || req.user.name} allocated ${aid.quantity} of ${aid.category} at ${aid.location?.address}.`,
          eventName: 'task_assigned',
          payload: populatedTask,
        });
      }
    } else {
      // 2. Direct NGO help OR Volunteer independent help OR status update
      if (status) aid.status = status;
      if (workMode) aid.workMode = workMode;

      if (assignedTo !== undefined) {
        aid.assignedTo = assignedTo || null;
        if (assignedTo && aid.status === 'Pending') aid.status = 'Assigned';
      }
      if (assignedVolunteer !== undefined) {
        aid.assignedVolunteer = assignedVolunteer || null;
        if (assignedVolunteer && aid.status === 'Pending') aid.status = 'Assigned';
      }

      if (req.user.role === 'volunteer' && !aid.workMode) {
        aid.workMode = 'volunteer_independent';
      }

      await aid.save();
    }

    const populated = await AidRequest.findById(aid._id)
      .populate('citizen', 'name email phone address')
      .populate('assignedTo', 'name email role organizationName phone')
      .populate('assignedVolunteer', 'name email phone availability skills');

    await sendNotification(io, {
      recipient: aid.citizen._id || aid.citizen,
      type: 'aid',
      title: `Aid Request Updated: ${aid.status}`,
      message: `Your ${aid.category} request is now ${aid.status}${
        populated.assignedVolunteer
          ? ` (Volunteer: ${populated.assignedVolunteer.name})`
          : populated.assignedTo
          ? ` (${populated.assignedTo.organizationName || populated.assignedTo.name})`
          : ''
      }.`,
      eventName: 'aid_updated',
      payload: populated,
    });

    if (populated.citizen?.email) {
      await sendEmailNotification({
        to: populated.citizen.email,
        subject: `RescueNet Aid Request Update: ${aid.status}`,
        text: `Hello ${populated.citizen.name},\n\nYour aid request for ${aid.quantity} of ${aid.category} has been updated to "${aid.status}".\n\nHandled by: ${req.user.organizationName || req.user.name}`,
        senderName: req.user.organizationName || req.user.name || 'RescueNet Relief',
      });
    }

    res.json(populated);
  } catch (err) {
    next(err);
  }
};

// @desc    Delete aid request
// @route   DELETE /api/aid-requests/:id
// @access  Private (Admin or owner)
const deleteAidRequest = async (req, res, next) => {
  try {
    const aid = await AidRequest.findById(req.params.id);
    if (!aid) return res.status(404).json({ message: 'Aid request not found' });

    if (req.user.role !== 'admin' && aid.citizen.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    await aid.deleteOne();
    res.json({ message: 'Aid request deleted' });
  } catch (err) {
    next(err);
  }
};

module.exports = { getAidRequests, createAidRequest, updateAidRequest, deleteAidRequest };
