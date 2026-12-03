import express from "express";
import Portfolio from "../models/Portfolio.js";

const router = express.Router();

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const clientUrl = () =>
  (process.env.CLIENT_URL || "http://localhost:5173").replace(/\/$/, "");

// A tiny page with preview tags, then it sends people to the real portfolio.
// Share links look like  https://your-server/share/your-address
router.get("/:slug", async (req, res) => {
  try {
    const p = await Portfolio.findOne({ slug: req.params.slug, isPublished: true })
      .select("slug fullName title bio photo")
      .lean();
    if (!p) return res.status(404).type("text").send("Portfolio not found");

    const target = `${clientUrl()}/p/${encodeURIComponent(p.slug)}`;
    const self = `${req.protocol}://${req.get("host")}/share/${encodeURIComponent(p.slug)}`;
    const title = [p.fullName, p.title].filter(Boolean).join(" – ") || "Portfolio";
    const description = (p.bio || `${p.fullName || "This person"}'s portfolio, made with Portify.`).slice(0, 180);
    const image = /^https:\/\/res\.cloudinary\.com\//.test(p.photo || "") ? p.photo : "";

    res.set("Cache-Control", "public, max-age=300");
    res.type("html").send(`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta property="og:type" content="profile">
<meta property="og:site_name" content="Portify">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(self)}">
${image ? `<meta property="og:image" content="${esc(image)}">` : ""}
<meta name="twitter:card" content="${image ? "summary_large_image" : "summary"}">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta http-equiv="refresh" content="0;url=${esc(target)}">
</head>
<body>
<p>Opening <a href="${esc(target)}">${esc(title)}</a>...</p>
</body>
</html>`);
  } catch (err) {
    res.status(500).type("text").send("Something went wrong");
  }
});

export default router;