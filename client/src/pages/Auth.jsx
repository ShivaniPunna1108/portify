import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import GoogleButton from "./GoogleButton";
import "./Auth.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";
console.log("API URL:", import.meta.env.VITE_API_URL);

export default function Auth({ mode }) {
  const isSignup = mode === "signup";
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const finish = (data) => {
    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(data.user));
    navigate("/dashboard");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch(
        `${API}/api/auth/${isSignup ? "register" : "login"}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong");
      finish(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async (credential) => {
    setError("");
    setLoading(true);
    try {
      const res = await fetch(`${API}/api/auth/google`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credential }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Google sign-in failed");
      finish(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-stage">
        {/* Decorations around the box */}
        <span className="deco chip c1" aria-hidden="true">✦ Free to start</span>
        <span className="deco chip c2" aria-hidden="true">⚡ Live in minutes</span>
        <span className="deco chip c3" aria-hidden="true">✓ Your own link</span>
        <div className="deco mini" aria-hidden="true">
          <small>$ whoami</small>
          <strong>Alex Morgan</strong>
          <em>Full Stack Developer</em>
          <div className="mini-chips">
            <span>React</span>
            <span>Node.js</span>
          </div>
          <b className="mini-badge">✓ Published</b>
        </div>

        <form className="auth-card" onSubmit={handleSubmit}>
          <Link to="/" className="auth-logo">
            portify<span>.</span>
          </Link>
          <h1>{isSignup ? "Create your account" : "Welcome back"}</h1>
          <p className="auth-sub">
            {isSignup
              ? "Start building your portfolio in minutes."
              : "Log in to continue building your portfolio."}
          </p>

          {isSignup && (
            <input
              name="name"
              placeholder="Full name"
              value={form.name}
              onChange={handleChange}
              required
            />
          )}
          <input
            name="email"
            type="email"
            placeholder="Email"
            value={form.email}
            onChange={handleChange}
            required
          />
          <input
            name="password"
            type="password"
            placeholder="Password (8+ characters)"
            value={form.password}
            onChange={handleChange}
            required
            minLength={8}
          />
          {!isSignup && (
            <Link to="/forgot" className="auth-forgot">Forgot password?</Link>
          )}

          {error && <p className="auth-error">{error}</p>}

          <button type="submit" disabled={loading}>
            {loading ? "Please wait..." : isSignup ? "Sign up" : "Log in"}
          </button>

          <GoogleButton
            onCredential={handleGoogle}
            text={isSignup ? "signup_with" : "signin_with"}
          />

          <p className="auth-switch">
            {isSignup ? "Already have an account? " : "New to Portify? "}
            <Link to={isSignup ? "/login" : "/signup"}>
              {isSignup ? "Log in" : "Sign up"}
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}