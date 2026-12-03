import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    passwordSet: { type: Boolean, default: true },
    emailVerified: { type: Boolean, default: false },
    googleId: { type: String, default: "", index: true },
    tokenVersion: { type: Number, default: 0 },
    verifyTokenHash: { type: String, default: "", select: false },
    verifyExpires: { type: Date, select: false },
    resetTokenHash: { type: String, default: "", select: false },
    resetExpires: { type: Date, select: false },
  },
  { timestamps: true }
);

export default mongoose.model("User", userSchema);