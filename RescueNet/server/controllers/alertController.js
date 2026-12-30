const Alert = require('../models/Alert');
const { sendNotification } = require('../utils/notify');

// @desc    Get all disaster alerts
// @route   GET /api/alerts
// @access  Public
const getAlerts = async (req, res, next) => {
  try {
    const { activeOnly, severity, disasterType } = req.query;
    const filter = {};
    if (activeOnly === 'true') filter.isActive = true;
    if (severity) filter.severity = severity;
    if (disasterType) filter.disasterType = disasterType;

    const alerts = await Alert.find(filter)
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 });
    res.json(alerts);
  } catch (err) {
    next(err);
  }
};

// @desc    Create disaster alert
// @route   POST /api/alerts
// @access  Private (Admin)
const createAlert = async (req, res, next) => {
  try {
    const alert = await Alert.create({
      ...req.body,
      createdBy: req.user._id,
    });

    const io = req.app.get('io');
    await sendNotification(io, {
      recipientRole: 'all',
      type: 'alert',
      title: `${alert.severity} ${alert.disasterType} Alert: ${alert.title}`,
      message: `${alert.affectedArea} — ${alert.description}`,
      eventName: 'new_alert',
      payload: alert,
    });

    res.status(201).json(alert);
  } catch (err) {
    next(err);
  }
};

// @desc    Update disaster alert
// @route   PUT /api/alerts/:id
// @access  Private (Admin)
const updateAlert = async (req, res, next) => {
  try {
    const alert = await Alert.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!alert) return res.status(404).json({ message: 'Alert not found' });

    const io = req.app.get('io');
    if (io) io.emit('alert_updated', alert);

    res.json(alert);
  } catch (err) {
    next(err);
  }
};

// @desc    Delete disaster alert
// @route   DELETE /api/alerts/:id
// @access  Private (Admin)
const deleteAlert = async (req, res, next) => {
  try {
    const alert = await Alert.findById(req.params.id);
    if (!alert) return res.status(404).json({ message: 'Alert not found' });
    await alert.deleteOne();
    res.json({ message: 'Alert deleted' });
  } catch (err) {
    next(err);
  }
};

module.exports = { getAlerts, createAlert, updateAlert, deleteAlert };
