import { ArrowUpRight } from "lucide-react";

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
    <>
      <section className="services-section w-100" id="services">
        <div
          className="services-layout container-fluid px-0 my-0 mx-auto row g-4 g-lg-5 align-items-start"
          data-aos="fade-right"
          data-aos-duration="900"
        >
          <div className="services-intro col-12 col-lg-5">
            <span className="section-label d-inline-flex align-items-center gap-2 fw-semibold text-uppercase">
              WHAT I DO
            </span>
            <h2>Supercharge Your Success With My Powerful Services</h2>
            <p>
              I develop intelligent digital solutions that combine software
              engineering, AI and data to solve practical business challenges.
            </p>
            <a
              href="#contact"
              className="services-cta d-inline-flex align-items-center gap-2 fw-semibold"
            >
              LET'S DISCUSS A PROJECT
              <ArrowUpRight size={16} />
            </a>
          </div>

          <div className="services-list col-12 col-lg-7 d-flex flex-column gap-3">
            {services.map((service, index) => (
              <article
                className="service-card w-100"
                key={service.number}
                data-aos="fade-up"
                data-aos-duration="900"
                data-aos-delay={index * 150}
              >
                <div className="service-card-heading d-flex align-items-baseline">
                  <span>{service.number}.</span>
                  <h3>{service.title}</h3>
                </div>
                <p>{service.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

export default Services;
