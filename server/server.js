import express from "express";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";
import connectDB from "./config/db.js";
import authRoutes from "./routes/auth.js";
import googleRoutes from "./routes/google.js";
import portfolioRoutes from "./routes/portfolio.js";
import contactRoutes from "./routes/contact.js";
import exploreRoutes from "./routes/explore.js";
import viewsRoutes from "./routes/views.js";
import shareRoutes from "./routes/share.js";
import aiRoutes from "./routes/ai.js";
import adminRoutes from "./routes/admin.js";
import notifyRoutes from "./routes/notify.js";

dotenv.config();

// Stop early with a clear message if something important is missing
if (!process.env.MONGO_URI) {
  console.error("MONGO_URI is missing. Fix your environment settings.");
  process.exit(1);
}
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error("JWT_SECRET is missing or too short (use at least 32 characters).");
  process.exit(1);
}

const app = express();

// Behind Render's proxy: use the real visitor address for the rate limits
app.set("trust proxy", 1);

app.use(helmet());

// Only our own website may call the API from a browser
const clientUrl = (process.env.CLIENT_URL || "http://localhost:5173").replace(/\/$/, "");
const extraOrigins = (process.env.CORS_EXTRA_ORIGINS || "")
  .split(",")
  .map((s) => s.trim().replace(/\/$/, ""))
  .filter(Boolean);
const allowedOrigins = [clientUrl, ...extraOrigins];

app.use(
  cors({
    origin(origin, callback) {
      // No origin means a direct request (health checks, link previews)
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      callback(new Error("Not allowed by CORS"));
    },
  })
);

app.use(express.json({ limit: "1mb" }));

app.get("/", (req, res) => {
  res.send("Welcome to Portify API!");
});

// Used by Render to check the server is alive
app.get("/health", (req, res) => {
  res.json({ ok: true });
});

app.use("/api/auth", authRoutes);
app.use("/api/auth/google", googleRoutes);
app.use("/api/portfolio", portfolioRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api/explore", exploreRoutes);
app.use("/api/views", viewsRoutes);
app.use("/share", shareRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/notify", notifyRoutes);

// Last resort: never show stack traces to visitors
app.use((err, req, res, next) => {
  if (err.message === "Not allowed by CORS") {
    return res.status(403).json({ error: "This website is not allowed to use the API" });
  }
  console.error(err);
  res.status(500).json({ error: "Server error" });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();

  app.listen(PORT, () => {
    console.log(`Portify server running on port ${PORT}`);
  });
};

startServer();