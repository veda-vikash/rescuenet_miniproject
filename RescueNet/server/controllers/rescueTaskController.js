const RescueTask = require('../models/RescueTask');
const SOS = require('../models/SOS');
const AidRequest = require('../models/AidRequest');
const { sendNotification } = require('../utils/notify');

// @desc    Get rescue tasks
// @route   GET /api/tasks
// @access  Private
const getRescueTasks = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = {};
    if (status) filter.status = status;

    if (req.user.role === 'volunteer') {
      filter.assignedVolunteer = req.user._id;
    } else if (req.user.role === 'ngo') {
      filter.assignedBy = req.user._id;
    }

    const tasks = await RescueTask.find(filter)
      .populate('assignedVolunteer', 'name email phone availability skills')
      .populate('assignedBy', 'name role organizationName')
      .populate('relatedSOS', 'emergencyType priority status location')
      .populate('relatedAidRequest', 'category quantity urgency status location workMode')
      .sort({ createdAt: -1 });
    res.json(tasks);
  } catch (err) {
    next(err);
  }
};

// @desc    Assign a new rescue task (NGO or Admin allocates work to Volunteer)
// @route   POST /api/tasks
// @access  Private (Admin, NGO)
const createRescueTask = async (req, res, next) => {
  try {
    const workSource = req.user.role === 'ngo' ? 'ngo' : req.body.workSource || 'admin';
    const task = await RescueTask.create({
      ...req.body,
      workSource,
      assignedBy: req.user._id,
    });

    const populated = await RescueTask.findById(task._id)
      .populate('assignedVolunteer', 'name email phone availability skills')
      .populate('assignedBy', 'name role organizationName')
      .populate('relatedAidRequest', 'category quantity urgency status location workMode');

    const io = req.app.get('io');
    await sendNotification(io, {
      recipient: task.assignedVolunteer,
      type: 'task',
      title: `New ${workSource.toUpperCase()} Work Allocated: ${task.title}`,
      message: `Priority: ${task.priority} at ${task.location?.address || 'designated coordinates'}.`,
      eventName: 'task_assigned',
      payload: populated,
    });

    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
};

// @desc    Update rescue task status or progress
// @route   PUT /api/tasks/:id
// @access  Private (Volunteer, Admin, NGO)
const updateRescueTask = async (req, res, next) => {
  try {
    const task = await RescueTask.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });

    if (
      req.user.role === 'volunteer' &&
      task.assignedVolunteer.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ message: 'Not authorized to update this task' });
    }

    const { status, progressNotes } = req.body;
    if (status) task.status = status;
    if (progressNotes !== undefined) task.progressNotes = progressNotes;

    await task.save();

    // Sync related SOS status if applicable
    if (task.relatedSOS) {
      if (status === 'In Progress') {
        await SOS.findByIdAndUpdate(task.relatedSOS, { status: 'In Progress' });
      } else if (status === 'Completed') {
        await SOS.findByIdAndUpdate(task.relatedSOS, { status: 'Resolved', resolvedAt: new Date() });
      }
    }

    // Sync related AidRequest status if applicable
    if (task.relatedAidRequest) {
      let mappedAidStatus = null;
      if (status === 'Accepted') mappedAidStatus = 'Assigned';
      else if (status === 'In Progress') mappedAidStatus = 'In Transit';
      else if (status === 'Completed') mappedAidStatus = 'Delivered';
      else if (status === 'Rejected') mappedAidStatus = 'Pending';

      if (mappedAidStatus) {
        const updateFields = { status: mappedAidStatus };
        if (status === 'Rejected') {
          updateFields.assignedVolunteer = null;
          updateFields.workMode = 'unassigned';
        }
        await AidRequest.findByIdAndUpdate(task.relatedAidRequest, updateFields);
      }
    }

    const populated = await RescueTask.findById(task._id)
      .populate('assignedVolunteer', 'name email phone availability skills')
      .populate('assignedBy', 'name role organizationName')
      .populate('relatedAidRequest', 'category quantity urgency status location workMode');

    const io = req.app.get('io');
    await sendNotification(io, {
      recipient: task.assignedBy,
      type: 'task',
      title: `Task Updated: ${task.title}`,
      message: `Status changed to ${task.status} by ${req.user.name}.`,
      eventName: 'task_updated',
      payload: populated,
    });

    res.json(populated);
  } catch (err) {
    next(err);
  }
};

// @desc    Delete rescue task
// @route   DELETE /api/tasks/:id
// @access  Private (Admin, NGO owner)
const deleteRescueTask = async (req, res, next) => {
  try {
    const task = await RescueTask.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });
    if (req.user.role !== 'admin' && task.assignedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    await task.deleteOne();
    res.json({ message: 'Task deleted' });
  } catch (err) {
    next(err);
  }
};

module.exports = { getRescueTasks, createRescueTask, updateRescueTask, deleteRescueTask };
