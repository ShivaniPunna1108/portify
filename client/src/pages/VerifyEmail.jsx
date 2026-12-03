import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import "./Auth.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

export default function VerifyEmail() {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const [status, setStatus] = useState(token ? "working" : "error");
  const [message, setMessage] = useState(token ? "" : "This link is incomplete.");
  const started = useRef(false);

  useEffect(() => {
    document.title = "Verify email – Portify";
    if (!token || started.current) return;
    started.current = true;

    fetch(`${API}/api/auth/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not verify your email");
        try {
          const user = JSON.parse(localStorage.getItem("user") || "null");
          if (user) {
            localStorage.setItem("user", JSON.stringify({ ...user, emailVerified: true }));
          }
        } catch {
          /* ignore */
        }
        setStatus("ok");
      })
      .catch((err) => {
        setMessage(err.message);
        setStatus("error");
      });
  }, [token]);

  return (
    <div className="auth-page">
      <div className="auth-stage">
        <div className="auth-card">
          <Link to="/" className="auth-logo">portify<span>.</span></Link>
          {status === "working" && <h1>Verifying...</h1>}
          {status === "ok" && (
            <>
              <h1>Email verified ✓</h1>
              <p className="auth-sub">Thanks. Your email address is confirmed.</p>
              <Link to="/dashboard" className="auth-forgot">Go to my dashboard</Link>
            </>
          )}
          {status === "error" && (
            <>
              <h1>Could not verify</h1>
              <p className="auth-sub">{message}</p>
              <Link to="/dashboard" className="auth-forgot">Go to my dashboard to get a new link</Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}