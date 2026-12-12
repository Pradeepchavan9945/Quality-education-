const Review = require('../models/Review');
const Resource = require('../models/Resource');

// @desc    Submit a faculty review (approve, reject, request changes)
// @route   POST /api/reviews/:resourceId
const submitReview = async (req, res) => {
  try {
    const { decision, feedback } = req.body;
    const allowedDecisions = ['approved', 'rejected', 'changes_requested'];

    if (!decision || !allowedDecisions.includes(decision)) {
      return res.status(400).json({
        success: false,
        message: 'Decision must be approved, rejected, or changes_requested',
      });
    }

    if ((decision === 'rejected' || decision === 'changes_requested') && (!feedback || feedback.trim() === '')) {
      return res.status(400).json({
        success: false,
        message: 'Please provide feedback when rejecting or requesting changes',
      });
    }

    const resource = await Resource.findById(req.params.resourceId);
    if (!resource) {
      return res.status(404).json({
        success: false,
        message: 'Resource not found',
      });
    }

    const review = await Review.create({
      resourceId: resource._id,
      reviewerId: req.user._id,
      decision,
      feedback: feedback ? feedback.trim() : '',
    });

    resource.status = decision;
    if (decision !== 'approved') {
      resource.isPublished = false;
    }
    await resource.save();

    return res.status(201).json({
      success: true,
      message: `Resource ${decision.replace('_', ' ')} successfully`,
      review,
      resource,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error while submitting review',
    });
  }
};

// @desc    Get all reviews for a resource (Owner, Faculty, Admin)
// @route   GET /api/reviews/:resourceId
const getResourceReviews = async (req, res) => {
  try {
    const resource = await Resource.findById(req.params.resourceId);
    if (!resource) {
      return res.status(404).json({
        success: false,
        message: 'Resource not found',
      });
    }

    const isOwner = resource.uploadedBy.toString() === req.user._id.toString();
    const isFacultyOrAdmin = req.user.role === 'faculty' || req.user.role === 'admin';

    if (!isOwner && !isFacultyOrAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Access denied',
      });
    }

    const reviews = await Review.find({ resourceId: resource._id })
      .populate('reviewerId', 'name email role')
      .sort({ reviewedAt: -1 });

    return res.status(200).json({
      success: true,
      count: reviews.length,
      reviews,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching reviews',
    });
  }
};

module.exports = { submitReview, getResourceReviews };
