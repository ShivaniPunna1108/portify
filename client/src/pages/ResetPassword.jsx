import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import "./Auth.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    document.title = "Reset password – Portify";
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (password.length < 8) return setError("Password must be at least 8 characters");
    if (password !== confirm) return setError("The two passwords do not match");

    setStatus("sending");
    try {
      const res = await fetch(`${API}/api/auth/reset`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong");
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      setStatus("done");
    } catch (err) {
      setError(err.message);
      setStatus("idle");
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-stage">
        {!token ? (
          <div className="auth-card">
            <Link to="/" className="auth-logo">portify<span>.</span></Link>
            <h1>Link not valid</h1>
            <p className="auth-sub">This reset link is incomplete. Please ask for a new one.</p>
            <Link to="/forgot" className="auth-forgot">Get a new link</Link>
          </div>
        ) : status === "done" ? (
          <div className="auth-card">
            <Link to="/" className="auth-logo">portify<span>.</span></Link>
            <h1>Password updated ✓</h1>
            <p className="auth-sub">You can now log in with your new password.</p>
            <Link to="/login" className="auth-forgot">Go to log in</Link>
          </div>
        ) : (
          <form className="auth-card" onSubmit={submit}>
            <Link to="/" className="auth-logo">portify<span>.</span></Link>
            <h1>Choose a new password</h1>
            <p className="auth-sub">Use at least 8 characters.</p>
            <input
              type="password"
              placeholder="New password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              required
            />
            <input
              type="password"
              placeholder="Repeat new password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              autoComplete="new-password"
              required
            />
            {error && <p className="auth-error">{error}</p>}
            <button type="submit" disabled={status === "sending"}>
              {status === "sending" ? "Please wait..." : "Update password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}