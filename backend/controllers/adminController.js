const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Resource = require('../models/Resource');
const Review = require('../models/Review');

// @desc    Get dashboard statistics
// @route   GET /api/admin/stats
const getStats = async (req, res) => {
  try {
    const [
      totalStudents,
      totalFaculty,
      totalResources,
      pendingReviews,
      approvedResources,
      rejectedResources,
      publishedResources,
    ] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'faculty' }),
      Resource.countDocuments(),
      Resource.countDocuments({ status: 'pending' }),
      Resource.countDocuments({ status: 'approved' }),
      Resource.countDocuments({ status: 'rejected' }),
      Resource.countDocuments({ status: 'approved', isPublished: true }),
    ]);

    return res.status(200).json({
      success: true,
      stats: {
        totalStudents,
        totalFaculty,
        totalResources,
        pendingReviews,
        approvedResources,
        rejectedResources,
        publishedResources,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server error fetching statistics' });
  }
};

// @desc    Get users by role (student or faculty) with optional search
// @route   GET /api/admin/users
const getUsers = async (req, res) => {
  try {
    const { role, search } = req.query;
    const query = {};

    if (role === 'student' || role === 'faculty') {
      query.role = role;
    } else {
      query.role = { $in: ['student', 'faculty'] };
    }

    if (search && search.trim() !== '') {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [{ name: regex }, { email: regex }];
    }

    const users = await User.find(query).select('-password').sort({ createdAt: -1 });
    return res.status(200).json({ success: true, count: users.length, users });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server error fetching users' });
  }
};

// @desc    Activate or deactivate a student/faculty account
// @route   PATCH /api/admin/users/:id/toggle-active
const toggleUserActive = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    if (user.role === 'admin') {
      return res.status(403).json({ success: false, message: 'Cannot deactivate an admin account' });
    }

    user.isActive = user.isActive === false ? true : false;
    await user.save();

    return res.status(200).json({
      success: true,
      message: `Account ${user.isActive ? 'activated' : 'deactivated'} successfully`,
      user,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server error updating user status' });
  }
};

// @desc    Add a new faculty account securely
// @route   POST /api/admin/faculty
const addFaculty = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide name, email, and password' });
    }
    if (password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(400).json({ success: false, message: 'A user with this email already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const faculty = await User.create({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      role: 'faculty',
      isActive: true,
    });

    return res.status(201).json({
      success: true,
      message: 'Faculty account created successfully',
      user: {
        id: faculty._id,
        name: faculty.name,
        email: faculty.email,
        role: faculty.role,
        isActive: faculty.isActive,
        createdAt: faculty.createdAt,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server error creating faculty account' });
  }
};

// @desc    Monitor all uploaded resources
// @route   GET /api/admin/resources
const getAdminResources = async (req, res) => {
  try {
    const { status, search } = req.query;
    const query = {};
    if (status && status !== 'all') {
      query.status = status;
    }
    if (search && search.trim() !== '') {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [{ title: regex }, { subject: regex }];
    }

    const resources = await Resource.find(query)
      .populate('uploadedBy', 'name email role')
      .sort({ createdAt: -1 });

    return res.status(200).json({ success: true, count: resources.length, resources });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server error fetching resources' });
  }
};

// @desc    Get recent system activities
// @route   GET /api/admin/activities
const getActivities = async (req, res) => {
  try {
    const [recentUsers, recentResources, recentReviews] = await Promise.all([
      User.find({ role: { $in: ['student', 'faculty'] } })
        .select('name email role createdAt')
        .sort({ createdAt: -1 })
        .limit(8),
      Resource.find()
        .populate('uploadedBy', 'name')
        .select('title subject status isPublished createdAt updatedAt')
        .sort({ createdAt: -1 })
        .limit(8),
      Review.find()
        .populate('reviewerId', 'name')
        .populate('resourceId', 'title')
        .sort({ reviewedAt: -1 })
        .limit(8),
    ]);

    const activities = [];

    recentUsers.forEach((u) => {
      activities.push({
        type: u.role === 'faculty' ? 'Faculty Registration' : 'Student Registration',
        description: `${u.name} (${u.email}) registered as ${u.role}`,
        date: u.createdAt,
      });
    });

    recentResources.forEach((r) => {
      activities.push({
        type: 'Resource Upload',
        description: `"${r.title}" (${r.subject}) uploaded by ${r.uploadedBy?.name || 'Student'}`,
        date: r.createdAt,
      });
      if (r.isPublished) {
        activities.push({
          type: 'Resource Published',
          description: `"${r.title}" is published in the student library`,
          date: r.updatedAt,
        });
      }
    });

    recentReviews.forEach((rev) => {
      activities.push({
        type: `Faculty ${rev.decision.replace('_', ' ')}`,
        description: `${rev.reviewerId?.name || 'Faculty'} marked "${rev.resourceId?.title || 'Resource'}" as ${rev.decision.replace('_', ' ')}`,
        date: rev.reviewedAt,
      });
    });

    activities.sort((a, b) => new Date(b.date) - new Date(a.date));

    return res.status(200).json({
      success: true,
      activities: activities.slice(0, 20),
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server error fetching activities' });
  }
};

module.exports = {
  getStats,
  getUsers,
  toggleUserActive,
  addFaculty,
  getAdminResources,
  getActivities,
};
