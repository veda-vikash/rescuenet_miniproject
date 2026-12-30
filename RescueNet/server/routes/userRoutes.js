const express = require('express');
const router = express.Router();
const { getUsers, updateUserByAdmin, deleteUser } = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.route('/')
  .get(protect, authorize('admin', 'ngo'), getUsers);

router.route('/:id')
  .put(protect, authorize('admin'), updateUserByAdmin)
  .delete(protect, authorize('admin'), deleteUser);

module.exports = router;
