import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import userModel from "../model/user.model.js";

await mongoose.connect("mongodb+srv://viraj:viraj@cluster0.pdygn2j.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0");
const hash = await bcrypt.hash("Admin@123", 10);

await userModel.create({
  name: "Super Admin",
  email: "admin@company.com",
  password: hash,
  role: "Admin",
  forcePasswordChange: false,   // you’re setting it directly
});
console.log("Admin created");
process.exit();
