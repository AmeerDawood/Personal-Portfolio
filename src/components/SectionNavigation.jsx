import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowDown, ArrowUp } from "lucide-react";
import "./SectionNavigation.css";

const SECTION_IDS = ["home", "services", "projects", "process", "contact", "footer"];

function SectionNavigation() {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    let frame = 0;

    const updateActiveSection = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        // Pick the section occupying the viewport's middle area. This avoids
        // switching arrows too early while the previous section is leaving.
        const marker = window.innerHeight * 0.5;
        let bestIndex = 0;
        let bestDistance = Number.POSITIVE_INFINITY;

        SECTION_IDS.forEach((id, index) => {
          const section = document.getElementById(id);
          if (!section) return;
          const rect = section.getBoundingClientRect();
          const distance = marker < rect.top
            ? rect.top - marker
            : marker > rect.bottom
              ? marker - rect.bottom
              : 0;
          if (distance < bestDistance) {
            bestDistance = distance;
            bestIndex = index;
          }
        });

        setActiveIndex((current) => current === bestIndex ? current : bestIndex);
      });
    };

    updateActiveSection();
    window.addEventListener("scroll", updateActiveSection, { passive: true });
    window.addEventListener("resize", updateActiveSection);
    window.addEventListener("load", updateActiveSection);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", updateActiveSection);
      window.removeEventListener("resize", updateActiveSection);
      window.removeEventListener("load", updateActiveSection);
    };
  }, []);

  const scrollToSection = (index) => {
    const target = document.getElementById(SECTION_IDS[index]);
    if (!target) return;

    const top = target.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top, behavior: "smooth" });
  };

  // Hero keeps its own centered arrow. The remaining sections use one simple
  // arrow at the bottom-right; the Dragon footer points back up.
  if (activeIndex === 0) return null;

  const isFooter = activeIndex === SECTION_IDS.length - 1;
  const navigation = (
    <nav className="fixed-section-navigation" aria-label="Section navigation">
      <button
        type="button"
        className="fixed-section-nav-arrow"
        aria-label={isFooter ? "Go to previous section" : "Go to next section"}
        onClick={() => scrollToSection(isFooter ? activeIndex - 1 : activeIndex + 1)}
      >
        {isFooter
          ? <ArrowUp size={19} strokeWidth={1.7} />
          : <ArrowDown size={19} strokeWidth={1.7} />}
      </button>
    </nav>
  );

  return createPortal(navigation, document.body);
}

export default SectionNavigation;
