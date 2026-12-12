import express from "express";
import mongoose from "mongoose";
import Portfolio from "../models/Portfolio.js";
import PortfolioMessage from "../models/PortfolioMessage.js";
import User from "../models/User.js";
import auth from "../middleware/auth.js";
import { notifyNewMessage } from "../utils/notify.js";

const router = express.Router();

const FIELDS = [
  "fullName", "title", "bio", "location", "template",
  "skills", "education", "projects", "links", "isPublished",
  "listed", "acceptMessages", "accent", "font", "hiddenSections",
  "photo", "resumeUrl", "experience", "certifications",
  "achievements", "services", "testimonials", "languages", "sectionOrder",];

const RESERVED = ["login", "signup", "dashboard", "api", "p", "admin", "inbox"];
const CONTENT_SECTIONS = [
  "skills", "projects", "experience", "education", "certifications",
  "achievements", "services", "testimonials", "languages",
];
const SECTIONS = [...CONTENT_SECTIONS, "contact"];const FONTS = ["", "sans", "serif", "mono"];

// Images must come from Cloudinary (https). Resume links must be https.
const IMAGE_RE = /^https:\/\/res\.cloudinary\.com\/\S+$/;
const HTTPS_RE = /^https:\/\/\S+$/;
// Strict email check, so reply links in the inbox can't be tampered with
const EMAIL_RE = /^[^\s@?&=#,;<>"'%]+@[^\s@?&=#,;<>"'%]+\.[^\s@?&=#,;<>"'%]+$/;

const text = (v, max) => String(v ?? "").trim().slice(0, max);

// Clean a list of objects: keep only the given fields, trim and cap lengths
const cleanList = (arr, fields, max = 20) =>
  (Array.isArray(arr) ? arr : [])
    .slice(0, max)
    .map((item) =>
      Object.fromEntries(
        fields.map((f) => [f, text(item?.[f], f === "description" ? 600 : 160)])
      )
    )
    .filter((item) => fields.some((f) => item[f]));

const cleanProjects = (arr) =>
  (Array.isArray(arr) ? arr : [])
    .slice(0, 20)
    .map((p) => ({
      title: text(p?.title, 120),
      description: text(p?.description, 600),
      link: text(p?.link, 300),
      image: IMAGE_RE.test(text(p?.image, 500)) ? text(p.image, 500) : "",
      tech: (Array.isArray(p?.tech) ? p.tech : [])
        .slice(0, 12)
        .map((t) => text(t, 40))
        .filter(Boolean),
    }))
    .filter((p) => p.title);

const cleanSlug = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/(^-|-$)/g, "");

const makeSlug = async (name) => {
  const base = cleanSlug(name) || "portfolio";
  let slug = base;
  while (await Portfolio.exists({ slug })) {
    slug = `${base}-${Math.floor(1000 + Math.random() * 9000)}`;
  }
  return slug;
};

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
const allowRating = makeLimiter(3);
const allowMessage = makeLimiter(3);

// Get my portfolio (null if I haven't created one yet)
router.get("/me", auth, async (req, res) => {
  const portfolio = await Portfolio.findOne({ user: req.userId });
  res.json(portfolio);
});

// Create or update my portfolio
router.put("/me", auth, async (req, res) => {
  try {
    const updates = {};
    for (const key of FIELDS) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }

    if (updates.accent !== undefined) {
      updates.accent = String(updates.accent);
      if (!/^(#[0-9a-fA-F]{6})?$/.test(updates.accent)) {
        return res.status(400).json({ error: "Accent color must look like #6c4de6" });
      }
    }
    if (updates.font !== undefined && !FONTS.includes(updates.font)) {
      return res.status(400).json({ error: "That font is not available" });
    }
    if (updates.hiddenSections !== undefined) {
      updates.hiddenSections = (Array.isArray(updates.hiddenSections)
        ? updates.hiddenSections
        : []
      ).filter((s) => SECTIONS.includes(s));
    }

    if (updates.photo !== undefined) {
      updates.photo = text(updates.photo, 500);
      if (updates.photo && !IMAGE_RE.test(updates.photo)) {
        return res.status(400).json({ error: "Please upload your photo through Portify" });
      }
    }
    if (updates.resumeUrl !== undefined) {
      updates.resumeUrl = text(updates.resumeUrl, 500);
      if (updates.resumeUrl && !HTTPS_RE.test(updates.resumeUrl)) {
        return res.status(400).json({ error: "Resume link must start with https://" });
      }
    }

    if (updates.experience !== undefined) {
      updates.experience = cleanList(updates.experience, ["role", "company", "period", "description"]);
    }
    if (updates.education !== undefined) {
      updates.education = cleanList(updates.education, ["school", "degree", "year"]);
    }
    if (updates.certifications !== undefined) {
      updates.certifications = cleanList(updates.certifications, ["name", "issuer", "year"]);
    }
    if (updates.projects !== undefined) {
      updates.projects = cleanProjects(updates.projects);
    }
        if (updates.achievements !== undefined) {
      updates.achievements = cleanList(updates.achievements, ["title", "detail", "year"]);
    }
    if (updates.services !== undefined) {
      updates.services = cleanList(updates.services, ["name", "description"], 12);
    }
    if (updates.languages !== undefined) {
      updates.languages = cleanList(updates.languages, ["name", "level"], 12);
    }
    if (updates.testimonials !== undefined) {
      updates.testimonials = (Array.isArray(updates.testimonials) ? updates.testimonials : [])
        .slice(0, 10)
        .map((t) => ({
          quote: text(t?.quote, 500),
          author: text(t?.author, 100),
          role: text(t?.role, 120),
        }))
        .filter((t) => t.quote);
    }
    if (updates.sectionOrder !== undefined) {
      const seen = new Set();
      updates.sectionOrder = (Array.isArray(updates.sectionOrder) ? updates.sectionOrder : []).filter(
        (id) => CONTENT_SECTIONS.includes(id) && !seen.has(id) && seen.add(id)
      );
    }

    let portfolio = await Portfolio.findOne({ user: req.userId });
    if (!portfolio) {
      const user = await User.findById(req.userId);
      const slug = await makeSlug(updates.fullName || user.name);
      portfolio = new Portfolio({ user: req.userId, slug, ...updates });
    } else {
      portfolio.set(updates);
    }

    // Custom address (slug)
    if (typeof req.body.slug === "string" && req.body.slug.trim()) {
      const wanted = cleanSlug(req.body.slug);
      if (wanted.length < 3) {
        return res.status(400).json({ error: "Address must be at least 3 characters" });
      }
      if (RESERVED.includes(wanted)) {
        return res.status(400).json({ error: "That address is reserved" });
      }
      if (wanted !== portfolio.slug) {
        const taken = await Portfolio.exists({
          slug: wanted,
          _id: { $ne: portfolio._id },
        });
        if (taken) {
          return res.status(409).json({ error: "That address is already taken" });
        }
        portfolio.slug = wanted;
      }
    }
        if (portfolio.blocked && portfolio.isPublished) {
      return res.status(403).json({
        error: "This portfolio was taken offline by the site admin. Please contact support.",
      });
    }

    await portfolio.save();
    res.json(portfolio);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

/* ---------------- Inbox (owner only) ---------------- */

// How many messages I have, and how many are unread
router.get("/me/messages/count", auth, async (req, res) => {
  try {
    const portfolio = await Portfolio.findOne({ user: req.userId }).select("_id");
    if (!portfolio) return res.json({ unread: 0, total: 0 });
    const [unread, total] = await Promise.all([
      PortfolioMessage.countDocuments({ portfolio: portfolio._id, read: false }),
      PortfolioMessage.countDocuments({ portfolio: portfolio._id }),
    ]);
    res.json({ unread, total });
  } catch (err) {
    res.status(500).json({ error: "Could not load messages" });
  }
});

// My messages, newest first
router.get("/me/messages", auth, async (req, res) => {
  try {
    const portfolio = await Portfolio.findOne({ user: req.userId }).select("_id");
    if (!portfolio) return res.json([]);
    const list = await PortfolioMessage.find({ portfolio: portfolio._id })
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();
    res.json(
      list.map((m) => ({
        id: m._id,
        name: m.name,
        email: m.email,
        message: m.message,
        read: m.read,
        createdAt: m.createdAt,
      }))
    );
  } catch (err) {
    res.status(500).json({ error: "Could not load messages" });
  }
});

// Mark a message read or unread
router.patch("/me/messages/:id", auth, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid message" });
    }
    const portfolio = await Portfolio.findOne({ user: req.userId }).select("_id");
    if (!portfolio) return res.status(404).json({ error: "Message not found" });

    const msg = await PortfolioMessage.findOneAndUpdate(
      { _id: req.params.id, portfolio: portfolio._id },
      { read: Boolean(req.body.read) },
      { new: true }
    );
    if (!msg) return res.status(404).json({ error: "Message not found" });
    res.json({ id: msg._id, read: msg.read });
  } catch (err) {
    res.status(500).json({ error: "Could not update the message" });
  }
});

// Delete a message
router.delete("/me/messages/:id", auth, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid message" });
    }
    const portfolio = await Portfolio.findOne({ user: req.userId }).select("_id");
    if (!portfolio) return res.status(404).json({ error: "Message not found" });

    const result = await PortfolioMessage.deleteOne({
      _id: req.params.id,
      portfolio: portfolio._id,
    });
    if (!result.deletedCount) return res.status(404).json({ error: "Message not found" });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "Could not delete the message" });
  }
});

/* ---------------- Public ---------------- */

// Public portfolio by slug (only if published)
router.get("/public/:slug", async (req, res) => {
  const portfolio = await Portfolio.findOne({
    slug: req.params.slug,
    isPublished: true,
  }).select("-user -__v");

  if (!portfolio) return res.status(404).json({ error: "Portfolio not found" });
  res.json(portfolio);
});

// Rate a public portfolio (1 to 5 stars)
router.post("/public/:slug/rate", async (req, res) => {
  try {
    const value = Number(req.body.rating);
    if (!Number.isInteger(value) || value < 1 || value > 5) {
      return res.status(400).json({ error: "Rating must be a whole number from 1 to 5" });
    }
    if (!allowRating(`${req.ip}:${req.params.slug}`)) {
      return res.status(429).json({ error: "Too many ratings. Please try again later." });
    }

    const portfolio = await Portfolio.findOneAndUpdate(
      { slug: req.params.slug, isPublished: true },
      { $inc: { ratingSum: value, ratingCount: 1 } },
      { new: true }
    ).select("ratingSum ratingCount");

    if (!portfolio) return res.status(404).json({ error: "Portfolio not found" });
    res.json({ ratingSum: portfolio.ratingSum, ratingCount: portfolio.ratingCount });
  } catch (err) {
    res.status(500).json({ error: "Could not save your rating" });
  }
});

// A visitor sends a message to the portfolio owner
router.post("/public/:slug/message", async (req, res) => {
  try {
    const body = req.body || {};
    // Hidden field that only bots fill in
    if (body.website) return res.json({ ok: true });

    const name = text(body.name, 100);
    const email = text(body.email, 200);
    const message = text(body.message, 2000);

    if (!name || !email || !message) {
      return res.status(400).json({ error: "Please fill in all fields" });
    }
    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ error: "Please enter a valid email address" });
    }
    if (message.length < 10) {
      return res.status(400).json({ error: "Your message is a bit short" });
    }
    if (!allowMessage(`${req.ip}:${req.params.slug}`)) {
      return res.status(429).json({ error: "Too many messages. Please try again later." });
    }

    const portfolio = await Portfolio.findOne({
      slug: req.params.slug,
      isPublished: true,
      acceptMessages: { $ne: false },
    }).select("_id");
    if (!portfolio) {
      return res.status(404).json({ error: "This portfolio is not accepting messages" });
    }

    const stored = await PortfolioMessage.countDocuments({ portfolio: portfolio._id });
    if (stored >= 1000) {
      return res.status(429).json({ error: "This inbox is full right now" });
    }

    await PortfolioMessage.create({
      portfolio: portfolio._id,
      name,
      email: email.toLowerCase(),
      message,
    });
        // Tell the owner by email (this never blocks or fails the visitor's request)
    notifyNewMessage(portfolio._id, { name, email: email.toLowerCase(), message }).catch((e) =>
      console.error("Message notification failed:", e.message)
    );
    res.status(201).json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "Could not send your message" });
  }
});

export default router;