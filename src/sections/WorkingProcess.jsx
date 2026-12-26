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
    <>
      <section className="process-section" id="process">
        <div className="process-header">
          <span className="section-label d-inline-flex align-items-center gap-2 fw-semibold text-uppercase">HOW I WORK</span>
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

        <div className="process-grid row g-3">
          {workSteps.map((step) => (
            <article className="process-card col-12 col-sm-6 col-lg-3 d-flex flex-column" key={step.number}>
              <span className="process-number fw-semibold">{step.number}</span>
              <h3>{step.title}</h3>
              <p>{step.description}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}

export default WorkingProcess;
