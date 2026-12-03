import express from "express";
import Portfolio from "../models/Portfolio.js";

const router = express.Router();

// Published portfolios that chose to appear on the Explore page
router.get("/", async (req, res) => {
  try {
    const list = await Portfolio.find({
      isPublished: true,
      listed: { $ne: false },
      fullName: { $exists: true, $ne: "" },
    })
      .select("slug fullName title location template skills ratingSum ratingCount")
      .sort({ updatedAt: -1 })
      .limit(60)
      .lean();

    res.json(
      list.map((p) => ({
        slug: p.slug,
        fullName: p.fullName,
        title: p.title || "",
        location: p.location || "",
        template: p.template,
        skills: (p.skills || []).slice(0, 4),
        ratingCount: p.ratingCount || 0,
        rating: p.ratingCount ? p.ratingSum / p.ratingCount : 0,
      }))
    );
  } catch (err) {
    res.status(500).json({ error: "Could not load portfolios" });
  }
});

export default router;