import express from "express";
import { 
  getAllBlogs,
  createBlog,
  getBlogById,
  updateBlog,
  updateBlogStatus,
  assignBlog,
  deleteBlog
} from "../controllers/blog.controller.js";
import { protect, restrictTo } from "../middleware/auth.middleware.js";

const router = express.Router();

// Protect all routes
router.use(protect);

// Main CRUD routes
router.get("/", getAllBlogs);
router.post("/", restrictTo("Admin", "BlogIdeaGiver", "BlogAssigner"), createBlog);
router.get("/:id", getBlogById);
router.patch("/:id", updateBlog);
router.delete("/:id", restrictTo("Admin"), deleteBlog);

// Special workflow routes
router.patch("/:id/status", updateBlogStatus);
router.patch("/:id/assign", restrictTo("Admin", "BlogAssigner"), assignBlog);

export default router;