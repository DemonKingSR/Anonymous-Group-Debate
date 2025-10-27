const mongoose = require('mongoose');
const Review = mongoose.model('Review');
const User = mongoose.model('User');

// Get all reviews (public - only approved reviews)
async function list(req, res) {
  try {
    const { page = 1, limit = 10, rating, sortBy = 'createdAt' } = req.query;
    const query = { status: 'approved', isVisible: true };
    
    if (rating) {
      const ratingNum = parseInt(rating);
      if (ratingNum >= 1 && ratingNum <= 5) {
        query.rating = ratingNum;
      }
    }

    const sortOptions = {};
    const validSortFields = ['createdAt', 'rating', 'helpfulVotes'];
    const sortField = validSortFields.includes(sortBy) ? sortBy : 'createdAt';
    sortOptions[sortField] = sortField === 'rating' ? -1 : -1; // Newest first, highest rating first

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit))); // Limit between 1-50

    const reviews = await Review.find(query)
      .sort(sortOptions)
      .limit(limitNum)
      .skip((pageNum - 1) * limitNum)
      .select('-moderatedBy -moderationNote -reportCount')
      .lean();

    const total = await Review.countDocuments(query);
    const totalPages = Math.ceil(total / limitNum);

    res.json({
      reviews: reviews || [],
      pagination: {
        currentPage: pageNum,
        totalPages,
        totalReviews: total,
        hasNext: pageNum < totalPages,
        hasPrev: pageNum > 1
      }
    });
  } catch (e) {
    console.error('Error fetching reviews:', e);
    res.status(500).json({ message: 'Failed to fetch reviews' });
  }
}

// Get single review
async function get(req, res) {
  try {
    const review = await Review.findById(req.params.id)
      .populate('author', 'displayName')
      .lean();
    
    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    // Only show approved reviews to non-admins
    if (review.status !== 'approved' && (!req.user || req.user.role !== 'admin')) {
      return res.status(404).json({ message: 'Review not found' });
    }

    res.json(review);
  } catch (e) {
    res.status(500).json({ message: 'Failed to fetch review' });
  }
}

// Create new review (authenticated users only)
async function create(req, res) {
  try {
    const { title, content, rating, isAnonymous = false } = req.body;
    
    if (!title || !content || !rating) {
      return res.status(400).json({ message: 'Title, content, and rating are required' });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5' });
    }

    // Get user info
    const user = await User.findById(req.user.sub);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const review = new Review({
      title: title.trim(),
      content: content.trim(),
      rating: parseInt(rating),
      author: req.user.sub,
      authorName: isAnonymous ? 'Anonymous' : (user.displayName || 'Anonymous'),
      isAnonymous
    });

    await review.save();
    res.status(201).json({ message: 'Review submitted for moderation', reviewId: review._id });
  } catch (e) {
    res.status(500).json({ message: 'Failed to create review' });
  }
}

// Update review (author only, pending reviews only)
async function update(req, res) {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    if (!review.canEdit(req.user.sub)) {
      return res.status(403).json({ message: 'Cannot edit this review' });
    }

    const { title, content, rating, isAnonymous } = req.body;
    
    if (title) review.title = title.trim();
    if (content) review.content = content.trim();
    if (rating) {
      if (rating < 1 || rating > 5) {
        return res.status(400).json({ message: 'Rating must be between 1 and 5' });
      }
      review.rating = parseInt(rating);
    }
    if (typeof isAnonymous === 'boolean') {
      review.isAnonymous = isAnonymous;
      const user = await User.findById(req.user.sub);
      review.authorName = isAnonymous ? 'Anonymous' : (user.displayName || 'Anonymous');
    }

    await review.save();
    res.json({ message: 'Review updated successfully' });
  } catch (e) {
    res.status(500).json({ message: 'Failed to update review' });
  }
}

// Delete review (author only, pending reviews only)
async function deleteReview(req, res) {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    if (!review.canEdit(req.user.sub)) {
      return res.status(403).json({ message: 'Cannot delete this review' });
    }

    await Review.findByIdAndDelete(req.params.id);
    res.json({ message: 'Review deleted successfully' });
  } catch (e) {
    res.status(500).json({ message: 'Failed to delete review' });
  }
}

// Get user's own reviews
async function getUserReviews(req, res) {
  try {
    const reviews = await Review.find({ author: req.user.sub })
      .sort({ createdAt: -1 })
      .lean();

    res.json(reviews);
  } catch (e) {
    res.status(500).json({ message: 'Failed to fetch user reviews' });
  }
}

// Admin: Get all reviews for moderation
async function adminList(req, res) {
  try {
    const { page = 1, limit = 20, status = 'all' } = req.query;
    const query = {};
    
    if (status !== 'all') {
      query.status = status;
    }

    const reviews = await Review.find(query)
      .populate('author', 'displayName email')
      .populate('moderatedBy', 'displayName')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .lean();

    const total = await Review.countDocuments(query);
    const totalPages = Math.ceil(total / limit);

    // Get status counts
    const statusCounts = await Review.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    const counts = {
      all: total,
      pending: 0,
      approved: 0,
      rejected: 0
    };

    statusCounts.forEach(item => {
      counts[item._id] = item.count;
    });

    res.json({
      reviews,
      pagination: {
        currentPage: parseInt(page),
        totalPages,
        totalReviews: total,
        hasNext: page < totalPages,
        hasPrev: page > 1
      },
      statusCounts: counts
    });
  } catch (e) {
    res.status(500).json({ message: 'Failed to fetch reviews for moderation' });
  }
}

// Admin: Moderate review
async function moderate(req, res) {
  try {
    const { status, note = '' } = req.body;
    
    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    review.moderate(req.user.sub, status, note);
    await review.save();

    res.json({ message: `Review ${status} successfully` });
  } catch (e) {
    res.status(500).json({ message: 'Failed to moderate review' });
  }
}

// Get review statistics
async function getStats(req, res) {
  try {
    const stats = await Review.aggregate([
      {
        $group: {
          _id: null,
          totalReviews: { $sum: 1 },
          averageRating: { $avg: '$rating' },
          approvedReviews: {
            $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] }
          },
          pendingReviews: {
            $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] }
          }
        }
      }
    ]);

    const ratingDistribution = await Review.aggregate([
      { $match: { status: 'approved' } },
      { $group: { _id: '$rating', count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);

    // Handle case when no reviews exist
    const defaultStats = {
      totalReviews: 0,
      averageRating: 0,
      approvedReviews: 0,
      pendingReviews: 0
    };

    const result = stats.length > 0 ? stats[0] : defaultStats;

    res.json({
      ...result,
      ratingDistribution: ratingDistribution.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {})
    });
  } catch (e) {
    console.error('Error fetching review stats:', e);
    res.status(500).json({ message: 'Failed to fetch statistics' });
  }
}

module.exports = {
  list,
  get,
  create,
  update,
  delete: deleteReview,
  getUserReviews,
  adminList,
  moderate,
  getStats
};
