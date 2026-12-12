import { useState } from "react";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

const TONES = [
  ["professional", "Professional"],
  ["friendly", "Friendly"],
  ["confident", "Confident"],
];

// kind: "bio" | "project" | "experience"
export default function AiHelper({ token, kind, text, context, onUse }) {
  const [open, setOpen] = useState(false);
  const [tone, setTone] = useState("professional");
  const [note, setNote] = useState("");
  const [result, setResult] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const generate = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`${API}/api/ai/improve`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ kind, tone, note, text, context }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "The AI helper could not answer");
      setResult(data.text);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const useResult = () => {
    onUse(result);
    setResult("");
    setNote("");
    setError("");
    setOpen(false);
  };

  if (!open) {
    return (
      <button type="button" className="ai-btn" onClick={() => setOpen(true)}>
        ✨ {text.trim() ? "Improve with AI" : "Write with AI"}
      </button>
    );
  }

  return (
    <div className="ai-panel">
      <div className="ai-row">
        <select value={tone} onChange={(e) => setTone(e.target.value)} aria-label="Tone">
          {TONES.map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
        <input
          value={note}
          placeholder="Anything to mention? (optional)"
          maxLength={300}
          onChange={(e) => setNote(e.target.value)}
          onKeyDown={(e) => {
            // Enter here must not submit the whole dashboard form
            if (e.key === "Enter") {
              e.preventDefault();
              if (!busy) generate();
            }
          }}
        />
      </div>

      {result && <div className="ai-result">{result}</div>}
      {error && <p className="ai-err" role="alert">{error}</p>}

      <div className="ai-row">
        {result ? (
          <>
            <button type="button" className="ai-go" onClick={useResult}>Use this text</button>
            <button type="button" className="ghost" onClick={generate} disabled={busy}>
              {busy ? "Writing..." : "Try again"}
            </button>
          </>
        ) : (
          <button type="button" className="ai-go" onClick={generate} disabled={busy}>
            {busy ? "Writing..." : "Generate"}
          </button>
        )}
        <button type="button" className="ghost" onClick={() => setOpen(false)}>Close</button>
      </div>

      <small className="ai-note">
        AI suggestions can contain mistakes. Check them before you publish.
      </small>
    </div>
  );
}