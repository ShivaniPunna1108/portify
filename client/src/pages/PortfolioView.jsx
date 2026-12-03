import { useState } from "react";
import "./PublicPortfolio.css";

// Templates that open in dark mode (visitors can still switch)
const DARK_DEFAULT = ["developer", "neon"];

// Only allow normal web links, never javascript: or similar
const safeUrl = (u) => (u && /^https?:\/\//i.test(u) ? u : null);

const initials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

export default function PortfolioView({ p }) {
  const [override, setOverride] = useState(null);
  const [copied, setCopied] = useState(false);

  const template = p.template || "minimal";
  const name = p.fullName?.trim() || "Your Name";
  const isDev = template === "developer";
  const mode = override || (DARK_DEFAULT.includes(template) ? "dark" : "light");
  const toggle = () => setOverride(mode === "dark" ? "light" : "dark");

  const copyLink = async () => {
    const url = window.location.href;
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
  const downloadPdf = () => window.print();

  const links = p.links || {};
  const linkItems = [
    ["GitHub", safeUrl(links.github)],
    ["LinkedIn", safeUrl(links.linkedin)],
    ["Website", safeUrl(links.website)],
    ["Email", links.email ? `mailto:${links.email}` : null],
  ].filter(([, href]) => href);

  const hasSkills = p.skills?.length > 0;
  const hasProjects = p.projects?.length > 0;
  const hasContact = linkItems.length > 0;

  return (
    <div className={`pp pp-${template}`} data-mode={mode}>
      <header className="pp-nav">
        <a href="#top" className="pp-brand">
          <span className="pp-avatar">{initials(name)}</span>
          <span className="pp-brand-name">{name}</span>
        </a>
        <nav>
          {hasSkills && <a href="#skills">Skills</a>}
          {hasProjects && <a href="#projects">Projects</a>}
          {hasContact && <a href="#contact">Contact</a>}

          <div className="pp-actions">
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
          {isDev && (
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
            {links.email && (
              <a href={`mailto:${links.email}`} className="pp-btn ghost">
                Get in touch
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

        {hasSkills && (
          <section id="skills">
            <h3>Skills</h3>
            <ul className="pp-chips">
              {p.skills.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </section>
        )}

        {hasProjects && (
          <section id="projects">
            <h3>Projects</h3>
            <div className="pp-projects">
              {p.projects.map((pr, i) => (
                <article key={i}>
                  <span className="pp-num">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div className="pp-proj-body">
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
        )}

        {hasContact && (
          <section id="contact">
            <h3>Contact</h3>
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
          </section>
        )}
      </main>

      <footer className="pp-footer">Made with portify.</footer>
    </div>
  );
}