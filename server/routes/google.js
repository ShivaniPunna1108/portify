import express from "express";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";
import User from "../models/User.js";

const router = express.Router();

const makeToken = (user) =>
  jwt.sign({ id: user._id, tv: user.tokenVersion || 0 }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });

const publicUser = (u) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  emailVerified: !!u.emailVerified,
  passwordSet: u.passwordSet !== false,
});

// Allow each visitor 20 Google sign-in attempts per hour
const hits = new Map();
const allow = (key) => {
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const hit = hits.get(key);
  if (!hit || hit.resetAt < now) {
    hits.set(key, { count: 1, resetAt: now + 60 * 60 * 1000 });
    return true;
  }
  if (hit.count >= 20) return false;
  hit.count += 1;
  return true;
};

const randomPasswordHash = async () =>
  bcrypt.hash(crypto.randomBytes(32).toString("hex"), 10);

router.post("/", async (req, res) => {
  try {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) {
      return res.status(503).json({ error: "Google sign-in is not set up yet" });
    }
    if (!allow(req.ip)) {
      return res.status(429).json({ error: "Too many attempts. Please try again later." });
    }

    const credential = String(req.body.credential || "");
    if (!credential) return res.status(400).json({ error: "Missing Google credential" });

    // Google signs this token. We check the signature and that it was made for our app.
    const client = new OAuth2Client(clientId);
    const ticket = await client.verifyIdToken({ idToken: credential, audience: clientId });
    const payload = ticket.getPayload();

    if (!payload?.email || !payload.email_verified) {
      return res.status(401).json({ error: "Your Google email address is not verified" });
    }

    const email = payload.email.toLowerCase();
    const googleId = payload.sub;
    const name = String(payload.name || email.split("@")[0]).trim().slice(0, 100);

    let user = await User.findOne({ $or: [{ googleId }, { email }] });

    if (!user) {
      user = await User.create({
        name,
        email,
        password: await randomPasswordHash(),
        passwordSet: false,
        emailVerified: true,
        googleId,
      });
    } else {
      if (user.googleId && user.googleId !== googleId) {
        return res.status(401).json({ error: "This email is linked to a different Google account" });
      }

      if (!user.googleId) {
        user.googleId = googleId;

        // If the existing account never verified its email, someone else may have
        // registered with this address. Remove any password they know, and log out
        // their sessions, before the real owner takes over.
        if (!user.emailVerified) {
          user.password = await randomPasswordHash();
          user.passwordSet = false;
          user.tokenVersion = (user.tokenVersion || 0) + 1;
        }
        user.emailVerified = true;
        await user.save();
      } else if (!user.emailVerified) {
        user.emailVerified = true;
        await user.save();
      }
    }

    res.json({ token: makeToken(user), user: publicUser(user) });
  } catch (err) {
    console.error("Google sign-in failed:", err.message);
    res.status(401).json({ error: "Google sign-in failed. Please try again." });
  }
});

export default router;