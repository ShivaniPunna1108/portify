import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import "./PublicPortfolio.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

// Templates that open in dark mode (visitors can still switch)
const DARK_DEFAULT = ["developer", "neon", "terminal", "aurora", "blueprint"];
// The sections between the header and Contact, in their default order
const DEFAULT_ORDER = [
  "skills", "projects", "experience", "education", "certifications",
  "achievements", "services", "testimonials", "languages",
];

// Only allow normal web links, never javascript: or similar
const safeUrl = (u) => (u && /^https?:\/\//i.test(u) ? u : null);
// Images are only shown if they come from our image storage
const safeImg = (u) => (u && /^https:\/\/res\.cloudinary\.com\//.test(u) ? u : null);

const initials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

// Pick black or white text so it stays readable on the accent color
const readableOn = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? "#111111" : "#ffffff";
};

const EMPTY_MSG = { name: "", email: "", message: "", website: "" };

// preview = the owner looking at their saved draft (works even if not published)
export default function PublicPortfolio({ preview = false }) {
  const { slug: routeSlug } = useParams();
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  const [p, setP] = useState(null);
  const slug = preview ? p?.slug || "" : routeSlug;

  const [error, setError] = useState("");
  const [override, setOverride] = useState(null);
  const [copied, setCopied] = useState(false);
  const [showRate, setShowRate] = useState(false);
  const [hover, setHover] = useState(0);
  const [myRating, setMyRating] = useState(0);
  const [rateBusy, setRateBusy] = useState(false);
  const [rateMsg, setRateMsg] = useState("");
  const [msg, setMsg] = useState(EMPTY_MSG);
  const [msgStatus, setMsgStatus] = useState("idle");
  const [msgError, setMsgError] = useState("");

  useEffect(() => {
    if (preview && !token) {
      navigate("/login");
      return;
    }

    const url = preview
      ? `${API}/api/portfolio/me`
      : `${API}/api/portfolio/public/${routeSlug}`;
    const headers = preview ? { Authorization: `Bearer ${token}` } : {};

    fetch(url, { headers })
      .then(async (res) => {
        if (preview && res.status === 401) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          navigate("/login");
          return null;
        }
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || "Not found");
        if (!data) {
          throw new Error("Nothing to preview yet. Fill in your details in the dashboard and save first.");
        }
        return data;
      })
      .then((data) => {
        if (!data) return;
        setP(data);
        document.title = `${preview ? "Preview: " : ""}${data.fullName || "Portfolio"} – Portify`;
      })
      .catch((err) => setError(err.message));
  }, [preview, routeSlug, token, navigate]);

  // Remember (in this browser) if the visitor already rated this portfolio
  useEffect(() => {
    if (preview || !slug) return;
    try {
      setMyRating(Number(localStorage.getItem(`portify-rated-${slug}`)) || 0);
    } catch {
      setMyRating(0);
    }
  }, [slug, preview]);

  // Show the rating popup after the print / save-as-PDF window closes
  useEffect(() => {
    const onAfterPrint = () => {
      if (!preview && !myRating) setShowRate(true);
    };
    window.addEventListener("afterprint", onAfterPrint);
    return () => window.removeEventListener("afterprint", onAfterPrint);
  }, [myRating, preview]);

  // Close the popup with the Escape key
  useEffect(() => {
    if (!showRate) return;
    const onKey = (e) => {
      if (e.key === "Escape") setShowRate(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showRate]);

  // Count one view per browser per day (never in preview)
  useEffect(() => {
    if (!p || preview) return;
    const key = `portify-viewed-${slug}`;
    const today = new Date().toISOString().slice(0, 10);
    try {
      if (localStorage.getItem(key) === today) return;
      localStorage.setItem(key, today);
    } catch {
      /* storage not available */
    }
    fetch(`${API}/api/views/${slug}`, { method: "POST" }).catch(() => {});
  }, [p, slug, preview]);

  if (error) return <div className="pp-center">{error}</div>;
  if (!p) return <div className="pp-center">Loading...</div>;

  const template = p.template || "minimal";
  const name = p.fullName?.trim() || "Your Name";
  const firstName = name.split(" ")[0];
  const showPrompt = template === "developer" || template === "terminal";
  const mode = override || (DARK_DEFAULT.includes(template) ? "dark" : "light");
  const toggle = () => setOverride(mode === "dark" ? "light" : "dark");

  // Customization chosen in the dashboard
  const hidden = Array.isArray(p.hiddenSections) ? p.hiddenSections : [];
  const accent = /^#[0-9a-f]{6}$/i.test(p.accent || "") ? p.accent : null;
  const rootStyle = accent
    ? { "--accent": accent, "--on": readableOn(accent) }
    : undefined;
  const fontClass = ["sans", "serif", "mono"].includes(p.font)
    ? ` pp-font-${p.font}`
    : "";

  // Saved order first, then any sections missing from it
  const seen = new Set();
  const order = [...(Array.isArray(p.sectionOrder) ? p.sectionOrder : []), ...DEFAULT_ORDER].filter(
    (id) => DEFAULT_ORDER.includes(id) && !seen.has(id) && seen.add(id)
  );

  const copyLink = async () => {
        track("copyLink");
    // Online: copy the share link, which shows a nice preview card on LinkedIn and WhatsApp
    const url = API.startsWith("http://localhost")
      ? window.location.href
      : `${API}/share/${slug}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      window.prompt("Copy this link:", url);
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  // Opens the print window: choose "Save as PDF" as the destination
  const downloadPdf = () => {
    track("pdf");
    window.print();
  };
  const rate = async (value) => {
    if (preview || myRating || rateBusy) return;
    setRateBusy(true);
    setRateMsg("");
    try {
      const res = await fetch(`${API}/api/portfolio/public/${slug}/rate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating: value }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save your rating");
      setP((old) => ({
        ...old,
        ratingSum: data.ratingSum,
        ratingCount: data.ratingCount,
      }));
      setMyRating(value);
      try {
        localStorage.setItem(`portify-rated-${slug}`, String(value));
      } catch {
        /* storage not available */
      }
      setTimeout(() => setShowRate(false), 2200);
    } catch (err) {
      setRateMsg(err.message);
    } finally {
      setRateBusy(false);
      setHover(0);
    }
  };

  const changeMsg = (e) => setMsg({ ...msg, [e.target.name]: e.target.value });

  const sendMessage = async (e) => {
    e.preventDefault();
    if (preview) return;
    setMsgStatus("sending");
    setMsgError("");
    try {
      const res = await fetch(`${API}/api/portfolio/public/${slug}/message`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(msg),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not send your message");
      setMsg(EMPTY_MSG);
      setMsgStatus("sent");
    } catch (err) {
      setMsgError(err.message);
      setMsgStatus("idle");
    }
  };

  const ratingCount = p.ratingCount || 0;
  const average = ratingCount ? (p.ratingSum || 0) / ratingCount : 0;

  const links = p.links || {};
  const linkItems = [
    ["GitHub", safeUrl(links.github)],
    ["LinkedIn", safeUrl(links.linkedin)],
    ["Website", safeUrl(links.website)],
    ["Email", links.email ? `mailto:${links.email}` : null],
  ].filter(([, href]) => href);

  const photo = safeImg(p.photo);
  const resume = safeUrl(p.resumeUrl);
  const acceptMessages = p.acceptMessages !== false;

  const show = (list, id) => list?.length > 0 && !hidden.includes(id);
  const hasSkills = show(p.skills, "skills");
  const hasProjects = show(p.projects, "projects");
  const hasExperience = show(p.experience, "experience");
  const hasContact = (linkItems.length > 0 || acceptMessages) && !hidden.includes("contact");
  const showEmailCta = !!links.email && !hidden.includes("contact");
  const hasResumeData =
    (p.experience?.length || 0) +
      (p.education?.length || 0) +
      (p.skills?.length || 0) +
      (p.projects?.length || 0) >
    0;

  // Each section, ready to be placed in the saved order
  const blocks = {
    skills: hasSkills && (
      <section key="skills" id="skills">
        <h3>Skills</h3>
        <ul className="pp-chips">
          {p.skills.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </section>
    ),

    projects: hasProjects && (
      <section key="projects" id="projects">
        <h3>Projects</h3>
        <div className="pp-projects">
          {p.projects.map((pr, i) => (
            <article key={i}>
              <span className="pp-num">{String(i + 1).padStart(2, "0")}</span>
              <div className="pp-proj-body">
                {safeImg(pr.image) && (
                  <img
                    className="pp-proj-img"
                    src={safeImg(pr.image)}
                    alt={`${pr.title} screenshot`}
                    loading="lazy"
                  />
                )}
                <h4>
                  {safeUrl(pr.link) ? (
                    <a
                      href={safeUrl(pr.link)}
                      target="_blank"
                      rel="noreferrer"
                      data-print={safeUrl(pr.link)}
                    >
                      {pr.title} ↗
                    </a>
                  ) : (
                    pr.title
                  )}
                </h4>
                {pr.description && <p>{pr.description}</p>}
                {pr.tech?.length > 0 && (
                  <ul className="pp-tech">
                    {pr.tech.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>
    ),

    experience: hasExperience && (
      <section key="experience" id="experience">
        <h3>Experience</h3>
        <ul className="pp-timeline">
          {p.experience.map((x, i) => (
            <li key={i}>
              <strong>{x.role}</strong>
              {x.company && <span> · {x.company}</span>}
              {x.period && <small>{x.period}</small>}
              {x.description && <p>{x.description}</p>}
            </li>
          ))}
        </ul>
      </section>
    ),

    education: show(p.education, "education") && (
      <section key="education" id="education">
        <h3>Education</h3>
        <ul className="pp-timeline">
          {p.education.map((x, i) => (
            <li key={i}>
              <strong>{x.school}</strong>
              {x.degree && <span> · {x.degree}</span>}
              {x.year && <small>{x.year}</small>}
            </li>
          ))}
        </ul>
      </section>
    ),

    certifications: show(p.certifications, "certifications") && (
      <section key="certifications" id="certifications">
        <h3>Certifications</h3>
        <ul className="pp-timeline">
          {p.certifications.map((x, i) => (
            <li key={i}>
              <strong>{x.name}</strong>
              {x.issuer && <span> · {x.issuer}</span>}
              {x.year && <small>{x.year}</small>}
            </li>
          ))}
        </ul>
      </section>
    ),

    achievements: show(p.achievements, "achievements") && (
      <section key="achievements" id="achievements">
        <h3>Achievements</h3>
        <ul className="pp-timeline">
          {p.achievements.map((x, i) => (
            <li key={i}>
              <strong>{x.title}</strong>
              {x.year && <small>{x.year}</small>}
              {x.detail && <p>{x.detail}</p>}
            </li>
          ))}
        </ul>
      </section>
    ),

    services: show(p.services, "services") && (
      <section key="services" id="services">
        <h3>Services</h3>
        <div className="pp-cards">
          {p.services.map((x, i) => (
            <div className="pp-card" key={i}>
              <h4>{x.name}</h4>
              {x.description && <p>{x.description}</p>}
            </div>
          ))}
        </div>
      </section>
    ),

    testimonials: show(p.testimonials, "testimonials") && (
      <section key="testimonials" id="testimonials">
        <h3>Testimonials</h3>
        <div className="pp-quotes">
          {p.testimonials.map((x, i) => (
            <blockquote className="pp-quote" key={i}>
              <p>“{x.quote}”</p>
              <div className="pp-quote-by">
                {x.author}
                {x.role ? `, ${x.role}` : ""}
              </div>
            </blockquote>
          ))}
        </div>
      </section>
    ),

    languages: show(p.languages, "languages") && (
      <section key="languages" id="languages">
        <h3>Languages</h3>
        <ul className="pp-chips">
          {p.languages.map((x, i) => (
            <li key={i}>
              {x.name}
              {x.level ? ` · ${x.level}` : ""}
            </li>
          ))}
        </ul>
      </section>
    ),
  };

    // ---- Click tracking (counts only, and never in preview) ----
  const track = (key) => {
    if (preview || !slug || !key) return;
    fetch(`${API}/api/views/${slug}/click`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key }),
      keepalive: true,
    }).catch(() => {});
  };

  // One listener for the whole page: work out which link was clicked from its address
  const trackClick = (e) => {
    const a = e.target.closest ? e.target.closest("a") : null;
    if (!a) return;
    const href = a.getAttribute("href") || "";
    if (href.startsWith("mailto:")) return track("email");
    if (resume && href === resume) return track("resume");
    if (a.origin === window.location.origin && a.pathname.endsWith("/resume")) {
      return track("resumePage");
    }
    for (const [key, url] of [
      ["github", links.github],
      ["linkedin", links.linkedin],
      ["website", links.website],
    ]) {
      if (url && href === url) return track(key);
    }
    const i = (p.projects || []).findIndex((pr) => pr.link && href === pr.link);
    if (i >= 0 && i < 20) track(`project-${i}`);
  };

  return (
    <div
      className={`pp pp-${template}${fontClass}`}
      data-mode={mode}
      style={rootStyle}
      onClick={trackClick}
    >
      {preview && (
        <div className="pp-preview-bar">
          <span>👀 Preview: only you can see this saved draft</span>
          <div>
            <Link to="/dashboard">← Back to dashboard</Link>
            {p.isPublished && (
              <a href={`/p/${p.slug}`} target="_blank" rel="noreferrer">
                Open public page ↗
              </a>
            )}
          </div>
        </div>
      )}

      <header className="pp-nav">
        <a href="#top" className="pp-brand">
          <span className="pp-avatar">{initials(name)}</span>
          <span className="pp-brand-name">{name}</span>
        </a>
        <nav>
          {hasSkills && <a href="#skills">Skills</a>}
          {hasProjects && <a href="#projects">Projects</a>}
          {hasExperience && <a href="#experience">Experience</a>}
          {hasContact && <a href="#contact">Contact</a>}

          <div className="pp-actions">
            {!preview && (
              <button
                type="button"
                className="pp-act"
                onClick={copyLink}
                aria-label="Copy link to this portfolio"
                title="Copy link"
              >
                <span aria-hidden="true">🔗</span>
                <span className="lbl">{copied ? "Copied ✓" : "Copy link"}</span>
              </button>
            )}
            <button
              type="button"
              className="pp-act"
              onClick={downloadPdf}
              aria-label="Download this portfolio as a PDF"
              title="Download PDF"
            >
              <span aria-hidden="true">⬇</span>
              <span className="lbl">Download PDF</span>
            </button>
          </div>

          <button
            type="button"
            className="pp-toggle"
            onClick={toggle}
            aria-label="Switch between light and dark mode"
          >
            {mode === "dark" ? "☀" : "☾"}
          </button>
        </nav>
      </header>

      <main id="top">
        <section className="pp-hero">
          {photo && <img className="pp-photo" src={photo} alt={name} />}
          {showPrompt && (
            <p className="pp-prompt">
              $ whoami<span className="pp-caret" />
            </p>
          )}
          {p.location && <p className="pp-eyebrow">{p.location}</p>}
          <h1>{name}</h1>
          {p.title && <h2>{p.title}</h2>}
          {p.bio && <p className="pp-bio">{p.bio}</p>}

          <div className="pp-cta">
            {hasProjects && (
              <a href="#projects" className="pp-btn">View my work</a>
            )}
            {showEmailCta && (
              <a href={`mailto:${links.email}`} className="pp-btn ghost">
                Get in touch
              </a>
            )}
            {hasResumeData && (
              <Link
                to={preview ? "/preview/resume" : `/p/${slug}/resume`}
                className="pp-btn ghost"
              >
                Resume page
              </Link>
            )}
            {resume && (
              <a href={resume} target="_blank" rel="noreferrer" className="pp-btn ghost">
                Resume ↗
              </a>
            )}
            <a
              href="#top"
              role="button"
              className="pp-btn ghost"
              onClick={(e) => {
                e.preventDefault();
                downloadPdf();
              }}
            >
              ⬇ Download PDF
            </a>
          </div>
        </section>

        {order.map((id) => blocks[id])}

        {hasContact && (
          <section id="contact">
            <h3>Contact</h3>

            {linkItems.length > 0 && (
              <div className="pp-links">
                {linkItems.map(([label, href]) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    data-print={href.replace(/^mailto:/, "")}
                  >
                    {label}
                  </a>
                ))}
              </div>
            )}

            {acceptMessages &&
              (msgStatus === "sent" ? (
                <div className="pp-msg-done">
                  <strong>Message sent ✓</strong>
                  <p>Thanks for reaching out. {firstName} will get back to you.</p>
                  <button
                    type="button"
                    className="pp-msg-again"
                    onClick={() => setMsgStatus("idle")}
                  >
                    Send another message
                  </button>
                </div>
              ) : (
                <form className="pp-msg" onSubmit={sendMessage}>
                  <p className="pp-msg-title">Send {firstName} a message</p>
                  <input
                    name="name"
                    placeholder="Your name"
                    value={msg.name}
                    onChange={changeMsg}
                    required
                    maxLength={100}
                    disabled={preview}
                  />
                  <input
                    name="email"
                    type="email"
                    placeholder="Your email"
                    value={msg.email}
                    onChange={changeMsg}
                    required
                    maxLength={200}
                    disabled={preview}
                  />
                  <textarea
                    name="message"
                    rows="4"
                    placeholder="Your message"
                    value={msg.message}
                    onChange={changeMsg}
                    required
                    maxLength={2000}
                    disabled={preview}
                  />
                  {/* Hidden field: real people never see or fill this */}
                  <input
                    className="pp-hp"
                    name="website"
                    value={msg.website}
                    onChange={changeMsg}
                    tabIndex={-1}
                    autoComplete="off"
                    aria-hidden="true"
                  />
                  {msgError && <p className="pp-msg-err" role="alert">{msgError}</p>}
                  <button
                    type="submit"
                    className="pp-btn"
                    disabled={preview || msgStatus === "sending"}
                  >
                    {msgStatus === "sending" ? "Sending..." : "Send message"}
                  </button>
                  <p className="pp-msg-note">
                    {preview
                      ? "Messages are turned off in preview."
                      : `Your email is only shared with ${firstName}.`}
                  </p>
                </form>
              ))}
          </section>
        )}
      </main>

      <footer className="pp-footer">Made with portify.</footer>

      {showRate && (
        <div className="pp-modal" onClick={() => setShowRate(false)}>
          <div
            className="pp-modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pp-rate-title"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="pp-modal-x"
              onClick={() => setShowRate(false)}
              aria-label="Close"
            >
              ×
            </button>

            <p id="pp-rate-title" className="pp-modal-title">
              {myRating ? "Thanks for rating!" : "Enjoyed this portfolio?"}
            </p>
            <p className="pp-modal-sub">
              {myRating
                ? `You gave it ${myRating} out of 5.`
                : "Take a second to rate it."}
            </p>

            <div
              className="pp-stars"
              role="group"
              aria-label="Rate this portfolio from 1 to 5 stars"
              onMouseLeave={() => setHover(0)}
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  className={n <= (hover || myRating) ? "on" : ""}
                  disabled={!!myRating || rateBusy}
                  onMouseEnter={() => setHover(n)}
                  onFocus={() => setHover(n)}
                  onBlur={() => setHover(0)}
                  onClick={() => rate(n)}
                  aria-label={`${n} star${n > 1 ? "s" : ""}`}
                >
                  ★
                </button>
              ))}
            </div>

            {ratingCount > 0 && (
              <p className="pp-rate-note">
                Average {average.toFixed(1)} ★ from {ratingCount} rating
                {ratingCount === 1 ? "" : "s"}
              </p>
            )}
            {rateMsg && <p className="pp-rate-err" role="alert">{rateMsg}</p>}

            {!myRating && (
              <button
                type="button"
                className="pp-modal-later"
                onClick={() => setShowRate(false)}
              >
                Maybe later
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}