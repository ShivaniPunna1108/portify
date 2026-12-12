import mongoose from "mongoose";

const TEMPLATES = [
  "developer", "designer", "minimal", "creative", "professional", "neon",
  "elegant", "bold", "gradient", "terminal", "magazine", "soft",
  "aurora", "blueprint", "notebook", "swiss", "sunset", "bento",
];

const dailyViewSchema = new mongoose.Schema(
  { date: String, count: { type: Number, default: 0 } },
  { _id: false }
);

const portfolioSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    slug: { type: String, required: true, unique: true },
    template: { type: String, enum: TEMPLATES, default: "minimal" },
    isPublished: { type: Boolean, default: false },
    listed: { type: Boolean, default: true },
        blocked: { type: Boolean, default: false },
    acceptMessages: { type: Boolean, default: true },
        notifyOnMessage: { type: Boolean, default: true },

    accent: { type: String, default: "", match: /^(#[0-9a-fA-F]{6})?$/ },
    font: { type: String, enum: ["", "sans", "serif", "mono"], default: "" },
    hiddenSections: { type: [String], default: [] },
    sectionOrder: { type: [String], default: [] },

    fullName: { type: String, trim: true },
    title: { type: String, trim: true },
    bio: { type: String, trim: true },
    location: { type: String, trim: true },
    photo: { type: String, default: "" },
    resumeUrl: { type: String, default: "" },
    skills: [String],

    experience: [{ role: String, company: String, period: String, description: String }],
    education: [{ school: String, degree: String, year: String }],
    certifications: [{ name: String, issuer: String, year: String }],
    achievements: [{ title: String, detail: String, year: String }],
    services: [{ name: String, description: String }],
    testimonials: [{ quote: String, author: String, role: String }],
    languages: [{ name: String, level: String }],
    projects: [{ title: String, description: String, link: String, image: String, tech: [String] }],

    links: { github: String, linkedin: String, email: String, website: String },

    ratingSum: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },

    // Hidden from public responses; read only through the insights route
    views: { type: Number, default: 0, select: false },
    dailyViews: { type: [dailyViewSchema], default: [], select: false },
  },
  { timestamps: true }
);

export default mongoose.model("Portfolio", portfolioSchema);