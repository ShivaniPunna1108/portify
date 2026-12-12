import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { uploadImage, uploadsReady } from "../uploadImage";
import InsightsCard from "./InsightsCard";
import QrCode from "./QrCode";
import VerifyBanner from "./VerifyBanner";
import AiHelper from "./AiHelper";
import "./Dashboard.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

const TEMPLATES = [
  "developer", "designer", "minimal", "creative", "professional", "neon",
  "elegant", "bold", "gradient", "terminal", "magazine", "soft",
  "aurora", "blueprint", "notebook", "swiss", "sunset", "bento",
];
const SWATCHES = ["#6c4de6", "#e8436b", "#0891b2", "#16a34a", "#f59e0b", "#2563eb", "#db2777", "#111827"];
const SECTIONS = [
  ["skills", "Skills"],
  ["projects", "Projects"],
  ["experience", "Experience"],
  ["education", "Education"],
  ["certifications", "Certifications"],
  ["achievements", "Achievements"],
  ["services", "Services"],
  ["testimonials", "Testimonials"],
  ["languages", "Languages"],
  ["contact", "Contact links"],
];
const SECTION_LABELS = Object.fromEntries(SECTIONS);
const DEFAULT_ORDER = SECTIONS.map(([id]) => id).filter((id) => id !== "contact");
const FONTS = [
  ["", "Template default"],
  ["sans", "Sans-serif"],
  ["serif", "Serif"],
  ["mono", "Monospace"],
];

const EMPTY = {
  experience: { role: "", company: "", period: "", description: "" },
  education: { school: "", degree: "", year: "" },
  certifications: { name: "", issuer: "", year: "" },
  achievements: { title: "", detail: "", year: "" },
  services: { name: "", description: "" },
  testimonials: { quote: "", author: "", role: "" },
  languages: { name: "", level: "" },
  projects: { title: "", description: "", link: "", tech: "", image: "" },
};

const list = (s) => s.split(",").map((x) => x.trim()).filter(Boolean);
const initialsOf = (name = "") =>
  name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "?";

// Saved order first, then any sections that are missing from it
const normalizeOrder = (saved) => {
  const seen = new Set();
  return [...(Array.isArray(saved) ? saved : []), ...DEFAULT_ORDER].filter(
    (id) => DEFAULT_ORDER.includes(id) && !seen.has(id) && seen.add(id)
  );
};

const pick = (arr, fields) =>
  (arr || []).map((x) => Object.fromEntries(fields.map((f) => [f, x[f] || ""])));

export default function Dashboard() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user") || "null");

  const [form, setForm] = useState({
    fullName: user?.name || "",
    title: "",
    bio: "",
    location: "",
    photo: "",
    resumeUrl: "",
    skills: "",
    template: "minimal",
    accent: "",
    font: "",
    hiddenSections: [],
    sectionOrder: DEFAULT_ORDER,
    isPublished: false,
    listed: true,
    acceptMessages: true,
    github: "",
    linkedin: "",
    email: user?.email || "",
    website: "",
    experience: [],
    education: [],
    certifications: [],
    achievements: [],
    services: [],
    testimonials: [],
    languages: [],
    projects: [],
  });
  const [slug, setSlug] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [unread, setUnread] = useState(0);
  const [dragFrom, setDragFrom] = useState(null);
  const [dragOver, setDragOver] = useState(null);

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/");
  };

  useEffect(() => {
    if (!token) return;
    fetch(`${API}/api/portfolio/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (res) => {
        if (res.status === 401) {
          logout();
          return null;
        }
        return res.json();
      })
      .then((p) => {
        if (!p) return;
        setSlug(p.slug);
        setForm((f) => ({
          fullName: p.fullName || f.fullName,
          title: p.title || "",
          bio: p.bio || "",
          location: p.location || "",
          photo: p.photo || "",
          resumeUrl: p.resumeUrl || "",
          skills: (p.skills || []).join(", "),
          template: p.template || "minimal",
          accent: p.accent || "",
          font: p.font || "",
          hiddenSections: p.hiddenSections || [],
          sectionOrder: normalizeOrder(p.sectionOrder),
          isPublished: !!p.isPublished,
          listed: p.listed !== false,
          acceptMessages: p.acceptMessages !== false,
          github: p.links?.github || "",
          linkedin: p.links?.linkedin || "",
          email: p.links?.email || f.email,
          website: p.links?.website || "",
          experience: pick(p.experience, ["role", "company", "period", "description"]),
          education: pick(p.education, ["school", "degree", "year"]),
          certifications: pick(p.certifications, ["name", "issuer", "year"]),
          achievements: pick(p.achievements, ["title", "detail", "year"]),
          services: pick(p.services, ["name", "description"]),
          testimonials: pick(p.testimonials, ["quote", "author", "role"]),
          languages: pick(p.languages, ["name", "level"]),
          projects: (p.projects || []).map((pr) => ({
            title: pr.title || "",
            description: pr.description || "",
            link: pr.link || "",
            image: pr.image || "",
            tech: (pr.tech || []).join(", "),
          })),
        }));
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Unread message count for the Inbox badge
  useEffect(() => {
    if (!token) return;
    fetch(`${API}/api/portfolio/me/messages/count`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => d && setUnread(d.unread || 0))
      .catch(() => {});
  }, [token]);

  if (!token) return <Navigate to="/login" replace />;

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((f) => ({ ...f, [name]: type === "checkbox" ? checked : value }));
  };

  const toggleSection = (id) =>
    setForm((f) => ({
      ...f,
      hiddenSections: f.hiddenSections.includes(id)
        ? f.hiddenSections.filter((x) => x !== id)
        : [...f.hiddenSections, id],
    }));

  // Move a section in the order list (drag and drop, or the arrow buttons)
  const moveSection = (from, to) =>
    setForm((f) => {
      if (from === null || to === null || from === to) return f;
      if (to < 0 || to >= f.sectionOrder.length) return f;
      const next = [...f.sectionOrder];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return { ...f, sectionOrder: next };
    });

  // Helpers for the lists (experience, education, projects, and so on)
  const setItem = (listName, i, field, value) =>
    setForm((f) => ({
      ...f,
      [listName]: f[listName].map((item, idx) =>
        idx === i ? { ...item, [field]: value } : item
      ),
    }));
  const addItem = (listName) =>
    setForm((f) => ({ ...f, [listName]: [...f[listName], { ...EMPTY[listName] }] }));
  const removeItem = (listName, i) =>
    setForm((f) => ({ ...f, [listName]: f[listName].filter((_, idx) => idx !== i) }));

  const pickImage = async (e, kind, key, apply) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(key);
    setUploadError("");
    try {
      apply(await uploadImage(file, kind));
    } catch (err) {
      setUploadError(err.message);
    } finally {
      setUploading("");
    }
  };

  const save = async (e) => {
    e.preventDefault();
    setStatus("Saving...");
    const body = {
      fullName: form.fullName,
      slug,
      title: form.title,
      bio: form.bio,
      location: form.location,
      photo: form.photo,
      resumeUrl: form.resumeUrl,
      template: form.template,
      accent: form.accent,
      font: form.font,
      hiddenSections: form.hiddenSections,
      sectionOrder: form.sectionOrder,
      isPublished: form.isPublished,
      listed: form.listed,
      acceptMessages: form.acceptMessages,
      skills: list(form.skills),
      links: {
        github: form.github,
        linkedin: form.linkedin,
        email: form.email,
        website: form.website,
      },
      experience: form.experience,
      education: form.education,
      certifications: form.certifications,
      achievements: form.achievements,
      services: form.services,
      testimonials: form.testimonials,
      languages: form.languages,
      projects: form.projects
        .filter((p) => p.title.trim())
        .map((p) => ({
          title: p.title,
          description: p.description,
          link: p.link,
          image: p.image,
          tech: list(p.tech),
        })),
    };

    try {
      const res = await fetch(`${API}/api/portfolio/me`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save");
      setSlug(data.slug);
      setStatus("Saved ✓");
    } catch (err) {
      setStatus(err.message);
    }
  };

  if (loading) return <div className="dash-loading">Loading...</div>;

  return (
    <div className="dash">
      <header className="dash-top">
        <Link to="/" className="dash-logo-link">
          <strong>portify.</strong>
        </Link>
        <div>
          <Link to="/inbox" className="inbox-link">
            Inbox
            {unread > 0 && <b className="inbox-count">{unread}</b>}
          </Link>
          <Link to="/settings" className="inbox-link">Settings</Link>
          <span>{user?.name}</span>
          <button type="button" onClick={logout}>Log out</button>
        </div>
      </header>

      <form className="dash-form" onSubmit={save}>
        <h1>Build your portfolio</h1>
        <VerifyBanner token={token} />
        <InsightsCard token={token} />

        <section>
          <h2>1. About you</h2>

          <div className="photo-row">
            {form.photo ? (
              <img className="photo-prev" src={form.photo} alt="Your profile" />
            ) : (
              <span className="photo-prev empty">{initialsOf(form.fullName)}</span>
            )}
            <div className="photo-actions">
              {uploadsReady ? (
                <>
                  <label className="ghost upload-btn">
                    {uploading === "photo"
                      ? "Uploading..."
                      : form.photo
                      ? "Change photo"
                      : "Upload photo"}
                    <input
                      type="file"
                      accept="image/*"
                      hidden
                      disabled={!!uploading}
                      onChange={(e) =>
                        pickImage(e, "photo", "photo", (url) =>
                          setForm((f) => ({ ...f, photo: url }))
                        )
                      }
                    />
                  </label>
                  {form.photo && (
                    <button
                      type="button"
                      className="ghost"
                      onClick={() => setForm((f) => ({ ...f, photo: "" }))}
                    >
                      Remove
                    </button>
                  )}
                </>
              ) : (
                <small className="hint">
                  Photo uploads need the free Cloudinary setup (Step 0 in the guide).
                </small>
              )}
            </div>
          </div>

          <input name="fullName" placeholder="Full name" value={form.fullName} onChange={handleChange} />
          <input name="title" placeholder="Title (e.g. Full Stack Developer)" value={form.title} onChange={handleChange} />
          <input name="location" placeholder="Location" value={form.location} onChange={handleChange} />
          <textarea name="bio" rows="4" placeholder="Short bio" value={form.bio} onChange={handleChange} />
          <AiHelper
            token={token}
            kind="bio"
            text={form.bio}
            context={{ name: form.fullName, title: form.title, location: form.location, skills: form.skills }}
            onUse={(t) => setForm((f) => ({ ...f, bio: t }))}
          />
          <input name="skills" placeholder="Skills, separated by commas" value={form.skills} onChange={handleChange} />
          <input name="resumeUrl" placeholder="Resume link (Google Drive, Dropbox... must start with https://)" value={form.resumeUrl} onChange={handleChange} />
        </section>

        <section>
          <h2>2. Choose a template</h2>
          <div className="tpl-row">
            {TEMPLATES.map((t) => (
              <label key={t} className={form.template === t ? "tpl active" : "tpl"}>
                <input type="radio" name="template" value={t} checked={form.template === t} onChange={handleChange} />
                {t}
              </label>
            ))}
          </div>
        </section>

        <section>
          <h2>3. Customize</h2>

          <span className="sub-label">Accent color</span>
          <div className="swatches">
            <button
              type="button"
              className="ghost"
              onClick={() => setForm((f) => ({ ...f, accent: "" }))}
            >
              {form.accent ? "Use template default" : "Template default ✓"}
            </button>
            {SWATCHES.map((c) => (
              <button
                key={c}
                type="button"
                className={`swatch ${form.accent.toLowerCase() === c ? "on" : ""}`}
                style={{ background: c }}
                onClick={() => setForm((f) => ({ ...f, accent: c }))}
                aria-label={`Use color ${c}`}
              />
            ))}
            <div className="custom-color">
              <input
                type="color"
                value={form.accent || "#6c4de6"}
                onChange={(e) => setForm((f) => ({ ...f, accent: e.target.value }))}
                aria-label="Pick a custom color"
              />
              <span>Custom</span>
            </div>
          </div>

          <label>
            Font
            <select name="font" value={form.font} onChange={handleChange}>
              {FONTS.map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>

          <span className="sub-label">Sections to show</span>
          <div className="sec-checks">
            {SECTIONS.map(([id, label]) => (
              <label className="check" key={id}>
                <input
                  type="checkbox"
                  checked={!form.hiddenSections.includes(id)}
                  onChange={() => toggleSection(id)}
                />
                {label}
              </label>
            ))}
          </div>

          <span className="sub-label">Section order</span>
          <p className="hint">Drag a row, or use the arrows. Contact always stays at the bottom.</p>
          <ul className="order-list">
            {form.sectionOrder.map((id, i) => (
              <li
                key={id}
                className={`order-item ${form.hiddenSections.includes(id) ? "is-hidden" : ""} ${dragOver === i ? "drag-over" : ""}`}
                draggable
                onDragStart={() => setDragFrom(i)}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(i);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  moveSection(dragFrom, i);
                  setDragFrom(null);
                  setDragOver(null);
                }}
                onDragEnd={() => {
                  setDragFrom(null);
                  setDragOver(null);
                }}
              >
                <span className="order-handle" aria-hidden="true">⠿</span>
                <span className="order-label">{SECTION_LABELS[id]}</span>
                {form.hiddenSections.includes(id) && <span className="order-tag">hidden</span>}
                <span className="order-btns">
                  <button
                    type="button"
                    className="ghost"
                    onClick={() => moveSection(i, i - 1)}
                    disabled={i === 0}
                    aria-label={`Move ${SECTION_LABELS[id]} up`}
                  >
                    ▲
                  </button>
                  <button
                    type="button"
                    className="ghost"
                    onClick={() => moveSection(i, i + 1)}
                    disabled={i === form.sectionOrder.length - 1}
                    aria-label={`Move ${SECTION_LABELS[id]} down`}
                  >
                    ▼
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2>4. Background</h2>

          <span className="sub-label">Experience</span>
          {form.experience.map((x, i) => (
            <div className="proj" key={i}>
              <input placeholder="Role (e.g. Frontend Intern)" value={x.role} onChange={(e) => setItem("experience", i, "role", e.target.value)} />
              <input placeholder="Company" value={x.company} onChange={(e) => setItem("experience", i, "company", e.target.value)} />
              <input placeholder="Period (e.g. Jun 2025 to Dec 2025)" value={x.period} onChange={(e) => setItem("experience", i, "period", e.target.value)} />
              <textarea rows="3" placeholder="What you did" value={x.description} onChange={(e) => setItem("experience", i, "description", e.target.value)} />
              <AiHelper
                token={token}
                kind="experience"
                text={x.description}
                context={{ role: x.role, company: x.company, period: x.period }}
                onUse={(t) => setItem("experience", i, "description", t)}
              />
              <button type="button" className="ghost" onClick={() => removeItem("experience", i)}>Remove</button>
            </div>
          ))}
          <button type="button" className="ghost" onClick={() => addItem("experience")}>+ Add experience</button>

          <span className="sub-label">Education</span>
          {form.education.map((x, i) => (
            <div className="proj" key={i}>
              <input placeholder="School or university" value={x.school} onChange={(e) => setItem("education", i, "school", e.target.value)} />
              <input placeholder="Degree or course" value={x.degree} onChange={(e) => setItem("education", i, "degree", e.target.value)} />
              <input placeholder="Year (e.g. 2022 to 2026)" value={x.year} onChange={(e) => setItem("education", i, "year", e.target.value)} />
              <button type="button" className="ghost" onClick={() => removeItem("education", i)}>Remove</button>
            </div>
          ))}
          <button type="button" className="ghost" onClick={() => addItem("education")}>+ Add education</button>

          <span className="sub-label">Certifications</span>
          {form.certifications.map((x, i) => (
            <div className="proj" key={i}>
              <input placeholder="Certificate name" value={x.name} onChange={(e) => setItem("certifications", i, "name", e.target.value)} />
              <input placeholder="Issued by" value={x.issuer} onChange={(e) => setItem("certifications", i, "issuer", e.target.value)} />
              <input placeholder="Year" value={x.year} onChange={(e) => setItem("certifications", i, "year", e.target.value)} />
              <button type="button" className="ghost" onClick={() => removeItem("certifications", i)}>Remove</button>
            </div>
          ))}
          <button type="button" className="ghost" onClick={() => addItem("certifications")}>+ Add certification</button>
        </section>

        <section>
          <h2>5. More about you</h2>

          <span className="sub-label">Achievements</span>
          {form.achievements.map((x, i) => (
            <div className="proj" key={i}>
              <input placeholder="Title (e.g. Winner, college hackathon)" value={x.title} onChange={(e) => setItem("achievements", i, "title", e.target.value)} />
              <input placeholder="Details (optional)" value={x.detail} onChange={(e) => setItem("achievements", i, "detail", e.target.value)} />
              <input placeholder="Year" value={x.year} onChange={(e) => setItem("achievements", i, "year", e.target.value)} />
              <button type="button" className="ghost" onClick={() => removeItem("achievements", i)}>Remove</button>
            </div>
          ))}
          <button type="button" className="ghost" onClick={() => addItem("achievements")}>+ Add achievement</button>

          <span className="sub-label">Services</span>
          {form.services.map((x, i) => (
            <div className="proj" key={i}>
              <input placeholder="Service name (e.g. Website development)" value={x.name} onChange={(e) => setItem("services", i, "name", e.target.value)} />
              <textarea rows="3" placeholder="What is included" value={x.description} onChange={(e) => setItem("services", i, "description", e.target.value)} />
              <button type="button" className="ghost" onClick={() => removeItem("services", i)}>Remove</button>
            </div>
          ))}
          <button type="button" className="ghost" onClick={() => addItem("services")}>+ Add service</button>

          <span className="sub-label">Testimonials</span>
          <p className="hint">Only add real feedback from people who agreed to be quoted.</p>
          {form.testimonials.map((x, i) => (
            <div className="proj" key={i}>
              <textarea rows="3" placeholder="What they said" value={x.quote} onChange={(e) => setItem("testimonials", i, "quote", e.target.value)} />
              <input placeholder="Their name" value={x.author} onChange={(e) => setItem("testimonials", i, "author", e.target.value)} />
              <input placeholder="Their role or company" value={x.role} onChange={(e) => setItem("testimonials", i, "role", e.target.value)} />
              <button type="button" className="ghost" onClick={() => removeItem("testimonials", i)}>Remove</button>
            </div>
          ))}
          <button type="button" className="ghost" onClick={() => addItem("testimonials")}>+ Add testimonial</button>

          <span className="sub-label">Languages</span>
          {form.languages.map((x, i) => (
            <div className="proj" key={i}>
              <input placeholder="Language (e.g. English)" value={x.name} onChange={(e) => setItem("languages", i, "name", e.target.value)} />
              <input placeholder="Level (e.g. Fluent)" value={x.level} onChange={(e) => setItem("languages", i, "level", e.target.value)} />
              <button type="button" className="ghost" onClick={() => removeItem("languages", i)}>Remove</button>
            </div>
          ))}
          <button type="button" className="ghost" onClick={() => addItem("languages")}>+ Add language</button>
        </section>

        <section>
          <h2>6. Projects</h2>
          {form.projects.map((p, i) => (
            <div className="proj" key={i}>
              {p.image && <img className="proj-prev" src={p.image} alt="" />}
              {uploadsReady && (
                <div className="photo-actions">
                  <label className="ghost upload-btn">
                    {uploading === `project-${i}`
                      ? "Uploading..."
                      : p.image
                      ? "Change screenshot"
                      : "Add screenshot"}
                    <input
                      type="file"
                      accept="image/*"
                      hidden
                      disabled={!!uploading}
                      onChange={(e) =>
                        pickImage(e, "project", `project-${i}`, (url) =>
                          setItem("projects", i, "image", url)
                        )
                      }
                    />
                  </label>
                  {p.image && (
                    <button type="button" className="ghost" onClick={() => setItem("projects", i, "image", "")}>
                      Remove screenshot
                    </button>
                  )}
                </div>
              )}
              <input placeholder="Project title" value={p.title} onChange={(e) => setItem("projects", i, "title", e.target.value)} />
              <input placeholder="Short description" value={p.description} onChange={(e) => setItem("projects", i, "description", e.target.value)} />
              <AiHelper
                token={token}
                kind="project"
                text={p.description}
                context={{ projectTitle: p.title, tech: p.tech }}
                onUse={(t) => setItem("projects", i, "description", t)}
              />
              <input placeholder="Link (https://...)" value={p.link} onChange={(e) => setItem("projects", i, "link", e.target.value)} />
              <input placeholder="Tech, separated by commas" value={p.tech} onChange={(e) => setItem("projects", i, "tech", e.target.value)} />
              <button type="button" className="ghost" onClick={() => removeItem("projects", i)}>Remove project</button>
            </div>
          ))}
          <button type="button" className="ghost" onClick={() => addItem("projects")}>+ Add project</button>
        </section>

        <section>
          <h2>7. Links</h2>
          <input name="github" placeholder="GitHub URL" value={form.github} onChange={handleChange} />
          <input name="linkedin" placeholder="LinkedIn URL" value={form.linkedin} onChange={handleChange} />
          <input name="website" placeholder="Website URL" value={form.website} onChange={handleChange} />
          <input name="email" placeholder="Contact email" value={form.email} onChange={handleChange} />
        </section>

        <section>
          <h2>8. Publish</h2>
          <label className="check">
            <input type="checkbox" name="isPublished" checked={form.isPublished} onChange={handleChange} />
            Make my portfolio public
          </label>
          <label className="check">
            <input type="checkbox" name="listed" checked={form.listed} onChange={handleChange} />
            Show my portfolio on the Explore page
          </label>
          <label className="check">
            <input type="checkbox" name="acceptMessages" checked={form.acceptMessages} onChange={handleChange} />
            Let visitors send me messages (they appear in your Inbox)
          </label>

          <label>
            Your address
            <div className="slug-row">
              <span>{window.location.origin}/p/</span>
              <input value={slug} placeholder="your-name" onChange={(e) => setSlug(e.target.value)} />
            </div>
          </label>

          <div className="preview-links">
            <a className="view-btn" href="/preview" target="_blank" rel="noreferrer">
              Preview saved draft ↗
            </a>
            <a className="view-btn" href="/preview/resume" target="_blank" rel="noreferrer">
              Preview resume ↗
            </a>
          </div>
          <p className="hint">Previews show what you last saved, so click Save portfolio first.</p>

          {slug && form.isPublished && (
            <>
              <a className="view-btn" href={`/p/${slug}`} target="_blank" rel="noreferrer">
                View my portfolio ↗
              </a>
              <QrCode url={`${window.location.origin}/p/${slug}`} />
            </>
          )}
        </section>

        {uploadError && <p className="upload-error">{uploadError}</p>}

        <div className="save-row">
          <button type="submit">Save portfolio</button>
          <span>{status}</span>
        </div>
      </form>
    </div>
  );
}