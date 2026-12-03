import { useEffect } from "react";

export default function PageHead({ tag, title, sub, doc }) {
  useEffect(() => {
    document.title = `${doc || title} – Portify`;
  }, [doc, title]);

  return (
    <header className="st-head">
      {tag && <span className="st-tag">{tag}</span>}
      <h1>{title}</h1>
      {sub && <p>{sub}</p>}
    </header>
  );
}