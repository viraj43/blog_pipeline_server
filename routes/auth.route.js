import express from "express";
import { registerUser,loginUser, refreshToken, logoutUser } from "../controllers/auth.controller.js";
import { protect, restrictTo } from "../middleware/auth.middleware.js";

const router = express.Router();

// Public routes
router.post("/login", loginUser);
router.post("/refresh", refreshToken);
router.post("/logout", protect, logoutUser);

// Admin only route to create new users
router.post("/register", protect, restrictTo("Admin"), registerUser);

export default router;