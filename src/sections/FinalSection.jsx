import DragonScene from "../components/Dragon";

function FinalSection() {
  return (
    <>
      <footer className="final-section position-relative overflow-hidden d-flex flex-column justify-content-between" id="footer">
        <div className="final-top d-flex flex-column flex-sm-row align-items-start align-items-sm-center justify-content-between gap-3">
          <span className="final-label">THANK YOU FOR VISITING</span>
          <span className="final-index">AMEER DAWOOD / PORTFOLIO 2026</span>
        </div>

        <div className="final-main position-relative d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between gap-4">
          <h2>
            LET'S BUILD
            <br />
            WHAT'S NEXT<span>.</span>
          </h2>

          <div className="final-visual position-relative flex-shrink-0 d-flex align-items-center justify-content-center">
            <DragonScene />
            <span className="final-visual-caption position-absolute">SOFTWARE • AI • DATA</span>
          </div>
        </div>

        <div className="final-links d-flex flex-wrap gap-4">
          <a
            href="https://github.com/AmeerDawood"
            target="_blank"
            rel="noreferrer"
          >
            GITHUB ↗
          </a>
          <a href="https://www.linkedin.com/" target="_blank" rel="noreferrer">
            LINKEDIN ↗
          </a>
          <a href="mailto:your-email@example.com">EMAIL ↗</a>
        </div>

        <div className="final-bottom d-flex flex-column flex-sm-row flex-wrap align-items-start align-items-sm-center justify-content-between gap-3">
          <span>AMEER DAWOOD © 2026</span>
          <a href="#home">BACK TO TOP ↑</a>
          <span>DESIGNED & DEVELOPED WITH PURPOSE.</span>
        </div>
      </footer>
    </>
  );
}

export default FinalSection;
