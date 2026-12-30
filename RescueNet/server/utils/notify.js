const Notification = require('../models/Notification');

/**
 * Creates a persistent notification and broadcasts it via Socket.IO.
 */
const sendNotification = async (io, { recipient = null, recipientRole = 'all', type = 'system', title, message, eventName, payload }) => {
  try {
    const notification = await Notification.create({
      recipient,
      recipientRole,
      type,
      title,
      message,
    });

    if (io) {
      if (recipient) {
        io.to(`user_${recipient}`).emit('notification', notification);
      } else if (recipientRole && recipientRole !== 'all') {
        io.to(`role_${recipientRole}`).emit('notification', notification);
      } else {
        io.emit('notification', notification);
      }

      if (eventName && payload) {
        io.emit(eventName, payload);
      }
    }

    return notification;
  } catch (err) {
    console.error('Notification error:', err.message);
    return null;
  }
};

module.exports = { sendNotification };
