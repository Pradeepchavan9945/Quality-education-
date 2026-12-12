const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { allowRoles } = require('../middleware/roleMiddleware');
const { uploadSingleFile } = require('../middleware/uploadMiddleware');
const {
  uploadResource,
  uploadNewVersion,
  getVersionHistory,
  getAllResources,
  getMyResources,
  getPublishedResources,
  togglePublishResource,
} = require('../controllers/resourceController');

// GET /api/resources/published (Public library)
router.get('/published', getPublishedResources);

// GET /api/resources/my (Student's own resources)
router.get('/my', protect, allowRoles('student'), getMyResources);

// GET /api/resources (Faculty / Admin: all resources with filters)
router.get('/', protect, allowRoles('faculty', 'admin'), getAllResources);

// POST /api/resources/upload (Student only)
router.post('/upload', protect, allowRoles('student'), uploadSingleFile, uploadResource);

// PATCH /api/resources/:id/publish (Faculty / Admin)
router.patch('/:id/publish', protect, allowRoles('faculty', 'admin'), togglePublishResource);

// POST /api/resources/:id/versions (Owner student only)
router.post('/:id/versions', protect, allowRoles('student'), uploadSingleFile, uploadNewVersion);

// GET /api/resources/:id/versions (Owner, Faculty, Admin)
router.get('/:id/versions', protect, getVersionHistory);

module.exports = router;
