import express from "express";
import Portfolio from "../models/Portfolio.js";
import auth from "../middleware/auth.js";

const router = express.Router();

const dayKey = (offset = 0) =>
  new Date(Date.now() - offset * 86400000).toISOString().slice(0, 10);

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
const allowView = makeLimiter(30);
const allowClick = makeLimiter(120);

// The only things we count
const CLICK_KEY =
  /^(github|linkedin|website|email|resume|resumePage|pdf|copyLink|project-(?:[0-9]|1[0-9]))$/;

const LABELS = {
  github: "GitHub",
  linkedin: "LinkedIn",
  website: "Website",
  email: "Email",
  resume: "Resume file",
  resumePage: "Resume page",
  pdf: "PDF downloads",
  copyLink: "Link copies",
};

// My numbers: total views, last 7 days, rating, most clicked
router.get("/me/summary", auth, async (req, res) => {
  try {
    const p = await Portfolio.findOne({ user: req.userId }).select(
      "+views +dailyViews +clicks ratingSum ratingCount projects.title"
    );
    if (!p) {
      return res.json({
        views: 0,
        last7: [],
        ratingAvg: 0,
        ratingCount: 0,
        clicks: [],
        clickTotal: 0,
      });
    }

    const byDay = new Map((p.dailyViews || []).map((d) => [d.date, d.count]));
    const last7 = [];
    for (let i = 6; i >= 0; i--) {
      const date = dayKey(i);
      last7.push({
        date,
        label: new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
          weekday: "short",
          timeZone: "UTC",
        }),
        count: byDay.get(date) || 0,
      });
    }

    const raw = p.clicks && typeof p.clicks === "object" ? p.clicks : {};
    const clicks = Object.entries(raw)
      .map(([key, count]) => {
        const m = /^project-(\d+)$/.exec(key);
        const label = m
          ? `Project: ${p.projects?.[Number(m[1])]?.title || `#${Number(m[1]) + 1}`}`
          : LABELS[key] || key;
        return { key, label, count: Number(count) || 0 };
      })
      .filter((c) => c.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
    const clickTotal = Object.values(raw).reduce((sum, n) => sum + (Number(n) || 0), 0);

    res.json({
      views: p.views || 0,
      last7,
      ratingAvg: p.ratingCount ? p.ratingSum / p.ratingCount : 0,
      ratingCount: p.ratingCount || 0,
      clicks,
      clickTotal,
    });
  } catch (err) {
    res.status(500).json({ error: "Could not load insights" });
  }
});

// A visitor clicked something on a public portfolio
router.post("/:slug/click", async (req, res) => {
  try {
    const key = String(req.body?.key || "");
    if (!CLICK_KEY.test(key)) {
      return res.status(400).json({ error: "Unknown click" });
    }
    if (!allowClick(`${req.ip}:${req.params.slug}`)) return res.json({ ok: true });

    await Portfolio.updateOne(
      { slug: req.params.slug, isPublished: true },
      { $inc: { [`clicks.${key}`]: 1 } }
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "Could not record the click" });
  }
});

// A visitor opened a public portfolio
router.post("/:slug", async (req, res) => {
  try {
    if (!allowView(`${req.ip}:${req.params.slug}`)) return res.json({ ok: true });

    const date = dayKey();
    const base = { slug: req.params.slug, isPublished: true };

    const bumped = await Portfolio.updateOne(
      { ...base, "dailyViews.date": date },
      { $inc: { views: 1, "dailyViews.$.count": 1 } }
    );
    if (!bumped.matchedCount) {
      await Portfolio.updateOne(base, {
        $inc: { views: 1 },
        $push: { dailyViews: { $each: [{ date, count: 1 }], $slice: -30 } },
      });
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "Could not record the view" });
  }
});

export default router;