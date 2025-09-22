import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';

import userRoutes from './routes/users.route.js'
import authRoutes from './routes/auth.route.js'
import blogRoutes from './routes/blog.route.js'
import assignmentRoutes from './routes/assignment.routes.js'

import { connectDB } from './config/db.js';



const app = express();

dotenv.config();

const PORT = process.env.PORT;

// Middleware
app.use(express.json());
app.use(cookieParser());
app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  })
);

// Routes
app.use("/api/v1/auth",authRoutes)
app.use("/api/v1/user",userRoutes)
app.use("/api/v1/blogs", blogRoutes);
app.use('/api/v1/assignment', assignmentRoutes);

// MongoDB Connection

// Server
app.listen(PORT, () => {
    console.log("server is running on PORT:" + PORT);
    connectDB();
});