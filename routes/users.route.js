import express from "express";
import { 
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
} from "../controllers/users.controller.js";
import { protect, restrictTo } from "../middleware/auth.middleware.js";


const router = express.Router();

// Protect all routes
router.use(protect);

// Get roles (accessible to all authenticated users)

// Admin only routes
router.get("/", restrictTo("Admin"), getAllUsers);
router.delete("/:id", restrictTo("Admin"), deleteUser);

// Routes accessible to users (with permission checks in controller)
router.get("/:id", getUserById);
router.patch("/:id", updateUser);

export default router;