const express = require('express');
const router = express.Router();
const { getNotifications, markAsRead, markAllAsRead, sendEmailBlast } = require('../controllers/notificationController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.get('/', protect, getNotifications);
router.post('/email', protect, authorize('ngo', 'admin'), sendEmailBlast);
router.put('/read-all', protect, markAllAsRead);
router.put('/:id/read', protect, markAsRead);

module.exports = router;
