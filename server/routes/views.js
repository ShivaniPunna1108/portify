import express from "express";
import Portfolio from "../models/Portfolio.js";
import auth from "../middleware/auth.js";

const router = express.Router();

const dayKey = (offset = 0) =>
  new Date(Date.now() - offset * 86400000).toISOString().slice(0, 10);

// Allow each visitor at most 30 view pings per hour per portfolio
const hits = new Map();
const allow = (key) => {
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const hit = hits.get(key);
  if (!hit || hit.resetAt < now) {
    hits.set(key, { count: 1, resetAt: now + 60 * 60 * 1000 });
    return true;
  }
  if (hit.count >= 30) return false;
  hit.count += 1;
  return true;
};

// My numbers: total views, last 7 days, rating
router.get("/me/summary", auth, async (req, res) => {
  try {
    const p = await Portfolio.findOne({ user: req.userId }).select(
      "+views +dailyViews ratingSum ratingCount"
    );
    if (!p) {
      return res.json({ views: 0, last7: [], ratingAvg: 0, ratingCount: 0 });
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

    res.json({
      views: p.views || 0,
      last7,
      ratingAvg: p.ratingCount ? p.ratingSum / p.ratingCount : 0,
      ratingCount: p.ratingCount || 0,
    });
  } catch (err) {
    res.status(500).json({ error: "Could not load insights" });
  }
});

// A visitor opened a public portfolio
router.post("/:slug", async (req, res) => {
  try {
    if (!allow(`${req.ip}:${req.params.slug}`)) return res.json({ ok: true });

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