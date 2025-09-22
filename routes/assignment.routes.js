import express from 'express';
import { 
  bulkAssignBlog,
  getAssignableBlogs,
  getAssignmentOverview
} from '../controllers/blog.controller.js';
import { getUsersByRole } from '../controllers/users.controller.js';
import { protect, restrictTo } from '../middleware/auth.middleware.js';

const router = express.Router();

// Assignment-specific routes
router.get('/blogs', protect, restrictTo('Admin', 'BlogAssigner'), getAssignableBlogs);
router.get('/users', protect, restrictTo('Admin', 'BlogAssigner'), getUsersByRole);
router.get('/overview', protect, restrictTo('Admin', 'BlogAssigner'), getAssignmentOverview);
router.post('/:id/bulk-assign', protect, restrictTo('Admin', 'BlogAssigner'), bulkAssignBlog);

export default router;