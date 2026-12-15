import { useEffect, useState } from "react";
import AOS from "aos";
import "aos/dist/aos.css";
import { Sun, Moon, ArrowDown, ArrowUpRight } from "lucide-react";
import "./App.css";

function Navbar({ darkMode, toggleTheme }) {
  return (
    <nav className="portfolio-nav">
      <a href="#home" className="nav-brand">
        AMEER DAWOOD<span>.</span>
      </a>

      <button
        className="theme-toggle"
        onClick={toggleTheme}
        aria-label={`Switch to ${darkMode ? "light" : "dark"} mode`}
      >
        <Sun size={16} />
        <span>LIGHT</span>
        <span className={`theme-switch ${darkMode ? "active" : ""}`}>
          <span className="theme-switch-knob" />
        </span>
        <Moon size={16} />
        <span>DARK</span>
      </button>
    </nav>
  );
}

function Hero({ darkMode, toggleTheme }) {
  return (
    <section
      className={`hero-section ${darkMode ? "dark-mode" : ""}`}
      id="home"
    >
      <Navbar darkMode={darkMode} toggleTheme={toggleTheme} />

      <div className="hero-content" data-aos="fade-up">
        <div className="hero-intro">
          <span className="hero-line"></span>
          <p>
            SOFTWARE ENGINEER
            <br />
            AI & DATA DEVELOPER
          </p>
        </div>

        <div className="hero-description">
          <p>
            Building intelligent digital experiences through software,
            automation and data.
          </p>
        </div>

        <h1 className="hero-title">
          AMEER DAWOOD<span>.</span>
        </h1>

        <div className="hero-bottom">
          <p>SCROLL TO EXPLORE</p>
          <ArrowDown size={18} />
          <p>PORTFOLIO © 2026</p>
        </div>
      </div>
    </section>
  );
}

const services = [
  {
    number: "01",
    title: "Software Development",
    description:
      "Developing modern, scalable and reliable software applications using clean architecture, efficient programming practices and modern technologies.",
  },
  {
    number: "02",
    title: "AI & Automation",
    description:
      "Building intelligent AI-powered applications, conversational systems and automated workflows that solve real-world business problems.",
  },
  {
    number: "03",
    title: "Data Engineering",
    description:
      "Designing data processing workflows, extracting valuable information and building reliable data pipelines for meaningful insights.",
  },
  {
    number: "04",
    title: "Web Scraping & Integration",
    description:
      "Automating data collection, integrating APIs and developing solutions that connect different systems efficiently.",
  },
];

function Services() {
  return (
    <section className="services-section" id="services" data-aos="fade-up">
      <div className="services-layout">
        <div className="services-intro">
          <span className="section-label">WHAT I DO</span>
          <h2>Supercharge Your Success With My Powerful Services</h2>
          <p>
            I develop intelligent digital solutions that combine software
            engineering, AI and data to solve practical business challenges.
          </p>
          <a href="#contact" className="services-cta">
            LET'S DISCUSS A PROJECT
            <ArrowUpRight size={16} />
          </a>
        </div>

        <div className="services-list">
          {services.map((service) => (
            <article className="service-card" key={service.number}>
              <div className="service-card-heading">
                <span>{service.number}.</span>
                <h3>{service.title}</h3>
              </div>
              <p>{service.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

const projects = [
  {
    number: "01",
    name: "CarePoint",
    category: "AI & HEALTHCARE",
    description:
      "An AI-powered hospital receptionist designed to support patients with appointments, doctor information and hospital assistance.",
    technologies: ["React", "Flask", "MongoDB", "Grok API"],
    visual: "carepoint",
  },
  {
    number: "02",
    name: "AI CSV Data Analyzer",
    category: "DATA ANALYTICS",
    description:
      "An intelligent data analysis application that processes CSV files and identifies anomalies using machine learning.",
    technologies: ["Python", "Pandas", "Scikit-learn", "React"],
    visual: "csv-analyzer",
  },
  {
    number: "03",
    name: "TozCall Scraper",
    category: "DATA AUTOMATION",
    description:
      "An automation solution for extracting customer MRC, address and payment gateway information.",
    technologies: ["Python", "Playwright", "Automation"],
    visual: "tozcall",
  },
  {
    number: "04",
    name: "StudyHub",
    category: "FINAL YEAR PROJECT",
    description:
      "A software engineering final year project. More project details will be added.",
    technologies: ["Project technologies to be confirmed"],
    visual: "studyhub",
  },
];

function ProjectCard({ project, featured = false, delay = 0 }) {
  return (
    <article
      className={`project-card ${featured ? "featured-project" : ""}`}
      data-aos="fade-up"
      data-aos-delay={delay}
    >
      <div className={`project-visual ${project.visual}`}>
        <span className="project-visual-number">{project.number}</span>
        <div className="project-visual-title">
          {project.name}
          <span>.</span>
        </div>
        <span className="project-visual-caption">{project.category}</span>
      </div>

      <div className="project-details">
        <div className="project-details-heading">
          <div>
            <span className="project-category">{project.category}</span>
            <h3>{project.name}</h3>
          </div>
          <span className="project-number">{project.number}</span>
        </div>

        <p>{project.description}</p>

        <div className="project-technologies">
          {project.technologies.map((technology) => (
            <span key={technology}>{technology}</span>
          ))}
        </div>
      </div>
    </article>
  );
}

function Projects() {
  return (
    <section className="projects-section" id="projects" data-aos="fade-up">
      <div className="projects-header">
        <div>
          <span className="section-label">SELECTED WORK</span>
          <h2>
            Ideas Into
            <br />
            <span>Reality.</span>
          </h2>
        </div>

        <p>
          A selection of projects where software engineering, intelligent
          systems and creative problem-solving come together.
        </p>
      </div>

      <div className="projects-grid">
        {projects.map((project, index) => (
          <ProjectCard
            key={project.number}
            project={project}
            featured={index === 0}
            delay={index * 150}
          />
        ))}
      </div>

      <div className="projects-footer">
        <span>MORE PROJECTS. MORE POSSIBILITIES.</span>
        <span>04 SELECTED PROJECTS</span>
      </div>
    </section>
  );
}

const workSteps = [
  {
    number: "01",
    title: "Discover",
    description:
      "Understanding the problem, requirements and goals before starting development.",
  },
  {
    number: "02",
    title: "Plan",
    description:
      "Defining the solution, selecting suitable technologies and structuring the workflow.",
  },
  {
    number: "03",
    title: "Develop",
    description:
      "Building the solution through clean code, thoughtful implementation and iteration.",
  },
  {
    number: "04",
    title: "Deliver",
    description:
      "Testing the solution, refining the details and preparing it for delivery.",
  },
];

function WorkingProcess() {
  return (
    <section className="process-section" id="process">
      <div className="process-header">
        <span className="section-label">HOW I WORK</span>
        <h2>
          From Concept
          <br />
          <span>To Creation.</span>
        </h2>
        <p>
          A structured approach to turning ideas and requirements into practical
          digital solutions.
        </p>
      </div>

      <div className="process-grid">
        {workSteps.map((step) => (
          <article className="process-card" key={step.number}>
            <span className="process-number">{step.number}</span>
            <h3>{step.title}</h3>
            <p>{step.description}</p>
          </article>
        ))}
      </div>
    </section>
  );
}


function ProjectDiscussion() {
  return (
    <section className="discussion-section" id="contact">
      <div className="discussion-content">
        <span className="discussion-label">HAVE A PROJECT IN MIND?</span>

        <h2>
          LET'S CREATE
          <br />
          SOMETHING
          <br />
          GREAT<span>.</span>
        </h2>

        <p>
          Have an idea, a challenge or an exciting project?
          Let's discuss how we can bring it to life.
        </p>

        <a href="mailto:your-email@example.com" className="discussion-cta">
          LET'S TALK
          <span>↗</span>
        </a>
      </div>

      <div className="discussion-footer">
        <span>AMEER DAWOOD</span>
        <span>OPEN TO OPPORTUNITIES & COLLABORATIONS</span>
      </div>
    </section>
  );
}


function FinalSection() {
  return (
    <footer className="final-section" id="footer">
      <div className="final-top">
        <span className="final-label">THANK YOU FOR VISITING</span>
        <span className="final-index">AMEER DAWOOD / PORTFOLIO 2026</span>
      </div>

      <div className="final-main">
        <h2>
          LET'S BUILD
          <br />
          WHAT'S NEXT<span>.</span>
        </h2>

        <div className="final-visual">
          <div className="final-visual-glow"></div>
          <div className="final-visual-object">
            <span>AD</span>
          </div>
          <span className="final-visual-caption">
            SOFTWARE • AI • DATA
          </span>
        </div>
      </div>

      <div className="final-links">
        <a href="https://github.com/AmeerDawood" target="_blank" rel="noreferrer">
          GITHUB ↗
        </a>
        <a href="https://www.linkedin.com/" target="_blank" rel="noreferrer">
          LINKEDIN ↗
        </a>
        <a href="mailto:your-email@example.com">
          EMAIL ↗
        </a>
      </div>

      <div className="final-bottom">
        <span>AMEER DAWOOD © 2026</span>
        <a href="#home">BACK TO TOP ↑</a>
        <span>DESIGNED & DEVELOPED WITH PURPOSE.</span>
      </div>
    </footer>
  );
}


function App() {
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    // Remove a leftover section hash so the page starts at the top.
    if (window.location.hash) {
      window.history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search,
      );
    }

    window.scrollTo(0, 0);

    AOS.init({
      duration: 800,
      easing: "ease-out-cubic",
      once: true,
      offset: 80,
      startEvent: "DOMContentLoaded",
    });

    AOS.refreshHard();
  }, []);

  const toggleTheme = () => {
    setDarkMode((previousMode) => !previousMode);
  };

  return (
    <main className={`portfolio ${darkMode ? "theme-dark" : "theme-light"}`}>
      <Hero darkMode={darkMode} toggleTheme={toggleTheme} />
      <Services />
      <Projects />
      <WorkingProcess />
      <ProjectDiscussion />
      <FinalSection />
    </main>
  );
}

export default App;
