const express = require('express');
const router = express.Router();
const {
  getRescueTasks,
  createRescueTask,
  updateRescueTask,
  deleteRescueTask,
} = require('../controllers/rescueTaskController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.route('/')
  .get(protect, getRescueTasks)
  .post(protect, authorize('admin', 'ngo'), createRescueTask);

router.route('/:id')
  .put(protect, authorize('volunteer', 'admin', 'ngo'), updateRescueTask)
  .delete(protect, authorize('admin', 'ngo'), deleteRescueTask);

module.exports = router;
