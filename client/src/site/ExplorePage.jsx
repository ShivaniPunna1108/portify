import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import PageHead from "./PageHead";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

const initials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

export default function ExplorePage() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [tpl, setTpl] = useState("all");

  useEffect(() => {
    fetch(`${API}/api/explore`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not load portfolios");
        setItems(data);
      })
      .catch((err) => setError(err.message));
  }, []);

  const text = q.trim().toLowerCase();
  const shown = (items || []).filter((p) => {
    if (tpl !== "all" && p.template !== tpl) return false;
    if (!text) return true;
    return [p.fullName, p.title, p.location, ...p.skills]
      .join(" ")
      .toLowerCase()
      .includes(text);
  });

  return (
    <div className="st-wrap st-page">
      <PageHead
        tag="Explore"
        title="See what others have built."
        sub="Public portfolios made with Portify."
      />

      <div className="st-search">
        <input
          type="search"
          placeholder="Search by name, title, skill or place"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Search portfolios"
        />
        <select value={tpl} onChange={(e) => setTpl(e.target.value)} aria-label="Filter by template">
          <option value="all">All templates</option>
          <option value="developer">Developer</option>
          <option value="designer">Designer</option>
          <option value="minimal">Minimal</option>
          <option value="creative">Creative</option>
          <option value="professional">Professional</option>
          <option value="neon">Neon</option>
          <option value="elegant">Elegant</option>
          <option value="bold">Bold</option>
          <option value="gradient">Gradient</option>
          <option value="terminal">Terminal</option>
          <option value="magazine">Magazine</option>
          <option value="soft">Soft</option>
          <option value="aurora">Aurora</option>
          <option value="blueprint">Blueprint</option>
          <option value="notebook">Notebook</option>
          <option value="swiss">Swiss</option>
          <option value="sunset">Sunset</option>
          <option value="bento">Bento</option>        </select>
      </div>

      {error && <p className="st-error">{error}</p>}
      {!items && !error && <p className="st-note">Loading portfolios...</p>}
      {items && shown.length === 0 && (
        <p className="st-note">No portfolios found. Try a different search.</p>
      )}

      <div className="st-grid3">
        {shown.map((p) => (
          <Link to={`/p/${p.slug}`} className="st-pcard" key={p.slug}>
            <div className="st-phead">
              <span className="st-av">{initials(p.fullName)}</span>
              <div>
                <h3>{p.fullName}</h3>
                <p>{p.title || "Portfolio"}</p>
              </div>
            </div>
            {p.skills.length > 0 && (
              <ul className="st-tags">
                {p.skills.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            )}
            <div className="st-pfoot">
              <span>{p.location || p.template}</span>
              <span className="st-stars">
                {p.ratingCount > 0
                  ? `★ ${p.rating.toFixed(1)} (${p.ratingCount})`
                  : "No ratings yet"}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}