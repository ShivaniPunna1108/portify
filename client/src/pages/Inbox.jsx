import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import "./Inbox.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

const formatDate = (d) =>
  new Date(d).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

export default function Inbox() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [notify, setNotify] = useState(null);

  const headers = { Authorization: `Bearer ${token}` };

  useEffect(() => {
    if (!token) return;
    document.title = "Inbox – Portify";

    fetch(`${API}/api/portfolio/me/messages`, { headers })
      .then(async (res) => {
        if (res.status === 401) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          navigate("/login");
          return null;
        }
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not load messages");
        return data;
      })
      .then((data) => data && setItems(data))
      .catch((err) => setError(err.message));

    fetch(`${API}/api/notify/me`, { headers })
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => d && setNotify(d))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!token) return <Navigate to="/login" replace />;

  const toggleNotify = async () => {
    const next = !notify.enabled;
    setNotify({ ...notify, enabled: next });
    try {
      const res = await fetch(`${API}/api/notify/me`, {
        method: "PUT",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: next }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save the setting");
    } catch (err) {
      setNotify((n) => ({ ...n, enabled: !next }));
      setError(err.message);
    }
  };

  const toggleRead = async (m) => {
    const next = !m.read;
    setItems((list) => list.map((x) => (x.id === m.id ? { ...x, read: next } : x)));
    try {
      const res = await fetch(`${API}/api/portfolio/me/messages/${m.id}`, {
        method: "PATCH",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ read: next }),
      });
      if (!res.ok) throw new Error();
    } catch {
      setItems((list) => list.map((x) => (x.id === m.id ? { ...x, read: m.read } : x)));
      setError("Could not update that message");
    }
  };

  const remove = async (m) => {
    if (!window.confirm(`Delete the message from ${m.name}?`)) return;
    try {
      const res = await fetch(`${API}/api/portfolio/me/messages/${m.id}`, {
        method: "DELETE",
        headers,
      });
      if (!res.ok) throw new Error();
      setItems((list) => list.filter((x) => x.id !== m.id));
    } catch {
      setError("Could not delete that message");
    }
  };

  const unread = (items || []).filter((m) => !m.read).length;
  const shown = (items || []).filter((m) => filter === "all" || !m.read);

  return (
    <div className="inbox">
      <header className="inbox-top">
        <Link to="/dashboard" className="inbox-back">← Back to dashboard</Link>
        <strong>portify.</strong>
      </header>

      <main className="inbox-main">
        <h1>
          Inbox
          {unread > 0 && <b className="inbox-badge">{unread} new</b>}
        </h1>
        <p className="inbox-sub">Messages sent from the contact form on your portfolio.</p>

        {notify && notify.hasPortfolio && (
          <div className="inbox-notify">
            <label className="inbox-switch">
              <input type="checkbox" checked={notify.enabled} onChange={toggleNotify} />
              <span className="inbox-slider" />
              <span>Email me when someone sends a message</span>
            </label>
            {notify.enabled && notify.emailVerified && (
              <small>Emails go to {notify.email}. You can reply straight from the email.</small>
            )}
            {notify.enabled && !notify.emailVerified && (
              <p className="inbox-warn">
                Your email address is not verified yet, so no emails will be sent. Verify it from
                the banner on your dashboard.
              </p>
            )}
          </div>
        )}

        <div className="inbox-filters" role="group" aria-label="Filter messages">
          <button type="button" className={filter === "all" ? "on" : ""} onClick={() => setFilter("all")}>
            All ({items ? items.length : 0})
          </button>
          <button type="button" className={filter === "unread" ? "on" : ""} onClick={() => setFilter("unread")}>
            Unread ({unread})
          </button>
        </div>

        {error && <p className="inbox-error">{error}</p>}
        {!items && !error && <p className="inbox-note">Loading messages...</p>}
        {items && shown.length === 0 && (
          <p className="inbox-empty">
            {filter === "unread"
              ? "No unread messages."
              : "No messages yet. When a visitor writes to you, it will appear here."}
          </p>
        )}

        <ul className="inbox-list">
          {shown.map((m) => (
            <li key={m.id} className={m.read ? "msg" : "msg new"}>
              <div className="msg-head">
                <div>
                  <strong>{m.name}</strong>
                  <span className="msg-email">{m.email}</span>
                </div>
                <time>{formatDate(m.createdAt)}</time>
              </div>
              <p className="msg-body">{m.message}</p>
              <div className="msg-actions">
                <a
                  className="btn-link"
                  href={`mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent(
                    "Re: your message on my portfolio"
                  )}`}
                >
                  Reply by email
                </a>
                <button type="button" onClick={() => toggleRead(m)}>
                  {m.read ? "Mark as unread" : "Mark as read"}
                </button>
                <button type="button" className="danger" onClick={() => remove(m)}>
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}