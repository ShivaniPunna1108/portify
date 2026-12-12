import express from "express";
import Portfolio from "../models/Portfolio.js";
import User from "../models/User.js";
import auth from "../middleware/auth.js";

const router = express.Router();

// Is the switch on, and can we actually send to this account?
router.get("/me", auth, async (req, res) => {
  try {
    const [user, portfolio] = await Promise.all([
      User.findById(req.userId).select("email emailVerified"),
      Portfolio.findOne({ user: req.userId }).select("notifyOnMessage"),
    ]);
    if (!user) return res.status(404).json({ error: "User not found" });

    res.json({
      enabled: portfolio ? portfolio.notifyOnMessage !== false : true,
      hasPortfolio: !!portfolio,
      email: user.email,
      emailVerified: !!user.emailVerified,
    });
  } catch (err) {
    res.status(500).json({ error: "Could not load the setting" });
  }
});

router.put("/me", auth, async (req, res) => {
  try {
    const portfolio = await Portfolio.findOneAndUpdate(
      { user: req.userId },
      { notifyOnMessage: Boolean(req.body.enabled) },
      { new: true }
    ).select("notifyOnMessage");

    if (!portfolio) {
      return res.status(404).json({ error: "Save your portfolio first" });
    }
    res.json({ enabled: portfolio.notifyOnMessage !== false });
  } catch (err) {
    res.status(500).json({ error: "Could not save the setting" });
  }
});

export default router;