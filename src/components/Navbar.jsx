import { Sun, Moon } from "lucide-react";

function Navbar({ darkMode, toggleTheme }) {
  return (
    <>
      <nav className="portfolio-nav w-100 my-0 mx-auto d-flex align-items-center justify-content-between gap-3">
        <a href="#home" className="nav-brand fw-bold">
          AMEER DAWOOD<span>.</span>
        </a>

        <button
          className="theme-toggle d-flex align-items-center border-0 bg-transparent fw-semibold"
          onClick={toggleTheme}
          aria-label={`Switch to ${darkMode ? "light" : "dark"} mode`}
        >
          <Sun size={16} />
          <span>LIGHT</span>
          <span className={`theme-switch d-flex align-items-center ${darkMode ? "active" : ""}`}>
            <span className="theme-switch-knob rounded-circle" />
          </span>
          <Moon size={16} />
          <span>DARK</span>
        </button>
      </nav>
    </>
  );
}

export default Navbar;
