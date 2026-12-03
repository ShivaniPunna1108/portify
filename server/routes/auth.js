import express from "express";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Portfolio from "../models/Portfolio.js";
import PortfolioMessage from "../models/PortfolioMessage.js";
import auth from "../middleware/auth.js";
import { sendMail } from "../utils/mailer.js";

const router = express.Router();

const clientUrl = () =>
  (process.env.CLIENT_URL || "http://localhost:5173").replace(/\/$/, "");
const mailConfigured = () =>
  Boolean(process.env.BREVO_API_KEY && process.env.MAIL_FROM);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");
const newToken = () => crypto.randomBytes(32).toString("hex");
const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

// bcrypt only uses the first 72 characters, so we cap passwords there
const validPassword = (p) => typeof p === "string" && p.length >= 8 && p.length <= 72;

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

// Simple in-memory limiter: `max` actions per hour per key
const makeLimiter = (max) => {
  const hits = new Map();
  return (key) => {
    const now = Date.now();
    if (hits.size > 5000) hits.clear();
    const hit = hits.get(key);
    if (!hit || hit.resetAt < now) {
      hits.set(key, { count: 1, resetAt: now + 60 * 60 * 1000 });
      return true;
    }
    if (hit.count >= max) return false;
    hit.count += 1;
    return true;
  };
};
const allowLogin = makeLimiter(30);
const allowForgot = makeLimiter(5);
const allowResend = makeLimiter(3);
const allowDelete = makeLimiter(5);

const emailHtml = ({ name, intro, label, link, outro }) => `
<div style="font-family:system-ui,sans-serif;max-width:480px;margin:auto;color:#14142b">
  <h2 style="margin:0 0 12px">portify.</h2>
  <p>Hi ${esc(name)},</p>
  <p>${intro}</p>
  <p><a href="${link}" style="display:inline-block;padding:12px 22px;background:#6c4de6;color:#fff;border-radius:8px;text-decoration:none;font-weight:600">${label}</a></p>
  <p style="color:#666;font-size:13px">${outro}</p>
  <p style="color:#999;font-size:12px">Or paste this link into your browser:<br>${link}</p>
</div>`;

const sendVerification = async (user) => {
  const token = newToken();
  await User.updateOne(
    { _id: user._id },
    { verifyTokenHash: sha(token), verifyExpires: new Date(Date.now() + 24 * 60 * 60 * 1000) }
  );
  const link = `${clientUrl()}/verify?token=${token}`;
  await sendMail({
    to: user.email,
    subject: "Verify your email for Portify",
    text: `Hi ${user.name},\n\nConfirm your email address by opening this link:\n${link}\n\nThe link works for 24 hours. If you did not create a Portify account, you can ignore this email.`,
    html: emailHtml({
      name: user.name,
      intro: "Please confirm your email address to finish setting up your Portify account.",
      label: "Verify my email",
      link,
      outro: "This link works for 24 hours. If you did not create a Portify account, you can ignore this email.",
    }),
  });
};

/* ---------------- Register and login ---------------- */

router.post("/register", async (req, res) => {
  try {
    const name = String(req.body.name || "").trim().slice(0, 100);
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = req.body.password;

    if (!name || !email || !password) {
      return res.status(400).json({ error: "All fields are required" });
    }
    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ error: "Please enter a valid email address" });
    }
    if (!validPassword(password)) {
      return res.status(400).json({ error: "Password must be 8 to 72 characters" });
    }
    if (await User.findOne({ email })) {
      return res.status(409).json({ error: "Email already registered" });
    }

    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, password: hashed });

    // Do not fail sign up if the email cannot be sent
    sendVerification(user).catch((e) =>
      console.error("Verification email failed:", e.message)
    );

    res.status(201).json({ token: makeToken(user), user: publicUser(user) });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/login", async (req, res) => {
  try {
    if (!allowLogin(req.ip)) {
      return res.status(429).json({ error: "Too many attempts. Please try again later." });
    }
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");

    const user = await User.findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: "Invalid email or password" });
    }
    res.json({ token: makeToken(user), user: publicUser(user) });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/me", auth, async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) return res.status(404).json({ error: "User not found" });
  res.json(publicUser(user));
});

/* ---------------- Email verification ---------------- */

router.post("/verify", async (req, res) => {
  try {
    const hash = sha(String(req.body.token || ""));
    const user = await User.findOne({
      verifyTokenHash: hash,
      verifyExpires: { $gt: new Date() },
    }).select("+verifyTokenHash +verifyExpires");

    if (!user) {
      return res.status(400).json({ error: "This link is invalid or has expired" });
    }
    user.emailVerified = true;
    user.verifyTokenHash = "";
    user.verifyExpires = undefined;
    await user.save();
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/resend-verification", auth, async (req, res) => {
  try {
    if (!allowResend(String(req.userId))) {
      return res.status(429).json({ error: "Too many requests. Please try again later." });
    }
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ error: "User not found" });

    if (!user.emailVerified) await sendVerification(user);
    res.json({
      ok: true,
      alreadyVerified: !!user.emailVerified,
      emailConfigured: mailConfigured(),
    });
  } catch (err) {
    console.error("Resend verification failed:", err.message);
    res.status(500).json({ error: "Could not send the email" });
  }
});

/* ---------------- Forgot and reset password ---------------- */

router.post("/forgot", async (req, res) => {
  try {
    if (!allowForgot(req.ip)) {
      return res.status(429).json({ error: "Too many requests. Please try again later." });
    }
    const email = String(req.body.email || "").trim().toLowerCase();
    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ error: "Please enter a valid email address" });
    }

    const user = await User.findOne({ email });
    if (user) {
      try {
        const token = newToken();
        await User.updateOne(
          { _id: user._id },
          { resetTokenHash: sha(token), resetExpires: new Date(Date.now() + 60 * 60 * 1000) }
        );
        const link = `${clientUrl()}/reset?token=${token}`;
        await sendMail({
          to: user.email,
          subject: "Reset your Portify password",
          text: `Hi ${user.name},\n\nSomeone asked to reset the password for your Portify account. To choose a new one, open this link:\n${link}\n\nThe link works for 1 hour. If this was not you, you can ignore this email and your password will stay the same.`,
          html: emailHtml({
            name: user.name,
            intro: "Someone asked to reset the password for your Portify account.",
            label: "Choose a new password",
            link,
            outro: "This link works for 1 hour. If this was not you, ignore this email and your password will stay the same.",
          }),
        });
      } catch (e) {
        console.error("Reset email failed:", e.message);
      }
    }

    // Same answer whether or not the email exists
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/reset", async (req, res) => {
  try {
    const password = req.body.password;
    if (!validPassword(password)) {
      return res.status(400).json({ error: "Password must be 8 to 72 characters" });
    }

    const hash = sha(String(req.body.token || ""));
    const user = await User.findOne({
      resetTokenHash: hash,
      resetExpires: { $gt: new Date() },
    }).select("+resetTokenHash +resetExpires");

    if (!user) {
      return res.status(400).json({ error: "This link is invalid or has expired" });
    }

    user.password = await bcrypt.hash(password, 10);
    user.passwordSet = true;
    user.emailVerified = true; // they proved they own this email
    user.resetTokenHash = "";
    user.resetExpires = undefined;
    user.tokenVersion = (user.tokenVersion || 0) + 1; // logs out every old session
    await user.save();

    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

/* ---------------- Settings: change password, delete account ---------------- */

router.post("/change-password", auth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ error: "User not found" });

    if (user.passwordSet === false) {
      return res.status(400).json({
        error: "You signed in with Google. Use Forgot password to set a password.",
      });
    }
    if (!validPassword(newPassword)) {
      return res.status(400).json({ error: "New password must be 8 to 72 characters" });
    }
    if (!(await bcrypt.compare(String(currentPassword || ""), user.password))) {
      return res.status(401).json({ error: "Your current password is not correct" });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    user.tokenVersion = (user.tokenVersion || 0) + 1; // logs out other devices
    await user.save();

    res.json({ token: makeToken(user), user: publicUser(user) });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/delete-account", auth, async (req, res) => {
  try {
    if (!allowDelete(String(req.userId))) {
      return res.status(429).json({ error: "Too many attempts. Please try again later." });
    }
    if (req.body.confirm !== "DELETE") {
      return res.status(400).json({ error: "Type DELETE to confirm" });
    }

    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ error: "User not found" });

    if (user.passwordSet !== false) {
      const ok = await bcrypt.compare(String(req.body.password || ""), user.password);
      if (!ok) return res.status(401).json({ error: "Your password is not correct" });
    }

    const portfolio = await Portfolio.findOne({ user: user._id }).select("_id");
    if (portfolio) {
      await PortfolioMessage.deleteMany({ portfolio: portfolio._id });
      await Portfolio.deleteOne({ _id: portfolio._id });
    }
    await User.deleteOne({ _id: user._id });

    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "Could not delete the account" });
  }
});

export default router;