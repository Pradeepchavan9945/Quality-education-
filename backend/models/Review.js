const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  resourceId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Resource',
    required: true,
  },
  reviewerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  decision: {
    type: String,
    enum: ['approved', 'rejected', 'changes_requested'],
    required: [true, 'Review decision is required'],
  },
  feedback: {
    type: String,
    trim: true,
    default: '',
  },
  reviewedAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Review', reviewSchema);
