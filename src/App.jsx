import { useEffect, useState } from "react";
import AOS from "aos";
import "aos/dist/aos.css";
import "./App.css";
import Hero from "./sections/Hero";
import Services from "./sections/Services";
import Projects from "./sections/Projects";
import WorkingProcess from "./sections/WorkingProcess";
import ProjectDiscussion from "./sections/ProjectDiscussion";
import FinalSection from "./sections/FinalSection";
import SectionNavigation from "./components/SectionNavigation";

function App() {
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    if (window.location.hash) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
    window.scrollTo(0, 0);
    AOS.init({ duration: 800, easing: "ease-out-cubic", once: true, offset: 80 });
    AOS.refreshHard();
  }, []);

  const toggleTheme = () => setDarkMode((previousMode) => !previousMode);

  return (
    <main className={`portfolio w-100 ${darkMode ? "theme-dark" : "theme-light"}`}>
      <Hero darkMode={darkMode} toggleTheme={toggleTheme} />
      <Services />
      <Projects />
      <WorkingProcess />
      <ProjectDiscussion />
      <FinalSection />
      <SectionNavigation />
    </main>
  );
}

export default App;
