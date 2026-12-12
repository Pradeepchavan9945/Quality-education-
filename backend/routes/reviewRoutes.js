const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { allowRoles } = require('../middleware/roleMiddleware');
const { submitReview, getResourceReviews } = require('../controllers/reviewController');

// POST /api/reviews/:resourceId (Faculty or Admin only)
router.post('/:resourceId', protect, allowRoles('faculty', 'admin'), submitReview);

// GET /api/reviews/:resourceId (Owner, Faculty, Admin)
router.get('/:resourceId', protect, getResourceReviews);

module.exports = router;
