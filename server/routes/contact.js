import express from "express";
import Message from "../models/Message.js";
import { sendContactNotification } from "../utils/sendEmail.js";

const router = express.Router();

// Allow each visitor 3 messages per hour
const hits = new Map();
const allow = (key) => {
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const hit = hits.get(key);
  if (!hit || hit.resetAt < now) {
    hits.set(key, { count: 1, resetAt: now + 60 * 60 * 1000 });
    return true;
  }
  if (hit.count >= 3) return false;
  hit.count += 1;
  return true;
};

router.post("/", async (req, res) => {
  try {
    const body = req.body || {};
    // Hidden field that only bots fill in
    if (body.website) return res.json({ ok: true });

    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim();
    const message = String(body.message || "").trim();

    if (!name || !email || !message) {
      return res.status(400).json({ error: "Please fill in all fields" });
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ error: "Please enter a valid email address" });
    }
    if (message.length < 10) {
      return res.status(400).json({ error: "Your message is a bit short" });
    }
    if (!allow(req.ip)) {
      return res.status(429).json({ error: "Too many messages. Please try again later." });
    }

    await Message.create({
  name: name.slice(0, 100),
  email: email.slice(0, 200),
  message: message.slice(0, 2000),
});

await sendContactNotification({
  name,
  email,
  message,
});
    res.status(201).json({ ok: true });
  } catch (err) {
  console.log(err);

  res.status(500).json({
    error: "Could not send your message",
  });
}
});

export default router;