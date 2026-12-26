import ProjectCard from "../components/ProjectCard";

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

function Projects() {
  return (
    <>
      <section className="projects-section w-100" id="projects" data-aos="fade-up">
        <div className="projects-header d-flex align-items-end justify-content-between gap-4">
          <div>
            <span className="section-label d-inline-flex align-items-center gap-2 fw-semibold text-uppercase">SELECTED WORK</span>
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

        <div className="projects-grid container-fluid px-0 my-0 mx-auto row g-4 align-items-start">
          {projects.map((project, index) => (
            <ProjectCard
              key={project.number}
              project={project}
              featured={index === 0}
              delay={index * 150}
            />
          ))}
        </div>

        <div className="projects-footer d-flex flex-column flex-sm-row align-items-start align-items-sm-center justify-content-between gap-3">
          <span>MORE PROJECTS. MORE POSSIBILITIES.</span>
          <span>04 SELECTED PROJECTS</span>
        </div>
      </section>
    </>
  );
}

export default Projects;
