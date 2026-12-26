AMEER DAWOOD — SERVICES ALIGNMENT FINAL FIX

Replace these files:
- src/App.css
- src/sections/Hero.jsx
- src/components/SectionNavigation.jsx
- src/components/SectionNavigation.css

What this changes:
1. Services top padding is reduced to 24px on desktop so its content begins
   closer to the top, like the Projects section.
2. The sticky Services intro uses a 24px top offset.
3. Hero's centered arrow and the fixed arrow now use the same explicit
   viewport scroll calculation to align the target section's top edge.
4. No service content, cards, project content, or Dragon assets are changed.

Run:
  npm run build
  npm run dev

Then click Hero's center arrow and check whether Services aligns with Projects.
