import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import "./Site.css";

const LINKS = [
  ["/templates", "Templates"],
  ["/features", "Features"],
  ["/explore", "Explore"],
  ["/about", "About"],
  ["/faq", "FAQ"],
  ["/contact", "Contact"],
];

export default function SiteLayout() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const loggedIn = !!localStorage.getItem("token");
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    setMenu(false);
  }, [pathname]);

  return (
    <div className="st">
      <header className="st-nav">
        <div className="st-wrap st-nav-in">
          <Link to="/" className="st-logo">
            portify<span>.</span>
          </Link>

          <nav className={`st-links ${menu ? "open" : ""}`}>
            {LINKS.map(([to, label]) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) => (isActive ? "active" : "")}
              >
                {label}
              </NavLink>
            ))}
            <div className="st-actions">
              <button className="st-btn text" onClick={() => navigate("/login")}>
                Log in
              </button>
              <button
                className="st-btn primary"
                onClick={() => navigate(loggedIn ? "/dashboard" : "/signup")}
              >
                {loggedIn ? "Dashboard ↗" : "Get Started ↗"}
              </button>
            </div>
          </nav>

          <button
            className="st-burger"
            aria-label="Open menu"
            aria-expanded={menu}
            onClick={() => setMenu((m) => !m)}
          >
            <span /><span /><span />
          </button>
        </div>
      </header>

      <main className="st-main">
        <Outlet />
      </main>

      <footer className="st-footer">
        <div className="st-wrap st-footer-grid">
          <div>
            <Link to="/" className="st-logo">
              portify<span>.</span>
            </Link>
            <p>Make your first impression unforgettable.</p>
          </div>
          <div>
            <h4>Product</h4>
            <Link to="/templates">Templates</Link>
            <Link to="/features">Features</Link>
            <Link to="/explore">Explore</Link>
          </div>
          <div>
            <h4>Company</h4>
            <Link to="/about">About</Link>
            <Link to="/faq">FAQ</Link>
            <Link to="/contact">Contact</Link>
          </div>
          <div>
            <h4>Legal</h4>
            <Link to="/privacy">Privacy</Link>
            <Link to="/terms">Terms</Link>
          </div>
        </div>
        <div className="st-wrap st-copy">© 2026 Portify. All rights reserved.</div>
      </footer>
    </div>
  );
}