function ProjectCard({ project, featured = false, delay = 0 }) {
  return (
    <article
      className={`project-card col-12 col-md-6 overflow-hidden ${featured ? "featured-project" : ""}`}
      data-aos="fade-up"
      data-aos-delay={delay}
    >
      <div className={`project-visual position-relative overflow-hidden d-flex align-items-center justify-content-center ${project.visual}`}>
        <span className="project-visual-number position-absolute fw-semibold">{project.number}</span>
        <div className="project-visual-title fw-bold text-center text-uppercase">
          {project.name}
          <span>.</span>
        </div>
        <span className="project-visual-caption position-absolute">{project.category}</span>
      </div>

      <div className="project-details">
        <div className="project-details-heading d-flex align-items-start justify-content-between">
          <div>
            <span className="project-category d-block">{project.category}</span>
            <h3>{project.name}</h3>
          </div>
          <span className="project-number">{project.number}</span>
        </div>

        <p>{project.description}</p>

        <div className="project-technologies d-flex flex-wrap">
          {project.technologies.map((technology) => (
            <span key={technology}>{technology}</span>
          ))}
        </div>
      </div>
    </article>
  );
}

export default ProjectCard;
