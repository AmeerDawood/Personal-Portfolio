import { ArrowDown } from "lucide-react";
import Navbar from "../components/Navbar";

function Hero({ darkMode, toggleTheme }) {
  return (
    <>
      <section
        className={`hero-section position-relative d-flex flex-column ${darkMode ? "dark-mode" : ""}`}
        id="home"
      >
        <Navbar darkMode={darkMode} toggleTheme={toggleTheme} />

        <div
          className="hero-content position-relative w-100 my-0 mx-auto"
          data-aos="fade-up"
        >
          <div className="hero-intro position-absolute start-0 d-flex align-items-start gap-2">
            <span className="hero-line"></span>
            <p>
              SOFTWARE ENGINEER
              <br />
              AI & DATA DEVELOPER
            </p>
          </div>

          <div className="hero-description position-absolute">
            <p>
              Building intelligent digital experiences through software,
              automation and data.
            </p>
          </div>

          <h1 className="hero-title position-absolute start-0 w-100 fw-bold text-uppercase text-nowrap">
            AMEER DAWOOD<span>.</span>
          </h1>

          <div className="hero-bottom position-absolute start-0 w-100 d-flex align-items-center justify-content-between">
            <p>SCROLL TO EXPLORE</p>
            <a
              href="#services"
              className="hero-scroll-link"
              aria-label="Scroll to services"
              onClick={(event) => {
                event.preventDefault();
                const target = document.getElementById("services");
                if (target) {
                  const top = target.getBoundingClientRect().top + window.scrollY;
                  window.scrollTo({ top, behavior: "smooth" });
                }
              }}
            >
              <ArrowDown size={18} />
            </a>
            <p>PORTFOLIO © 2026</p>
          </div>
        </div>
      </section>
    </>
  );
}

export default Hero;
