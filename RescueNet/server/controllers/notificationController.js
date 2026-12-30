const Notification = require('../models/Notification');
const User = require('../models/User');
const Campaign = require('../models/Campaign');
const { sendEmailNotification } = require('../utils/emailService');
const { sendNotification } = require('../utils/notify');

// @desc    Get notifications for current user
// @route   GET /api/notifications
// @access  Private
const getNotifications = async (req, res, next) => {
  try {
    const notifications = await Notification.find({
      $or: [
        { recipient: req.user._id },
        { recipient: null, recipientRole: 'all' },
        { recipient: null, recipientRole: req.user.role },
      ],
    })
      .sort({ createdAt: -1 })
      .limit(40);

    const formatted = notifications.map((n) => ({
      ...n.toObject(),
      isReadByMe: n.isRead || n.readBy.some((id) => id.toString() === req.user._id.toString()),
    }));

    res.json(formatted);
  } catch (err) {
    next(err);
  }
};

// @desc    Mark notification as read
// @route   PUT /api/notifications/:id/read
// @access  Private
const markAsRead = async (req, res, next) => {
  try {
    const notif = await Notification.findByIdAndUpdate(
      req.params.id,
      { $addToSet: { readBy: req.user._id }, isRead: true },
      { new: true }
    );
    if (!notif) return res.status(404).json({ message: 'Notification not found' });
    res.json(notif);
  } catch (err) {
    next(err);
  }
};

// @desc    Mark all notifications as read
// @route   PUT /api/notifications/read-all
// @access  Private
const markAllAsRead = async (req, res, next) => {
  try {
    await Notification.updateMany(
      {
        $or: [
          { recipient: req.user._id },
          { recipient: null, recipientRole: 'all' },
          { recipient: null, recipientRole: req.user.role },
        ],
      },
      { $addToSet: { readBy: req.user._id } }
    );
    res.json({ message: 'All notifications marked as read' });
  } catch (err) {
    next(err);
  }
};

// @desc    Send email + in-app notification from NGO/Admin to volunteers or citizens
// @route   POST /api/notifications/email
// @access  Private (NGO, Admin)
const sendEmailBlast = async (req, res, next) => {
  try {
    const { targetType, campaignId, recipientId, subject, message } = req.body;

    if (!subject || !message) {
      return res.status(400).json({ message: 'Email subject and message are required' });
    }

    let recipients = [];

    if (targetType === 'all_volunteers') {
      recipients = await User.find({ role: 'volunteer', isActive: { $ne: false } }).select('name email role');
    } else if (targetType === 'all_citizens') {
      recipients = await User.find({ role: 'citizen', isActive: { $ne: false } }).select('name email role');
    } else if (targetType === 'campaign_volunteers') {
      if (!campaignId) {
        return res.status(400).json({ message: 'Campaign ID is required' });
      }
      const campaign = await Campaign.findById(campaignId).populate('volunteers', 'name email role');
      if (!campaign) {
        return res.status(404).json({ message: 'Campaign not found' });
      }
      recipients = campaign.volunteers || [];
    } else if (targetType === 'specific_user') {
      if (!recipientId) {
        return res.status(400).json({ message: 'Recipient user is required' });
      }
      const user = await User.findById(recipientId).select('name email role');
      if (!user) {
        return res.status(404).json({ message: 'Recipient user not found' });
      }
      recipients = [user];
    } else {
      return res.status(400).json({ message: 'Invalid targetType' });
    }

    if (recipients.length === 0) {
      return res.status(404).json({ message: 'No matching recipients found for this target group' });
    }

    const io = req.app.get('io');
    const senderName = req.user.organizationName || req.user.name || 'RescueNet NGO';
    const previewUrls = [];
    let sentCount = 0;
    let failedCount = 0;
    let mode = 'smtp';

    await Promise.all(
      recipients.map(async (recipient) => {
        const result = await sendEmailNotification({
          to: recipient.email,
          subject,
          text: `Hello ${recipient.name},\n\n${message}\n\nRegards,\n${senderName}`,
          senderName,
        });

        mode = result.mode || mode;
        if (result.success) {
          sentCount += 1;
          if (result.previewUrl) {
            previewUrls.push({ email: recipient.email, previewUrl: result.previewUrl });
          }
        } else {
          failedCount += 1;
        }

        await sendNotification(io, {
          recipient: recipient._id,
          type: 'campaign',
          title: subject,
          message,
        });
      })
    );

    res.json({
      message: `Notification sent to ${sentCount} recipient(s)`,
      sentCount,
      failedCount,
      mode,
      previewUrls,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getNotifications, markAsRead, markAllAsRead, sendEmailBlast };
