import auth from "./auth.js";
import User from "../models/User.js";

const adminEmails = () =>
  (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

// Admin = an email in ADMIN_EMAILS that has also been verified
export const isAdminUser = (user) =>
  !!user && !!user.emailVerified && adminEmails().includes(user.email);

// Logged in first, then checked against the admin list on every request
export const adminOnly = [
  auth,
  async (req, res, next) => {
    try {
      const user = await User.findById(req.userId).select("email emailVerified");
      if (!isAdminUser(user)) {
        return res.status(403).json({ error: "You do not have access to this page" });
      }
      next();
    } catch (err) {
      res.status(500).json({ error: "Server error" });
    }
  },
];