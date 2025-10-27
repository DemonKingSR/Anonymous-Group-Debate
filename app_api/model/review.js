const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    content: { type: String, required: true, trim: true, maxlength: 2000 },
    rating: { type: Number, required: true, min: 1, max: 5 },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    authorName: { type: String, trim: true }, // Store display name for performance
    isAnonymous: { type: Boolean, default: false },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    moderatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    moderatedAt: { type: Date },
    moderationNote: { type: String, trim: true },
    isVisible: { type: Boolean, default: true },
    helpfulVotes: { type: Number, default: 0 },
    reportCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Index for efficient queries
reviewSchema.index({ status: 1, createdAt: -1 });
reviewSchema.index({ author: 1, createdAt: -1 });
reviewSchema.index({ rating: 1 });

// Virtual for formatted creation date
reviewSchema.virtual('formattedDate').get(function() {
  return this.createdAt.toLocaleDateString();
});

// Method to check if review can be edited
reviewSchema.methods.canEdit = function(userId) {
  return this.author.toString() === userId && this.status === 'pending';
};

// Method to moderate review
reviewSchema.methods.moderate = function(adminId, status, note = '') {
  this.status = status;
  this.moderatedBy = adminId;
  this.moderatedAt = new Date();
  this.moderationNote = note;
};

module.exports = mongoose.model('Review', reviewSchema);
