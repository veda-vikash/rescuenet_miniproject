const express = require('express');
const router = express.Router();
const {
  getMissingPersons,
  createMissingPerson,
  updateMissingPerson,
  deleteMissingPerson,
} = require('../controllers/missingPersonController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const upload = require('../middleware/uploadMiddleware');

router.route('/')
  .get(getMissingPersons)
  .post(protect, upload.single('photo'), createMissingPerson);

router.route('/:id')
  .put(protect, authorize('admin', 'ngo', 'volunteer'), updateMissingPerson)
  .delete(protect, deleteMissingPerson);

module.exports = router;
