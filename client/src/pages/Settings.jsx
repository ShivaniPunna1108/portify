import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import VerifyBanner from "./VerifyBanner";
import "./Settings.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

export default function Settings() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  const [me, setMe] = useState(null);
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [pwMsg, setPwMsg] = useState({ type: "", text: "" });
  const [pwBusy, setPwBusy] = useState(false);
  const [del, setDel] = useState({ password: "", confirm: "" });
  const [delMsg, setDelMsg] = useState("");
  const [delBusy, setDelBusy] = useState(false);

  const endSession = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
  };

  useEffect(() => {
    if (!token) return;
    document.title = "Settings – Portify";
    fetch(`${API}/api/auth/me`, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => {
        if (res.status === 401) {
          endSession();
          navigate("/login");
          return null;
        }
        return res.ok ? res.json() : null;
      })
      .then((u) => u && setMe(u))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!token) return <Navigate to="/login" replace />;

  const changePassword = async (e) => {
    e.preventDefault();
    setPwMsg({ type: "", text: "" });
    if (pw.next.length < 8) {
      return setPwMsg({ type: "err", text: "New password must be at least 8 characters" });
    }
    if (pw.next !== pw.confirm) {
      return setPwMsg({ type: "err", text: "The new passwords do not match" });
    }

    setPwBusy(true);
    try {
      const res = await fetch(`${API}/api/auth/change-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ currentPassword: pw.current, newPassword: pw.next }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not change your password");
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      setPw({ current: "", next: "", confirm: "" });
      setPwMsg({ type: "ok", text: "Password changed. Your other devices were logged out." });
    } catch (err) {
      setPwMsg({ type: "err", text: err.message });
    } finally {
      setPwBusy(false);
    }
  };

  const deleteAccount = async (e) => {
    e.preventDefault();
    setDelMsg("");
    if (del.confirm !== "DELETE") return setDelMsg("Type DELETE in capital letters to confirm");
    if (!window.confirm("This permanently deletes your account, portfolio and messages. Continue?")) return;

    setDelBusy(true);
    try {
      const res = await fetch(`${API}/api/auth/delete-account`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ password: del.password, confirm: del.confirm }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not delete the account");
      endSession();
      navigate("/");
    } catch (err) {
      setDelMsg(err.message);
      setDelBusy(false);
    }
  };

  return (
    <div className="settings">
      <header className="settings-top">
        <Link to="/dashboard" className="settings-back">← Back to dashboard</Link>
        <strong>portify.</strong>
      </header>

      <main className="settings-main">
        <h1>Settings</h1>

        <VerifyBanner token={token} />

        <section className="settings-card">
          <h2>Account</h2>
          {me ? (
            <div className="settings-row">
              <div>
                <strong>{me.name}</strong>
                <p>{me.email}</p>
              </div>
              <span className={`badge ${me.emailVerified ? "ok" : "warn"}`}>
                {me.emailVerified ? "Email verified ✓" : "Email not verified"}
              </span>
            </div>
          ) : (
            <p>Loading...</p>
          )}
        </section>

        <section className="settings-card">
          <h2>Change password</h2>
          {me && me.passwordSet === false ? (
            <p>
              You signed in with Google. To also log in with a password, use{" "}
              <Link to="/forgot">Forgot password</Link> to set one.
            </p>
          ) : (
            <form onSubmit={changePassword} className="settings-card" style={{ border: 0, padding: 0, boxShadow: "none" }}>
              <input
                type="password"
                placeholder="Current password"
                value={pw.current}
                onChange={(e) => setPw({ ...pw, current: e.target.value })}
                autoComplete="current-password"
                required
              />
              <input
                type="password"
                placeholder="New password (8+ characters)"
                value={pw.next}
                onChange={(e) => setPw({ ...pw, next: e.target.value })}
                autoComplete="new-password"
                required
              />
              <input
                type="password"
                placeholder="Repeat new password"
                value={pw.confirm}
                onChange={(e) => setPw({ ...pw, confirm: e.target.value })}
                autoComplete="new-password"
                required
              />
              {pwMsg.text && (
                <p className={pwMsg.type === "ok" ? "msg-ok" : "msg-err"}>{pwMsg.text}</p>
              )}
              <button type="submit" disabled={pwBusy}>
                {pwBusy ? "Saving..." : "Change password"}
              </button>
            </form>
          )}
        </section>

        <section className="settings-card danger-card">
          <h2>Delete account</h2>
          <p>
            This permanently deletes your account, your portfolio and all messages you received. It
            cannot be undone.
          </p>
          <form onSubmit={deleteAccount} className="settings-card" style={{ border: 0, padding: 0, boxShadow: "none" }}>
            {me && me.passwordSet !== false && (
              <input
                type="password"
                placeholder="Your password"
                value={del.password}
                onChange={(e) => setDel({ ...del, password: e.target.value })}
                autoComplete="current-password"
                required
              />
            )}
            <input
              placeholder='Type DELETE to confirm'
              value={del.confirm}
              onChange={(e) => setDel({ ...del, confirm: e.target.value })}
              required
            />
            {delMsg && <p className="msg-err">{delMsg}</p>}
            <button type="submit" disabled={delBusy}>
              {delBusy ? "Deleting..." : "Delete my account"}
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}