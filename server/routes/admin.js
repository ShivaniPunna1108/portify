import express from "express";
import mongoose from "mongoose";
import User from "../models/User.js";
import Portfolio from "../models/Portfolio.js";
import PortfolioMessage from "../models/PortfolioMessage.js";
import Message from "../models/Message.js";
import { adminOnly, isAdminUser } from "../middleware/admin.js";

const router = express.Router();

// Every route below needs an admin
router.use(adminOnly);

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/* ---------------- Overview ---------------- */
router.get("/stats", async (req, res) => {
  try {
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const [
      users, verified, newUsers, portfolios, published, blocked,
      viewsAgg, siteTotal, siteUnread, inboxTotal,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ emailVerified: true }),
      User.countDocuments({ createdAt: { $gte: weekAgo } }),
      Portfolio.countDocuments(),
      Portfolio.countDocuments({ isPublished: true }),
      Portfolio.countDocuments({ blocked: true }),
      Portfolio.aggregate([{ $group: { _id: null, views: { $sum: "$views" } } }]),
      Message.countDocuments(),
      Message.countDocuments({ read: { $ne: true } }),
      PortfolioMessage.countDocuments(),
    ]);

    res.json({
      users,
      verified,
      newUsers,
      portfolios,
      published,
      blocked,
      views: viewsAgg[0]?.views || 0,
      siteMessages: siteTotal,
      siteUnread,
      portfolioMessages: inboxTotal,
    });
  } catch (err) {
    res.status(500).json({ error: "Could not load stats" });
  }
});

/* ---------------- Users and portfolios ---------------- */
router.get("/users", async (req, res) => {
  try {
    const q = String(req.query.q || "").trim().slice(0, 80);
    const filter = q
      ? {
          $or: [
            { name: { $regex: escapeRegex(q), $options: "i" } },
            { email: { $regex: escapeRegex(q), $options: "i" } },
          ],
        }
      : {};

    const users = await User.find(filter).sort({ createdAt: -1 }).limit(100).lean();
    const portfolios = await Portfolio.find({ user: { $in: users.map((u) => u._id) } })
      .select("user slug isPublished listed blocked ratingSum ratingCount +views")
      .lean();
    const byUser = new Map(portfolios.map((p) => [String(p.user), p]));

    res.json(
      users.map((u) => {
        const p = byUser.get(String(u._id));
        return {
          id: u._id,
          name: u.name,
          email: u.email,
          emailVerified: !!u.emailVerified,
          google: !!u.googleId,
          isAdmin: isAdminUser(u),
          createdAt: u.createdAt,
          portfolio: p
            ? {
                id: p._id,
                slug: p.slug,
                isPublished: !!p.isPublished,
                listed: p.listed !== false,
                blocked: !!p.blocked,
                views: p.views || 0,
                ratingCount: p.ratingCount || 0,
                ratingAvg: p.ratingCount ? p.ratingSum / p.ratingCount : 0,
              }
            : null,
        };
      })
    );
  } catch (err) {
    res.status(500).json({ error: "Could not load users" });
  }
});

// Take a portfolio offline (and stop its owner from republishing), or restore it
router.post("/portfolios/:id/block", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid portfolio" });
    }
    const blocked = Boolean(req.body.blocked);
    const update = blocked ? { blocked: true, isPublished: false } : { blocked: false };

    const p = await Portfolio.findByIdAndUpdate(req.params.id, update, { new: true }).select(
      "blocked isPublished"
    );
    if (!p) return res.status(404).json({ error: "Portfolio not found" });
    res.json({ ok: true, blocked: !!p.blocked, isPublished: !!p.isPublished });
  } catch (err) {
    res.status(500).json({ error: "Could not update the portfolio" });
  }
});

// Delete a user, with their portfolio and inbox messages
router.delete("/users/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid user" });
    }
    if (String(req.userId) === req.params.id) {
      return res.status(400).json({ error: "You cannot delete your own account here" });
    }

    const target = await User.findById(req.params.id).select("email emailVerified");
    if (!target) return res.status(404).json({ error: "User not found" });
    if (isAdminUser(target)) {
      return res.status(400).json({ error: "Admin accounts cannot be deleted here" });
    }

    const portfolio = await Portfolio.findOne({ user: target._id }).select("_id");
    if (portfolio) {
      await PortfolioMessage.deleteMany({ portfolio: portfolio._id });
      await Portfolio.deleteOne({ _id: portfolio._id });
    }
    await User.deleteOne({ _id: target._id });

    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "Could not delete the user" });
  }
});

/* ---------------- Messages from the site's Contact page ---------------- */
router.get("/messages", async (req, res) => {
  try {
    const list = await Message.find().sort({ createdAt: -1 }).limit(200).lean();
    res.json(
      list.map((m) => ({
        id: m._id,
        name: m.name,
        email: m.email,
        message: m.message,
        read: !!m.read,
        createdAt: m.createdAt,
      }))
    );
  } catch (err) {
    res.status(500).json({ error: "Could not load messages" });
  }
});

router.patch("/messages/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid message" });
    }
    const m = await Message.findByIdAndUpdate(
      req.params.id,
      { read: Boolean(req.body.read) },
      { new: true }
    );
    if (!m) return res.status(404).json({ error: "Message not found" });
    res.json({ id: m._id, read: !!m.read });
  } catch (err) {
    res.status(500).json({ error: "Could not update the message" });
  }
});

router.delete("/messages/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid message" });
    }
    const result = await Message.deleteOne({ _id: req.params.id });
    if (!result.deletedCount) return res.status(404).json({ error: "Message not found" });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "Could not delete the message" });
  }
});

export default router;