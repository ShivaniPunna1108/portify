import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "./Auth.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    document.title = "Forgot password – Portify";
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setStatus("sending");
    setError("");
    try {
      const res = await fetch(`${API}/api/auth/forgot`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong");
      setStatus("sent");
    } catch (err) {
      setError(err.message);
      setStatus("idle");
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-stage">
        {status === "sent" ? (
          <div className="auth-card">
            <Link to="/" className="auth-logo">portify<span>.</span></Link>
            <h1>Check your email</h1>
            <p className="auth-sub">
              If an account exists for {email}, we have sent a link to reset your password. It works
              for 1 hour.
            </p>
            <Link to="/login" className="auth-forgot">Back to log in</Link>
          </div>
        ) : (
          <form className="auth-card" onSubmit={submit}>
            <Link to="/" className="auth-logo">portify<span>.</span></Link>
            <h1>Forgot your password?</h1>
            <p className="auth-sub">Enter your email and we will send you a link to choose a new one.</p>
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            {error && <p className="auth-error">{error}</p>}
            <button type="submit" disabled={status === "sending"}>
              {status === "sending" ? "Please wait..." : "Send reset link"}
            </button>
            <p className="auth-switch">
              Remembered it? <Link to="/login">Log in</Link>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}