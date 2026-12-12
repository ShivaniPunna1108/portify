import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import HeroSlider from "../components/HeroSlider";
import "./Landing.css";

const THEME_KEY = "portify-landing-theme";

const TEMPLATES = [
  {
    id: "developer",
    name: "Developer",
    note: "For coders and engineers",
    eyebrow: "$ whoami",
    title: ["Building", "the future."],
    role: "Full Stack Developer",
    chips: ["React", "Node.js", "MongoDB"],
  },
  {
    id: "designer",
    name: "Designer",
    note: "For creative professionals",
    eyebrow: "PORTFOLIO / 2026",
    title: ["Less,", "but better."],
    role: "UI / UX Designer",
    chips: ["Figma", "Branding", "Prototyping"],
  },
  {
    id: "minimal",
    name: "Minimal",
    note: "For a clean personal brand",
    eyebrow: "HELLO, I’M",
    title: ["Sarah", "Johnson."],
    role: "Digital Creator & Freelancer",
    chips: ["Writing", "Video", "Social"],
  },
  {
    id: "creative",
    name: "Creative",
    note: "Colorful and full of personality",
    eyebrow: "HELLO, WORLD ✦",
    title: ["Make it", "memorable."],
    role: "Brand & Illustration",
    chips: ["Branding", "Motion", "Print"],
  },
  {
    id: "professional",
    name: "Professional",
    note: "Clean and corporate",
    eyebrow: "PROFILE",
    title: ["Jordan", "Lee."],
    role: "Product Manager",
    chips: ["Strategy", "Roadmaps", "Analytics"],
  },
  {
    id: "neon",
    name: "Neon",
    note: "Dark, glowing and bold",
    eyebrow: "● ONLINE",
    title: ["Glow up", "your work."],
    role: "Creative Technologist",
    chips: ["WebGL", "Motion", "AI"],
  },
];

const FEATURES = [
  { icon: "◧", title: "Ready-made templates", text: "Six templates, each with its own layout and personality." },
  { icon: "✎", title: "A simple editor", text: "Fill in a form with your skills, projects and links. No code needed." },
  { icon: "☾", title: "Light and dark mode", text: "Visitors can switch the theme on your portfolio with one tap." },
  { icon: "↗", title: "Your own link", text: "Pick an address like /p/your-name and share it anywhere." },
  { icon: "▭", title: "Works on every screen", text: "Layouts adapt to phones, tablets and desktops automatically." },
  { icon: "◉", title: "You control publishing", text: "Keep it private while you work, publish when ready, unpublish anytime." },
];

const STEPS = [
  { n: "01", title: "Enter your details", text: "Add your skills, education and projects." },
  { n: "02", title: "Choose your design", text: "Pick a template that matches your style." },
  { n: "03", title: "Publish your work", text: "Share your professional portfolio online." },
];

const FAQ = [
  { q: "Do I need to know how to code?", a: "No. You fill in a form and pick a template. Portify builds the page for you." },
  { q: "Can I change my template later?", a: "Yes. Switch templates any time in your dashboard. Your content stays the same." },
  { q: "Can I choose my own link?", a: "Yes. You choose the address of your portfolio, for example /p/your-name." },
  { q: "Can I hide my portfolio again?", a: "Yes. Turn off the public switch and your page goes private immediately." },
];

function MockBody({ t }) {
  return (
    <div className={`lp-mb lp-mb-${t.id}`}>
      <span className="lp-mb-eyebrow">{t.eyebrow}</span>
      <h3>
        {t.title[0]}
        <br />
        {t.title[1]}
      </h3>
      <p>{t.role}</p>
      <ul>
        {t.chips.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>
    </div>
  );
}

function useReveal() {
  useEffect(() => {
    const els = document.querySelectorAll(".lp-reveal");
    if (!("IntersectionObserver" in window)) {
      els.forEach((e) => e.classList.add("in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add("in");
            io.unobserve(en.target);
          }
        });
      },
      { threshold: 0.15 }
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, []);
}

export default function Landing() {
  const navigate = useNavigate();
  const loggedIn = !!localStorage.getItem("token");
  const start = loggedIn ? "/dashboard" : "/signup";

  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  // Dark / light mode for this page (remembered in the browser)
  const [dark, setDark] = useState(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === "dark" || saved === "light") return saved === "dark";
    } catch {
      /* storage not available */
    }
    return window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
  });

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    try {
      localStorage.setItem(THEME_KEY, next ? "dark" : "light");
    } catch {
      /* ignore */
    }
  };

  useReveal();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setActive((a) => (a + 1) % TEMPLATES.length), 4500);
    return () => clearInterval(id);
  }, [paused]);

  const t = TEMPLATES[active];
  const closeMenu = () => setMenu(false);

  return (
    <div className="lp" data-mode={dark ? "dark" : "light"}>
      {/* Navbar */}
      <header className={`lp-nav ${scrolled ? "scrolled" : ""}`}>
        <div className="lp-wrap lp-nav-in">
          <a href="#top" className="lp-logo">
            portify<span>.</span>
          </a>

          <nav className={`lp-links ${menu ? "open" : ""}`}>
            <a href="#templates" onClick={closeMenu}>Templates</a>
            <a href="#features" onClick={closeMenu}>Features</a>
            <a href="#how-it-works" onClick={closeMenu}>How it works</a>
            <a href="#faq" onClick={closeMenu}>FAQ</a>
            <div className="lp-links-actions">
              <button className="lp-btn text" onClick={() => navigate("/login")}>Log in</button>
              <button className="lp-btn primary" onClick={() => navigate(start)}>
                {loggedIn ? "Dashboard ↗" : "Get Started ↗"}
              </button>
            </div>
          </nav>

          <button
            type="button"
            className="lp-theme"
            onClick={toggleTheme}
            aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
            title={dark ? "Switch to light mode" : "Switch to dark mode"}
          >
            {dark ? "☀" : "☾"}
          </button>

          <button
            className="lp-burger"
            aria-label="Open menu"
            aria-expanded={menu}
            onClick={() => setMenu((m) => !m)}
          >
            <span /><span /><span />
          </button>
        </div>
      </header>

      {/* Hero */}
      <section className="lp-hero" id="top">
        <div className="lp-wrap lp-hero-grid">
          <div className="lp-hero-copy">
            <span className="lp-pill"><i /> Your career, beautifully presented</span>
            <h1>
              Your work deserves <em>a better stage.</em>
            </h1>
            <p>
              Create a stunning professional portfolio in minutes. No coding, no
              complicated tools. Just you, presented at your best.
            </p>
            <div className="lp-hero-actions">
              <Link to={start} className="lp-btn primary lg">
                {loggedIn ? "Go to my dashboard" : "Create my portfolio"} <span>↗</span>
              </Link>
              <a href="#how-it-works" className="lp-btn text lg">See how it works →</a>
            </div>
            
            <ul className="lp-notes">
              <li>✦ Free to start</li>
              <li>✦ No coding required</li>
              <li>✦ Live in minutes</li>
            </ul>
          </div>

          <div
            className="lp-hero-visual"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
          >
            <div className="lp-mock">
              <div className="lp-mock-top">
                <span className="dots"><i /><i /><i /></span>
                <span className="url">portify.site/p/your-name</span>
              </div>
              <div className="lp-mock-body" key={t.id}>
                <MockBody t={t} />
              </div>
            </div>

            <div className="lp-switch" role="tablist" aria-label="Preview a template">
              {TEMPLATES.map((x, i) => (
                <button
                  key={x.id}
                  role="tab"
                  aria-selected={i === active}
                  className={i === active ? "on" : ""}
                  onClick={() => { setActive(i); setPaused(true); }}
                >
                  {x.name}
                </button>
              ))}
            </div>

            <div className="lp-float">
              <span>✦</span>
              <div>
                <strong>Looks professional.</strong>
                <small>Built in minutes.</small>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Templates */}
      <section className="lp-section" id="templates">
        <div className="lp-wrap">
          <div className="lp-head lp-reveal">
            <div>
              <span className="lp-tag">Made for your ambition</span>
              <h2>Find your style.</h2>
              <p>Beautiful templates for every kind of talent.</p>
            </div>
            <Link to={start} className="lp-btn ghost">Start with a template ↗</Link>
          </div>

          <div className="lp-tgrid">
            {TEMPLATES.map((x, i) => (
              <Link
                to={start}
                key={x.id}
                className="lp-tcard lp-reveal"
                style={{ transitionDelay: `${(i % 3) * 90}ms` }}
              >
                <div className="lp-tthumb">
                  <MockBody t={x} />
                </div>
                <div className="lp-tinfo">
                  <div>
                    <h3>{x.name}</h3>
                    <p>{x.note}</p>
                  </div>
                  <span>↗</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="lp-section soft" id="features">
        <div className="lp-wrap">
          <div className="lp-center lp-reveal">
            <span className="lp-tag">Why Portify?</span>
            <h2>Everything you need.<br />Nothing you don’t.</h2>
          </div>

          <div className="lp-fgrid">
            {FEATURES.map((f, i) => (
              <div
                className="lp-fcard lp-reveal"
                key={f.title}
                style={{ transitionDelay: `${(i % 3) * 90}ms` }}
              >
                <span className="ic">{f.icon}</span>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="lp-section" id="how-it-works">
        <div className="lp-wrap">
          <div className="lp-head lp-reveal">
            <div>
              <span className="lp-tag">Simple by design</span>
              <h2>Three steps. One great portfolio.</h2>
            </div>
          </div>

          <ol className="lp-steps">
            {STEPS.map((s, i) => (
              <li className="lp-reveal" key={s.n} style={{ transitionDelay: `${i * 100}ms` }}>
                <span className="n">{s.n}</span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* FAQ */}
      <section className="lp-section soft" id="faq">
        <div className="lp-wrap lp-faq">
          <div className="lp-center lp-reveal">
            <span className="lp-tag">Questions</span>
            <h2>Good to know.</h2>
          </div>
          <div className="lp-reveal">
            {FAQ.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="lp-section">
        <div className="lp-wrap">
          <div className="lp-cta lp-reveal">
            <h2>Ready to give your work a better stage?</h2>
            <p>Build your portfolio in minutes and share it with the world.</p>
            <Link to={start} className="lp-btn light lg">
              {loggedIn ? "Go to my dashboard" : "Create my portfolio"} <span>↗</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="lp-footer">
        <div className="lp-wrap lp-footer-in">
          <div>
            <a href="#top" className="lp-logo">portify<span>.</span></a>
            <p>Make your first impression unforgettable.</p>
          </div>
<nav>
  <Link to="/templates">Templates</Link>
  <Link to="/features">Features</Link>
  <Link to="/explore">Explore</Link>
  <Link to="/about">About</Link>
  <Link to="/faq">FAQ</Link>
  <Link to="/contact">Contact</Link>
  <Link to="/privacy">Privacy</Link>
  <Link to="/terms">Terms</Link>
  <Link to="/login">Log in</Link>
</nav>
          <span className="copy">© 2026 Portify. All rights reserved.</span>
        </div>
      </footer>
    </div>
  );
}