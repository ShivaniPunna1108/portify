import jwt from "jsonwebtoken";
import User from "../models/User.js";

export default async function auth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Not authorized" });

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);

    // A password change or reset logs out every older session
    const user = await User.findById(payload.id).select("tokenVersion");
    if (!user || (payload.tv ?? 0) !== (user.tokenVersion ?? 0)) {
      return res.status(401).json({ error: "Session expired. Please log in again." });
    }

    req.userId = payload.id;
    next();
  } catch {
    res.status(401).json({ error: "Invalid or expired token" });
  }
}