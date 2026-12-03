import { useState } from "react";
import PageHead from "./PageHead";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

export default function ContactPage() {
  const [form, setForm] = useState({ name: "", email: "", message: "", website: "" });
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setStatus("sending");
    setError("");
    try {
      const res = await fetch(`${API}/api/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not send your message");
      setStatus("sent");
      setForm({ name: "", email: "", message: "", website: "" });
    } catch (err) {
      setError(err.message);
      setStatus("idle");
    }
  };

  return (
    <div className="st-wrap st-page st-narrow">
      <PageHead
        tag="Contact"
        title="Get in touch."
        sub="Questions, feedback or a request? Send us a message."
        doc="Contact"
      />

      {status === "sent" ? (
        <div className="st-card st-done">
          <h3>Thanks, your message was sent ✓</h3>
          <p>We will get back to you as soon as we can.</p>
          <button type="button" className="st-btn ghost" onClick={() => setStatus("idle")}>
            Send another message
          </button>
        </div>
      ) : (
        <form className="st-form" onSubmit={submit}>
          <label>
            Your name
            <input name="name" value={form.name} onChange={change} required maxLength={100} />
          </label>
          <label>
            Email
            <input name="email" type="email" value={form.email} onChange={change} required maxLength={200} />
          </label>
          <label>
            Message
            <textarea name="message" rows="6" value={form.message} onChange={change} required maxLength={2000} />
          </label>

          {/* Hidden field: real people never see or fill this */}
          <input
            className="st-hp"
            name="website"
            value={form.website}
            onChange={change}
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
          />

          {error && <p className="st-error" role="alert">{error}</p>}

          <button type="submit" className="st-btn primary lg" disabled={status === "sending"}>
            {status === "sending" ? "Sending..." : "Send message"}
          </button>
        </form>
      )}
    </div>
  );
}