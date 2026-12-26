function ProjectDiscussion() {
  return (
    <>
      <section className="discussion-section d-flex flex-column justify-content-between" id="contact">
        <div className="discussion-content">
          <span className="discussion-label d-inline-block fw-bold">HAVE A PROJECT IN MIND?</span>

          <h2>
            LET'S CREATE
            <br />
            SOMETHING
            <br />
            GREAT<span>.</span>
          </h2>

          <p>
            Have an idea, a challenge or an exciting project? Let's discuss how we
            can bring it to life.
          </p>

          <a href="mailto:your-email@example.com" className="discussion-cta d-inline-flex align-items-center justify-content-between fw-bold">
            LET'S TALK
            <span>↗</span>
          </a>
        </div>

        <div className="discussion-footer d-flex flex-column flex-sm-row justify-content-between fw-semibold">
          <span>AMEER DAWOOD</span>
          <span>OPEN TO OPPORTUNITIES & COLLABORATIONS</span>
        </div>
      </section>
    </>
  );
}

export default ProjectDiscussion;
