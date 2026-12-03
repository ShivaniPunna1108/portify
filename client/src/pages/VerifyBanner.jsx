import { useEffect, useState } from "react";
import "./VerifyBanner.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

export default function VerifyBanner({ token }) {
  const [unverified, setUnverified] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!token) return;
    fetch(`${API}/api/auth/me`, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => (res.ok ? res.json() : null))
      .then((u) => u && setUnverified(!u.emailVerified))
      .catch(() => {});
  }, [token]);

  if (!unverified) return null;

  const resend = async () => {
    setBusy(true);
    setNote("");
    try {
      const res = await fetch(`${API}/api/auth/resend-verification`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not send the email");
      setNote(
        data.emailConfigured
          ? "Verification email sent. Check your inbox."
          : "Email is not set up yet, so the link was printed in your server terminal."
      );
    } catch (err) {
      setNote(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="verify-banner" role="status">
      <span>Please verify your email address so you can recover your account if you forget your password.</span>
      <button type="button" onClick={resend} disabled={busy}>
        {busy ? "Sending..." : "Resend email"}
      </button>
      {note && <small>{note}</small>}
    </div>
  );
}