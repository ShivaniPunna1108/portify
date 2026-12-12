import { useEffect, useState } from "react";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

export default function InsightsCard({ token }) {
  const [data, setData] = useState(null);
  const [msgs, setMsgs] = useState(null);

  useEffect(() => {
    if (!token) return;
    const headers = { Authorization: `Bearer ${token}` };

    fetch(`${API}/api/views/me/summary`, { headers })
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => d && setData(d))
      .catch(() => {});

    fetch(`${API}/api/portfolio/me/messages/count`, { headers })
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => d && setMsgs(d))
      .catch(() => {});
  }, [token]);

  if (!data) return null;

  const week = data.last7.reduce((sum, d) => sum + d.count, 0);
  const max = Math.max(1, ...data.last7.map((d) => d.count));
  const clicks = data.clicks || [];
  const maxClick = Math.max(1, ...clicks.map((c) => c.count));

  return (
    <section>
      <h2>Insights</h2>

      <div className="stats">
        <div className="stat">
          <b>{data.views}</b>
          <small>Total views</small>
        </div>
        <div className="stat">
          <b>{week}</b>
          <small>Last 7 days</small>
        </div>
        <div className="stat">
          <b>{data.ratingCount ? `${data.ratingAvg.toFixed(1)} ★` : "–"}</b>
          <small>
            {data.ratingCount
              ? `${data.ratingCount} rating${data.ratingCount === 1 ? "" : "s"}`
              : "No ratings yet"}
          </small>
        </div>
        <div className="stat">
          <b>{msgs ? msgs.unread : 0}</b>
          <small>Unread of {msgs ? msgs.total : 0} messages</small>
        </div>
      </div>

      {data.last7.length > 0 && (
        <div className="bars" role="img" aria-label="Views over the last 7 days">
          {data.last7.map((d) => (
            <div
              className="bar-col"
              key={d.date}
              title={`${d.count} view${d.count === 1 ? "" : "s"} on ${d.date}`}
            >
              <div className="bar-wrap">
                <div className="bar" style={{ height: `${Math.max(4, (d.count / max) * 100)}%` }} />
              </div>
              <span>{d.label}</span>
            </div>
          ))}
        </div>
      )}

      <div className="clicks">
        <span className="sub-label">
          Most clicked{data.clickTotal > 0 ? ` (${data.clickTotal} total)` : ""}
        </span>
        {clicks.length > 0 ? (
          <ul>
            {clicks.map((c) => (
              <li key={c.key}>
                <span className="click-name">{c.label}</span>
                <span className="click-bar">
                  <i style={{ width: `${(c.count / maxClick) * 100}%` }} />
                </span>
                <b>{c.count}</b>
              </li>
            ))}
          </ul>
        ) : (
          <p className="hint">
            Clicks on your links, project links and downloads will appear here.
          </p>
        )}
      </div>
    </section>
  );
}