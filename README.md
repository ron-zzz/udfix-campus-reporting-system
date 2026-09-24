# SafeSumbong — Frontend (Demo)

A frontend-only demo of **SafeSumbong: A Secure Multilingual Campus Concern Reporting and Intelligent Case-Triage System Using NLP and Anomaly Detection**, built for DLSU-D.

All data lives in your browser's `localStorage` — there's still no real database or user auth. The AI Assessment step, however, can now call a **real** AI model: a small Express API (`server.js`) sends the report text and photos to Google's **Gemini** API and returns a structured classification. This integration is adapted from [AnshiPandey/CivicAI](https://github.com/AnshiPandey/CivicAI), retargeted from CivicAI's general civic-issue schema to SafeSumbong's own campus categories, departments, and severities. If no Gemini API key is configured (or the request fails), the app automatically falls back to the original simulated/keyword-based assessment, so it still works out of the box with zero setup.

## Tech stack
- React 18 + Vite
- Tailwind CSS
- React Router DOM
- lucide-react (icons)
- Recharts (charts)
- Browser localStorage (mock persistence)
- Express + `@google/genai` (real AI assessment API, optional)

## Getting started

```bash
npm install
npm run dev
```

`npm run dev` starts **both** the Vite frontend (http://localhost:5173) and the AI Assessment API (http://localhost:3001) together, with Vite proxying `/api/*` requests to the API. To run them separately: `npm run client` and `npm run server`.

To build for production:
```bash
npm run build
npm run preview
```

### Enabling live AI assessment (optional)

1. Get a free key from [Google AI Studio](https://aistudio.google.com/app/apikey).
2. Copy `.env.example` to `.env` and set `GEMINI_API_KEY=your_key_here`.
3. Restart `npm run dev` (or `npm run server`). The Submit Report page will now show "AI Assessment (Gemini) · Live" instead of "Simulated AI Assessment · Demo mode" once you reach the AI Preview step.

Without a key, everything still works exactly as before, using the local simulated assessment.

## Demo login credentials

| Role       | Email                     | Password       |
|------------|----------------------------|----------------|
| Student    | student@dlsud.edu.ph       | student123     |
| Admin      | admin@dlsud.edu.ph         | admin123       |
| Facilities | facilities@dlsud.edu.ph    | facilities123  |

You can also register a new student account from the Register page, or use the role-switcher in the top-right account menu once logged in (demo convenience — no real auth).

## Completed pages
1. Landing Page (hero, features, how it works, security/privacy, FAQ, footer)
2. Login, Register, Forgot Password (show/hide password, validation, mock localStorage auth)
3. Student Dashboard
4. Submit Report (4-step form: details → location/options → AI preview → review & submit)
5. AI Assessment Preview (simulated category, severity, confidence, department, language, duplicate & anomaly flags)
6. Report Tracking (search + category/building/status/severity filters + sort + pagination)
7. Report Details (info, description, evidence, AI assessment, comments, status timeline)
8. Facilities Staff Dashboard (assigned/in-progress/completed stats, evidence modal, update-task modal, mark completed)
9. Admin Dashboard (stat cards, category/severity/building/monthly charts, critical reports, anomaly & duplicate alerts)
10. Case Management (table view, filters, manage modal: assign department/staff status, severity, resolve)
11. Analytics (buildings, categories, severity pie, monthly trend + trending issues list)
12. Notifications (filter, mark as read / mark all as read)
13. Profile & Settings (info, language, theme, notification toggles, change password, logout)
14. Help page and 404 page

## Notes
- `server.js` is a standalone Express app (not part of the Vite build) — it's only needed if you want live Gemini assessments; it's never required to run or demo the site.
- 12 seeded mock reports are included (`src/lib/mockData.js`), matching the buildings, categories, and IDs from the reference screenshots (SS-2026-001 through SS-2026-012), plus new reports get IDs like `SS-2026-013` as you submit them.
- Sidebar becomes a slide-in drawer on mobile/tablet; dashboard cards stack vertically on small screens.
- Language switcher (English / Filipino / Cebuano) affects a small set of interface labels as a demonstration of multilingual support — extend `src/context/LanguageContext.jsx`'s `STRINGS` table to add more translated strings.
- Theme switcher toggles a light/dark variant via a `light` class on `<html>` (see `src/index.css`).
