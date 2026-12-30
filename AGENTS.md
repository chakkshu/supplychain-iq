# AGENTS.md

PROJECT: SupplyChain IQ, a React + Vite + Tailwind inventory decision app for a 20-branch supermarket chain. Frontend only for now, runs fully in the browser with mock data and in-browser forecasting.

STACK: React 18, Vite, Tailwind CSS, Recharts, PapaParse, React Router, Framer Motion, Vitest.

## CONVENTIONS

- Use functional components and hooks only.
- Keep business logic in src/lib/ as pure functions with no React imports, so it can be unit tested.
- Put all colors, fonts, and spacing in src/theme/tokens.js and reference them from Tailwind. Never hardcode hex colors in components.
- Numbers must use monospace font and include units.
- Keep state in React context. Do not use localStorage or sessionStorage.
- Every component file exports one default component. Use PascalCase file names.
- Respect prefers-reduced-motion for all animations.
- Meet WCAG AA contrast.

## DESIGN

Industrial control-room style. Charcoal backgrounds (#0F1216, #1A1F26, #242B34), safety orange (#FF6B1A) primary accent, amber (#FFB020) warnings, green (#2ECC71) OK, red (#E74C3C) critical. Condensed display font for headings, Inter for body, JetBrains Mono for data. Corner-bracket panels and blueprint grid backgrounds.

## WORKFLOW RULES

- Before editing, state the files you will change.
- After each step, run npm run build and npm test (when tests exist). Fix errors before finishing.
- Do not add dependencies without listing them and explaining why.
- Do not modify files outside the current step's scope unless required, and say so.
