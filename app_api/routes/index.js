const express = require('express');
const router = express.Router();

const authCtrl = require('../controllers/auth');
const debatesCtrl = require('../controllers/debates');
const repliesCtrl = require('../controllers/replies');
const votesCtrl = require('../controllers/votes');
const aiCtrl = require('../controllers/ai');
const reviewsCtrl = require('../controllers/reviews');
const adminCtrl = require('../controllers/admin');
const { requireAuth, requireAdmin, requireActiveUser } = require('../services/auth');

// Auth
router.post('/auth/signup', authCtrl.signup);
router.post('/auth/login', authCtrl.login);

// Debates
router.get('/debates', debatesCtrl.list);
router.get('/debates/:id', debatesCtrl.get);
router.post('/debates', requireAuth, debatesCtrl.create);
router.post('/debates/:id/close', requireAuth, debatesCtrl.close);

// Replies
router.get('/debates/:id/replies', repliesCtrl.listByDebate);
router.post('/debates/:id/replies', requireAuth, repliesCtrl.create);

// Votes
router.get('/debates/:id/votes', votesCtrl.tally);
router.post('/debates/:id/votes', requireAuth, votesCtrl.vote);

// AI Summary
router.post('/debates/:id/summary', requireAuth, aiCtrl.generateSummary);
router.get('/debates/:id/summary', aiCtrl.getSummary);

// Reviews
router.get('/reviews', reviewsCtrl.list);
router.get('/reviews/stats', reviewsCtrl.getStats);
router.get('/reviews/:id', reviewsCtrl.get);
router.post('/reviews', requireAuth, requireActiveUser, reviewsCtrl.create);
router.put('/reviews/:id', requireAuth, requireActiveUser, reviewsCtrl.update);
router.delete('/reviews/:id', requireAuth, requireActiveUser, reviewsCtrl.delete);
router.get('/user/reviews', requireAuth, reviewsCtrl.getUserReviews);

// Admin Routes
router.get('/admin/dashboard', requireAdmin, adminCtrl.getDashboardStats);
router.get('/admin/users', requireAdmin, adminCtrl.getUsers);
router.get('/admin/users/:id', requireAdmin, adminCtrl.getUserDetails);
router.patch('/admin/users/:id/status', requireAdmin, adminCtrl.updateUserStatus);
router.patch('/admin/users/:id/role', requireAdmin, adminCtrl.updateUserRole);
router.get('/admin/reviews', requireAdmin, reviewsCtrl.adminList);
router.patch('/admin/reviews/:id/moderate', requireAdmin, reviewsCtrl.moderate);
router.get('/admin/logs', requireAdmin, adminCtrl.getSystemLogs);

module.exports = router;
