import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6, select: false },

    role: {
      type: String,
      enum: [
        "Admin",
        "BlogWriter",
        "BlogClusterReviewer",
        "BlogReviewer1",
        "BlogReviewer2",
        "BlogDesigner",
        "BlogImageReviewer",
        "BlogFinalReviewer",
        "BlogPublisher",
        "BlogAssigner",
        "BlogIdeaGiver"
      ],
      default: "BlogWriter",
      index: true,
    },

    isActive: { type: Boolean, default: true },
    forcePasswordChange: { type: Boolean, default: true }, // admin-created users must change on first login
    lastLogin: { type: Date },

    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, // admin who created the account
  },
  { timestamps: true }
);

// hash password if modified
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

userSchema.methods.matchPassword = function (entered) {
  return bcrypt.compare(entered, this.password);
};

const User = mongoose.model("User", userSchema);

export default User;
