const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { allowRoles } = require('../middleware/roleMiddleware');
const {
  getStats,
  getUsers,
  toggleUserActive,
  addFaculty,
  getAdminResources,
  getActivities,
} = require('../controllers/adminController');

// All admin routes require authentication + admin role
router.use(protect, allowRoles('admin'));

router.get('/stats', getStats);
router.get('/users', getUsers);
router.patch('/users/:id/toggle-active', toggleUserActive);
router.post('/faculty', addFaculty);
router.get('/resources', getAdminResources);
router.get('/activities', getActivities);

module.exports = router;
