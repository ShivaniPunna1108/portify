import { useCallback, useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import "./Admin.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

const fmtDate = (d) => new Date(d).toLocaleDateString(undefined, { dateStyle: "medium" });
const fmtTime = (d) =>
  new Date(d).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

export default function Admin() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  const [tab, setTab] = useState("overview");
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState(null);
  const [messages, setMessages] = useState(null);
  const [q, setQ] = useState("");
  const [error, setError] = useState("");
  const [forbidden, setForbidden] = useState(false);

  const call = useCallback(
    async (path, options = {}) => {
      const res = await fetch(`${API}/api/admin${path}`, {
        ...options,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login");
        throw new Error("Please log in again");
      }
      if (res.status === 403) {
        setForbidden(true);
        throw new Error("No access");
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Something went wrong");
      return data;
    },
    [token, navigate]
  );

  useEffect(() => {
    if (!token) return;
    document.title = "Admin – Portify";
    setError("");

    const load =
      tab === "overview"
        ? call("/stats").then(setStats)
        : tab === "users"
        ? call(`/users?q=${encodeURIComponent(q.trim())}`).then(setUsers)
        : call("/messages").then(setMessages);

    load.catch((err) => {
      if (err.message !== "No access") setError(err.message);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, token]);

  if (!token) return <Navigate to="/login" replace />;

  if (forbidden) {
    return (
      <div className="adm adm-center">
        <h1>No access</h1>
        <p>This page is only for site administrators.</p>
        <Link to="/dashboard">← Back to dashboard</Link>
      </div>
    );
  }

  const searchUsers = (e) => {
    e.preventDefault();
    setError("");
    call(`/users?q=${encodeURIComponent(q.trim())}`)
      .then(setUsers)
      .catch((err) => err.message !== "No access" && setError(err.message));
  };

  const toggleBlock = async (u) => {
    const next = !u.portfolio.blocked;
    const ok = window.confirm(
      next
        ? `Take ${u.name}'s portfolio offline? They will not be able to publish it again until you restore it.`
        : `Restore ${u.name}'s portfolio? They will be able to publish it again.`
    );
    if (!ok) return;
    try {
      const data = await call(`/portfolios/${u.portfolio.id}/block`, {
        method: "POST",
        body: JSON.stringify({ blocked: next }),
      });
      setUsers((list) =>
        list.map((x) =>
          x.id === u.id
            ? { ...x, portfolio: { ...x.portfolio, blocked: data.blocked, isPublished: data.isPublished } }
            : x
        )
      );
    } catch (err) {
      if (err.message !== "No access") setError(err.message);
    }
  };

  const deleteUser = async (u) => {
    const typed = window.prompt(
      `This permanently deletes ${u.name}, their portfolio and their inbox.\n\nType the email address to confirm:\n${u.email}`
    );
    if (typed === null) return;
    if (typed.trim().toLowerCase() !== u.email) {
      setError("The email did not match, so nothing was deleted.");
      return;
    }
    try {
      await call(`/users/${u.id}`, { method: "DELETE" });
      setUsers((list) => list.filter((x) => x.id !== u.id));
    } catch (err) {
      if (err.message !== "No access") setError(err.message);
    }
  };

  const toggleRead = async (m) => {
    const next = !m.read;
    setMessages((list) => list.map((x) => (x.id === m.id ? { ...x, read: next } : x)));
    try {
      await call(`/messages/${m.id}`, { method: "PATCH", body: JSON.stringify({ read: next }) });
    } catch (err) {
      setMessages((list) => list.map((x) => (x.id === m.id ? { ...x, read: m.read } : x)));
      if (err.message !== "No access") setError(err.message);
    }
  };

  const removeMessage = async (m) => {
    if (!window.confirm(`Delete the message from ${m.name}?`)) return;
    try {
      await call(`/messages/${m.id}`, { method: "DELETE" });
      setMessages((list) => list.filter((x) => x.id !== m.id));
    } catch (err) {
      if (err.message !== "No access") setError(err.message);
    }
  };

  const cards = stats
    ? [
        ["Users", stats.users],
        ["New this week", stats.newUsers],
        ["Verified emails", stats.verified],
        ["Portfolios", stats.portfolios],
        ["Published", stats.published],
        ["Taken offline", stats.blocked],
        ["Total views", stats.views],
        ["Site messages", `${stats.siteUnread} unread of ${stats.siteMessages}`],
      ]
    : [];

  return (
    <div className="adm">
      <header className="adm-top">
        <Link to="/dashboard" className="adm-back">← Back to dashboard</Link>
        <strong>portify. admin</strong>
      </header>

      <main className="adm-main">
        <h1>Admin</h1>

        <div className="adm-tabs" role="tablist">
          {[
            ["overview", "Overview"],
            ["users", "Users"],
            ["messages", "Messages"],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              className={tab === id ? "on" : ""}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </div>

        {error && <p className="adm-error">{error}</p>}

        {tab === "overview" && (
          <>
            {!stats && !error && <p className="adm-note">Loading...</p>}
            <div className="adm-cards">
              {cards.map(([label, value]) => (
                <div className="adm-card" key={label}>
                  <b>{value}</b>
                  <small>{label}</small>
                </div>
              ))}
            </div>
            {stats && (
              <p className="adm-note">
                Private inbox messages exist ({stats.portfolioMessages}), but admins can only see the
                count, never the content.
              </p>
            )}
          </>
        )}

        {tab === "users" && (
          <>
            <form className="adm-search" onSubmit={searchUsers}>
              <input
                type="search"
                placeholder="Search by name or email"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
              <button type="submit">Search</button>
            </form>

            {!users && !error && <p className="adm-note">Loading...</p>}
            {users && users.length === 0 && <p className="adm-note">No users found.</p>}

            {users && users.length > 0 && (
              <div className="adm-table-wrap">
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Joined</th>
                      <th>Sign-in</th>
                      <th>Portfolio</th>
                      <th>Views</th>
                      <th>Rating</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td>
                          <strong>{u.name}</strong>
                          {u.isAdmin && <span className="adm-tag admin">admin</span>}
                          <br />
                          <span className="adm-email">{u.email}</span>
                          <span className={`adm-tag ${u.emailVerified ? "ok" : "warn"}`}>
                            {u.emailVerified ? "verified" : "unverified"}
                          </span>
                        </td>
                        <td>{fmtDate(u.createdAt)}</td>
                        <td>{u.google ? "Google" : "Password"}</td>
                        <td>
                          {!u.portfolio && <span className="adm-muted">None yet</span>}
                          {u.portfolio && (
                            <>
                              {u.portfolio.isPublished ? (
                                <Link to={`/p/${u.portfolio.slug}`} target="_blank">
                                  /p/{u.portfolio.slug}
                                </Link>
                              ) : (
                                <span className="adm-muted">/p/{u.portfolio.slug}</span>
                              )}
                              <br />
                              <span className={`adm-tag ${u.portfolio.blocked ? "bad" : u.portfolio.isPublished ? "ok" : "warn"}`}>
                                {u.portfolio.blocked
                                  ? "taken offline"
                                  : u.portfolio.isPublished
                                  ? "published"
                                  : "draft"}
                              </span>
                            </>
                          )}
                        </td>
                        <td>{u.portfolio ? u.portfolio.views : "–"}</td>
                        <td>
                          {u.portfolio && u.portfolio.ratingCount > 0
                            ? `${u.portfolio.ratingAvg.toFixed(1)} ★ (${u.portfolio.ratingCount})`
                            : "–"}
                        </td>
                        <td>
                          <div className="adm-actions">
                            {u.portfolio && (
                              <button type="button" onClick={() => toggleBlock(u)}>
                                {u.portfolio.blocked ? "Restore" : "Take offline"}
                              </button>
                            )}
                            {!u.isAdmin && (
                              <button type="button" className="danger" onClick={() => deleteUser(u)}>
                                Delete
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {tab === "messages" && (
          <>
            {!messages && !error && <p className="adm-note">Loading...</p>}
            {messages && messages.length === 0 && (
              <p className="adm-note">No messages yet. Messages from the Contact page show up here.</p>
            )}
            <ul className="adm-msgs">
              {(messages || []).map((m) => (
                <li key={m.id} className={m.read ? "" : "new"}>
                  <div className="adm-msg-head">
                    <div>
                      <strong>{m.name}</strong>
                      <span className="adm-email">{m.email}</span>
                    </div>
                    <time>{fmtTime(m.createdAt)}</time>
                  </div>
                  <p>{m.message}</p>
                  <div className="adm-actions">
                    <a
                      className="primary"
                      href={`mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent(
                        "Re: your message to Portify"
                      )}`}
                    >
                      Reply by email
                    </a>
                    <button type="button" onClick={() => toggleRead(m)}>
                      {m.read ? "Mark as unread" : "Mark as read"}
                    </button>
                    <button type="button" className="danger" onClick={() => removeMessage(m)}>
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </main>
    </div>
  );
}