import { Link } from "react-router-dom";
import PageHead from "./PageHead";

const startLink = () => (localStorage.getItem("token") ? "/dashboard" : "/signup");
const startLabel = () =>
  localStorage.getItem("token") ? "Go to my dashboard" : "Create my portfolio";

function Cta({ title, text }) {
  return (
    <section className="st-cta">
      <h2>{title}</h2>
      <p>{text}</p>
      <Link to={startLink()} className="st-btn light">
        {startLabel()} ↗
      </Link>
    </section>
  );
}

/* ---------------- Features ---------------- */
const FEATURES = [
  { icon: "◧", title: "Six templates", text: "Developer, Designer, Minimal, Creative, Professional and Neon. Each has its own layout and personality." },
  { icon: "✎", title: "A simple editor", text: "Fill in a form with your skills, projects and links. No code needed." },
  { icon: "☾", title: "Light and dark mode", text: "Visitors can switch the theme on your portfolio with one tap." },
  { icon: "↗", title: "Your own link", text: "Choose an address like /p/your-name and share it anywhere." },
  { icon: "▭", title: "Works on every screen", text: "Layouts adapt to phones, tablets and desktops automatically." },
  { icon: "◉", title: "You control publishing", text: "Keep it private while you work, publish when ready, unpublish anytime." },
  { icon: "⬇", title: "Download as PDF", text: "Visitors can save your portfolio as a clean PDF with real, selectable text." },
  { icon: "🔗", title: "One-click sharing", text: "Copy your portfolio link from the top bar and send it to anyone." },
  { icon: "★", title: "Visitor ratings", text: "People can rate your portfolio from 1 to 5 stars, and the average is saved." },
];

export function FeaturesPage() {
  return (
    <div className="st-wrap st-page">
      <PageHead
        tag="Why Portify?"
        title="Everything you need. Nothing you don’t."
        sub="Portify gives you a polished portfolio without the tools, code or design work."
        doc="Features"
      />
      <div className="st-grid3">
        {FEATURES.map((f) => (
          <div className="st-card" key={f.title}>
            <span className="st-ic">{f.icon}</span>
            <h3>{f.title}</h3>
            <p>{f.text}</p>
          </div>
        ))}
      </div>
      <Cta title="Ready to give your work a better stage?" text="Build your portfolio in minutes and share it with the world." />
    </div>
  );
}

/* ---------------- About ---------------- */
export function AboutPage() {
  return (
    <div className="st-wrap st-page">
      <PageHead
        tag="About"
        title="Built to help people show their work."
        sub="Portify is a portfolio builder for students, developers, designers and creators who want a professional page without building a website."
      />

      <div className="st-grid3">
        <div className="st-card">
          <h3>Simple first</h3>
          <p>Enter your details once, pick a template, and publish. No design skills needed.</p>
        </div>
        <div className="st-card">
          <h3>Designed well</h3>
          <p>Every template is built to look professional on any screen, in light and dark mode.</p>
        </div>
        <div className="st-card">
          <h3>You stay in control</h3>
          <p>You decide what is public, what your address is, and when to take it down.</p>
        </div>
      </div>

      <section className="st-block">
        <h2>How Portify is built</h2>
        <p>
          Portify is a full-stack web app. The interface is built with React, the server runs on
          Node.js and Express, and portfolios are stored in MongoDB.
        </p>
        <ul className="st-tags big">
          <li>React</li>
          <li>Node.js</li>
          <li>Express</li>
          <li>MongoDB</li>
        </ul>
      </section>

      <Cta title="Start building today" text="Your portfolio is a few minutes away." />
    </div>
  );
}

/* ---------------- FAQ ---------------- */
const FAQ = [
  { q: "Do I need to know how to code?", a: "No. You fill in a form and pick a template. Portify builds the page for you." },
  { q: "Is Portify free?", a: "Portify is free to start. You can create and publish your portfolio at no cost." },
  { q: "Can I change my template later?", a: "Yes. Switch templates any time in your dashboard. Your content stays the same." },
  { q: "Can I choose my own link?", a: "Yes. You choose the address of your portfolio, for example /p/your-name." },
  { q: "Who can see my portfolio?", a: "Only you, until you turn on the public switch. Public portfolios can be opened by anyone with the link and are also listed on the Explore page." },
  { q: "Can I hide my portfolio again?", a: "Yes. Turn off the public switch and save, and your page goes private immediately." },
  { q: "How do I save my portfolio as a PDF?", a: "Open your portfolio and click Download PDF. In the print window that opens, choose Save as PDF as the destination." },
  { q: "Can visitors rate my portfolio?", a: "Yes. After downloading the PDF, visitors are asked to give a 1 to 5 star rating. Each browser can rate once." },
];

export function FaqPage() {
  return (
    <div className="st-wrap st-page st-narrow">
      <PageHead tag="FAQ" title="Good to know." sub="Quick answers to common questions." doc="FAQ" />
      <div className="st-faq">
        {FAQ.map((f) => (
          <details key={f.q}>
            <summary>{f.q}</summary>
            <p>{f.a}</p>
          </details>
        ))}
      </div>
      <p className="st-note">
        Still have a question? <Link to="/contact">Contact us</Link>.
      </p>
    </div>
  );
}

/* ---------------- Privacy and Terms ---------------- */
/* This is starter text. Have it reviewed before launching to real users. */
function Legal({ title, doc, children }) {
  return (
    <div className="st-wrap st-page st-narrow">
      <PageHead tag="Legal" title={title} sub="Last updated: 27 November 2026" doc={doc} />
      <div className="st-prose">{children}</div>
    </div>
  );
}

export function PrivacyPage() {
  return (
    <Legal title="Privacy Policy" doc="Privacy">
      <h2>What we collect</h2>
      <p>
        When you create an account we store your name, email address and a protected (hashed)
        version of your password. We also store the portfolio content you enter, ratings left on
        your portfolio, and messages sent through our contact form.
      </p>

      <h2>What is public</h2>
      <p>
        A portfolio is private until you turn on the public switch. Public portfolios can be opened
        by anyone with the link and are listed on the Explore page. You can make a portfolio private
        again at any time.
      </p>
            <h2>Messages from visitors</h2>
      <p>
        If your portfolio accepts messages, the name, email address and message a visitor types are
        stored and shown only to you in your Inbox. You can turn this off at any time in your
        dashboard, and delete any message you receive.
      </p>
            <p>
        If email notifications are on, we also email a short excerpt of each new message, with the
        sender's name and email address, to your verified account address. You can turn this off
        at the top of your Inbox.
      </p>
            <h2>AI writing helper</h2>
      <p>
        If you use the AI writing helper, the text you ask it to improve, plus the details you choose
        to include (such as your name, job title and skills), are sent to Google's Gemini service to
        generate a suggestion. It only runs when you click the button. Always check a suggestion
        before you publish it.
      </p>
            <h2>Administrators</h2>
      <p>
        Site administrators can see account details (name, email address and sign-in method) and
        basic statistics about portfolios, and they can take down portfolios that break the Terms.
        They cannot read the messages in your private Inbox.
      </p>
            <h2>Visits and clicks</h2>
      <p>
        Portfolio owners can see simple counts: how many times their page was opened and which links,
        projects and downloads were clicked. These counts are not linked to names, email addresses or
        IP addresses.
      </p>

      <h2>In your browser</h2>
      <p>
        Portify saves a few small items in your browser: your login token, your theme choice, and a
        note that you have rated a portfolio. We do not use advertising trackers.
      </p>

      <h2>Your choices</h2>
      <p>
                You can edit or unpublish your portfolio whenever you like. You can delete your account at any
        time in Settings, which removes your profile, portfolio and messages. Images you uploaded may
        stay in our image storage for a while after deletion. For anything else, use the{" "}
        <Link to="/contact">contact page</Link>.
      </p>
    </Legal>
  );
}

export function TermsPage() {
  return (
    <Legal title="Terms of Use" doc="Terms">
      <h2>Using Portify</h2>
      <p>
        You agree to give accurate information and to keep your password safe. You are responsible
        for activity on your account.
      </p>

      <h2>Your content</h2>
      <p>
        You own the content you add to your portfolio. By publishing it, you allow Portify to
        display it on your portfolio page and, if it is public, on the Explore page. Do not publish
        anything illegal, hateful, misleading, or that you do not have the right to share.
      </p>

      <h2>Acceptable use</h2>
      <p>
        Do not misuse Portify. That includes spam, automated scraping, or trying to break or bypass
        the security of the service.
      </p>

      <h2>Availability</h2>
      <p>
        Portify is provided as is, and features may change over time. We may remove content that
        breaks these terms.
      </p>

      <h2>Contact</h2>
      <p>
        Questions about these terms? Reach us through the <Link to="/contact">contact page</Link>.
      </p>
    </Legal>
  );
}

/* ---------------- 404 ---------------- */
export function NotFoundPage() {
  return (
    <div className="st-wrap st-page st-center">
      <PageHead title="Page not found" doc="Not found" />
      <p className="st-big404">404</p>
      <p className="st-note">The page you are looking for does not exist or has moved.</p>
      <div className="st-row">
        <Link to="/" className="st-btn primary">Back to home</Link>
        <Link to="/explore" className="st-btn ghost">Explore portfolios</Link>
      </div>
    </div>
  );
}