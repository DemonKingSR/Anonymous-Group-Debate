const mongoose = require('mongoose');
const User = mongoose.model('User');
const Debate = mongoose.model('Debate');
const Review = mongoose.model('Review');

// Get admin dashboard statistics
async function getDashboardStats(req, res) {
  try {
    const [userStats, debateStats, reviewStats] = await Promise.all([
      User.aggregate([
        {
          $group: {
            _id: null,
            totalUsers: { $sum: 1 },
            activeUsers: { $sum: { $cond: ['$isActive', 1, 0] } },
            adminUsers: { $sum: { $cond: [{ $eq: ['$role', 'admin'] }, 1, 0] } }
          }
        }
      ]),
      Debate.aggregate([
        {
          $group: {
            _id: null,
            totalDebates: { $sum: 1 },
            activeDebates: { $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] } },
            closedDebates: { $sum: { $cond: [{ $eq: ['$status', 'closed'] }, 1, 0] } }
          }
        }
      ]),
      Review.aggregate([
        {
          $group: {
            _id: null,
            totalReviews: { $sum: 1 },
            pendingReviews: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } },
            approvedReviews: { $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] } },
            averageRating: { $avg: '$rating' }
          }
        }
      ])
    ]);

    // Get recent activity (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentActivity = await Promise.all([
      User.countDocuments({ createdAt: { $gte: thirtyDaysAgo } }),
      Debate.countDocuments({ createdAt: { $gte: thirtyDaysAgo } }),
      Review.countDocuments({ createdAt: { $gte: thirtyDaysAgo } })
    ]);

    res.json({
      users: userStats[0] || { totalUsers: 0, activeUsers: 0, adminUsers: 0 },
      debates: debateStats[0] || { totalDebates: 0, activeDebates: 0, closedDebates: 0 },
      reviews: reviewStats[0] || { totalReviews: 0, pendingReviews: 0, approvedReviews: 0, averageRating: 0 },
      recentActivity: {
        newUsers: recentActivity[0],
        newDebates: recentActivity[1],
        newReviews: recentActivity[2]
      }
    });
  } catch (e) {
    res.status(500).json({ message: 'Failed to fetch dashboard statistics' });
  }
}

// Get all users for admin management
async function getUsers(req, res) {
  try {
    const { page = 1, limit = 20, search = '', role = 'all', status = 'all' } = req.query;
    const query = {};

    if (search) {
      query.$or = [
        { email: { $regex: search, $options: 'i' } },
        { displayName: { $regex: search, $options: 'i' } }
      ];
    }

    if (role !== 'all') {
      query.role = role;
    }

    if (status !== 'all') {
      query.isActive = status === 'active';
    }

    const users = await User.find(query)
      .select('-passwordHash')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .lean();

    const total = await User.countDocuments(query);
    const totalPages = Math.ceil(total / limit);

    res.json({
      users,
      pagination: {
        currentPage: parseInt(page),
        totalPages,
        totalUsers: total,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    });
  } catch (e) {
    res.status(500).json({ message: 'Failed to fetch users' });
  }
}

// Update user status (activate/deactivate)
async function updateUserStatus(req, res) {
  try {
    const { isActive } = req.body;
    const userId = req.params.id;

    if (typeof isActive !== 'boolean') {
      return res.status(400).json({ message: 'isActive must be a boolean' });
    }

    // Prevent admin from deactivating themselves
    if (userId === req.user.sub && !isActive) {
      return res.status(400).json({ message: 'Cannot deactivate your own account' });
    }

    const user = await User.findByIdAndUpdate(
      userId,
      { isActive },
      { new: true }
    ).select('-passwordHash');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ 
      message: `User ${isActive ? 'activated' : 'deactivated'} successfully`,
      user 
    });
  } catch (e) {
    res.status(500).json({ message: 'Failed to update user status' });
  }
}

// Update user role
async function updateUserRole(req, res) {
  try {
    const { role } = req.body;
    const userId = req.params.id;

    if (!['user', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role' });
    }

    // Prevent admin from removing their own admin role
    if (userId === req.user.sub && role !== 'admin') {
      return res.status(400).json({ message: 'Cannot remove your own admin role' });
    }

    const user = await User.findByIdAndUpdate(
      userId,
      { role },
      { new: true }
    ).select('-passwordHash');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ 
      message: `User role updated to ${role} successfully`,
      user 
    });
  } catch (e) {
    res.status(500).json({ message: 'Failed to update user role' });
  }
}

// Get user details with activity
async function getUserDetails(req, res) {
  try {
    const userId = req.params.id;
    
    const user = await User.findById(userId).select('-passwordHash').lean();
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Get user's activity
    const [debates, reviews] = await Promise.all([
      Debate.find({ author: userId })
        .select('title status createdAt')
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
      Review.find({ author: userId })
        .select('title rating status createdAt')
        .sort({ createdAt: -1 })
        .limit(10)
        .lean()
    ]);

    res.json({
      user,
      activity: {
        debates,
        reviews,
        totalDebates: await Debate.countDocuments({ author: userId }),
        totalReviews: await Review.countDocuments({ author: userId })
      }
    });
  } catch (e) {
    res.status(500).json({ message: 'Failed to fetch user details' });
  }
}

// Get system logs (simplified version)
async function getSystemLogs(req, res) {
  try {
    const { page = 1, limit = 50 } = req.query;
    
    // This is a simplified version - in a real app, you'd have a proper logging system
    const recentUsers = await User.find()
      .select('email displayName role isActive createdAt updatedAt')
      .sort({ updatedAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .lean();

    const logs = recentUsers.map(user => ({
      id: user._id,
      action: user.createdAt.getTime() === user.updatedAt.getTime() ? 'USER_CREATED' : 'USER_UPDATED',
      details: `User ${user.email} (${user.displayName || 'No display name'})`,
      timestamp: user.updatedAt,
      user: user.email
    }));

    res.json({
      logs,
      pagination: {
        currentPage: parseInt(page),
        hasNext: logs.length === parseInt(limit),
        hasPrev: page > 1
      }
    });
  } catch (e) {
    res.status(500).json({ message: 'Failed to fetch system logs' });
  }
}

module.exports = {
  getDashboardStats,
  getUsers,
  updateUserStatus,
  updateUserRole,
  getUserDetails,
  getSystemLogs
};
