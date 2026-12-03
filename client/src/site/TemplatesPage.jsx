import { useState } from "react";
import { Link } from "react-router-dom";
import PageHead from "./PageHead";
import { TEMPLATES } from "./templatesData";
import "../pages/Landing.css";

const FILTERS = ["All", "Dark", "Light", "Creative", "Professional"];

function MockBody({ t }) {
  return (
    <div className={`lp-mb lp-mb-${t.id}`}>
      <span className="lp-mb-eyebrow">{t.eyebrow}</span>
      <h3>
        {t.title[0]}
        <br />
        {t.title[1]}
      </h3>
      <p>{t.role}</p>
      <ul>
        {t.chips.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>
    </div>
  );
}

export default function TemplatesPage() {
  const [filter, setFilter] = useState("All");
  const start = localStorage.getItem("token") ? "/dashboard" : "/signup";
  const shown = TEMPLATES.filter((t) => filter === "All" || t.tags.includes(filter));

  return (
    <div className="st-wrap st-page">
      <PageHead
        tag="Templates"
        title="Find your style."
        sub="Six templates, each with its own layout and personality. Switch any time without losing your content."
      />

      <div className="st-filters" role="group" aria-label="Filter templates">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            className={filter === f ? "on" : ""}
            onClick={() => setFilter(f)}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="st-grid3">
        {shown.map((t) => (
          <article className="st-tcard" key={t.id}>
            <div className="st-thumb">
              <MockBody t={t} />
            </div>
            <div className="st-tinfo">
              <div>
                <h3>{t.name}</h3>
                <p>{t.note}</p>
                <ul className="st-tags">
                  {t.tags.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </div>
              <Link to={start} className="st-btn ghost">
                Use this
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}