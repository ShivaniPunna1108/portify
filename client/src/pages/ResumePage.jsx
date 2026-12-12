import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import "./ResumePage.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

const safeUrl = (u) => (u && /^https?:\/\//i.test(u) ? u : null);
const shortUrl = (u) => u.replace(/^https?:\/\//i, "").replace(/\/$/, "");

export default function ResumePage({ preview = false }) {
  const { slug } = useParams();
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const [p, setP] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (preview && !token) {
      navigate("/login");
      return;
    }

    const url = preview
      ? `${API}/api/portfolio/me`
      : `${API}/api/portfolio/public/${slug}`;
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
          throw new Error("Nothing to show yet. Fill in your details in the dashboard and save first.");
        }
        return data;
      })
      .then((data) => {
        if (!data) return;
        setP(data);
        document.title = `${data.fullName || "Resume"} – Resume`;
      })
      .catch((err) => setError(err.message));
  }, [preview, slug, token, navigate]);

  if (error) return <div className="rs-center">{error}</div>;
  if (!p) return <div className="rs-center">Loading...</div>;

  const hidden = Array.isArray(p.hiddenSections) ? p.hiddenSections : [];
  const links = p.links || {};
  const showContact = !hidden.includes("contact");
  const accent = /^#[0-9a-f]{6}$/i.test(p.accent || "") ? p.accent : "#1b1b2b";

  const contact = [];
  if (showContact && links.email) {
    contact.push({ key: "email", text: links.email, href: `mailto:${links.email}` });
  }
  if (p.location) contact.push({ key: "location", text: p.location });
  if (showContact) {
    for (const [key, value] of [
      ["linkedin", links.linkedin],
      ["github", links.github],
      ["website", links.website],
    ]) {
      const href = safeUrl(value);
      if (href) contact.push({ key, text: shortUrl(href), href });
    }
  }

  const skills = hidden.includes("skills") ? [] : p.skills || [];
  const experience = hidden.includes("experience") ? [] : p.experience || [];
  const projects = hidden.includes("projects") ? [] : p.projects || [];
  const education = hidden.includes("education") ? [] : p.education || [];
  const certs = hidden.includes("certifications") ? [] : p.certifications || [];
    const achievements = hidden.includes("achievements") ? [] : p.achievements || [];
  const languages = hidden.includes("languages") ? [] : p.languages || [];

  return (
    <div className="rs" style={{ "--rs-accent": accent }}>
      <div className="rs-bar">
        <Link to={preview ? "/dashboard" : `/p/${p.slug}`}>
          ← {preview ? "Back to dashboard" : "Back to portfolio"}
        </Link>
        {preview && <span className="rs-note">Preview of your saved details</span>}
        <button type="button" onClick={() => window.print()}>⬇ Download PDF</button>
      </div>

      <article className="rs-paper">
        <header>
          <h1 className="rs-name">{p.fullName || "Your Name"}</h1>
          {p.title && <p className="rs-title">{p.title}</p>}
          {contact.length > 0 && (
            <div className="rs-contact">
              {contact.map((c) =>
                c.href ? (
                  <a key={c.key} href={c.href} target="_blank" rel="noreferrer">
                    {c.text}
                  </a>
                ) : (
                  <span key={c.key}>{c.text}</span>
                )
              )}
            </div>
          )}
        </header>

        {p.bio && (
          <section className="rs-sec">
            <h2>Summary</h2>
            <p>{p.bio}</p>
          </section>
        )}

        {experience.length > 0 && (
          <section className="rs-sec">
            <h2>Experience</h2>
            {experience.map((x, i) => (
              <div className="rs-item" key={i}>
                <div className="rs-row">
                  <span>
                    {x.role}
                    {x.company ? `, ${x.company}` : ""}
                  </span>
                  <span>{x.period}</span>
                </div>
                {x.description && <p>{x.description}</p>}
              </div>
            ))}
          </section>
        )}

        {projects.length > 0 && (
          <section className="rs-sec">
            <h2>Projects</h2>
            {projects.map((pr, i) => (
              <div className="rs-item" key={i}>
                <div className="rs-row">
                  <span>{pr.title}</span>
                  {safeUrl(pr.link) && (
                    <span>
                      <a href={safeUrl(pr.link)} target="_blank" rel="noreferrer">
                        {shortUrl(safeUrl(pr.link))}
                      </a>
                    </span>
                  )}
                </div>
                {pr.tech?.length > 0 && <p className="rs-tech">{pr.tech.join(" · ")}</p>}
                {pr.description && <p>{pr.description}</p>}
              </div>
            ))}
          </section>
        )}

        {education.length > 0 && (
          <section className="rs-sec">
            <h2>Education</h2>
            {education.map((x, i) => (
              <div className="rs-item" key={i}>
                <div className="rs-row">
                  <span>
                    {x.school}
                    {x.degree ? `, ${x.degree}` : ""}
                  </span>
                  <span>{x.year}</span>
                </div>
              </div>
            ))}
          </section>
        )}

        {skills.length > 0 && (
          <section className="rs-sec">
            <h2>Skills</h2>
            <p>{skills.join(", ")}</p>
          </section>
        )}

        {certs.length > 0 && (
          <section className="rs-sec">
            <h2>Certifications</h2>
            {certs.map((x, i) => (
              <div className="rs-item" key={i}>
                <div className="rs-row">
                  <span>
                    {x.name}
                    {x.issuer ? `, ${x.issuer}` : ""}
                  </span>
                  <span>{x.year}</span>
                </div>
              </div>
            ))}
          </section>
        )}
                {achievements.length > 0 && (
          <section className="rs-sec">
            <h2>Achievements</h2>
            {achievements.map((x, i) => (
              <div className="rs-item" key={i}>
                <div className="rs-row">
                  <span>{x.title}</span>
                  <span>{x.year}</span>
                </div>
                {x.detail && <p>{x.detail}</p>}
              </div>
            ))}
          </section>
        )}

        {languages.length > 0 && (
          <section className="rs-sec">
            <h2>Languages</h2>
            <p>{languages.map((x) => (x.level ? `${x.name} (${x.level})` : x.name)).join(", ")}</p>
          </section>
        )}
      </article>
    </div>
  );
}