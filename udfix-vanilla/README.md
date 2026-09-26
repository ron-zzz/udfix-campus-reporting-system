# UD-Fix — plain HTML / CSS / JS version

This is a rewrite of the front end using the "familiar" web stack — plain HTML, CSS, and
JavaScript (ES modules, no build step, no React/Vite/Tailwind) — instead of the previous
React/Vite project. **The AI damage-assessment system itself was left untouched**: the same
prompt, the same Gemini schema, and the same simulated fallback logic are still here, just
ported into a Python file instead of the old Node/Express one (Python backend is optional).

## Layout

```
index.html            entry point
css/style.css          one hand-written stylesheet (dark/light theme, cards, badges, forms, charts…)
js/
  data.js              static reference data + the simulated AI logic (ported from mockData.js)
  state.js             auth / reports / theme / language / toast state, backed by localStorage
  components.js        small reusable HTML-building helpers (badges, cards, modal, timeline…)
  charts.js            tiny dependency-free SVG bar/pie/line chart helpers
  aiClient.js           calls the Python backend for AI assessment, falls back to data.js's
                        simulateAssessment() if the backend/key isn't available
  pages.js              one render()/wire() pair per page (Landing, Login, Dashboard, Submit
                        Report, Report Tracking, Report Details, Facilities/Admin dashboards,
                        Case Management, Analytics, Notifications, Profile, Help, 404)
  router.js             tiny hash-based router + the authenticated app shell (sidebar/topbar)
server.py              optional Python (Flask) backend for /api/analyze-report
requirements.txt
.env.example
```

## Running it

**One command, like `npm run dev`:**

```bash
pip install -r requirements.txt
python server.py
```

Then open `http://localhost:3001`. This single Flask process serves `index.html`, `css/`,
and `js/` *and* the `/api/analyze-report` AI endpoint together — no second terminal, no
separate static server needed.

Without a `GEMINI_API_KEY` set, `/api/analyze-report` returns an error and the front end
automatically falls back to the built-in simulated assessment (`js/data.js`), so the app
still works immediately with zero configuration.

**To turn on the real Gemini AI:**

```bash
cp .env.example .env      # on Windows (PowerShell): copy .env.example .env
```

Open `.env` and paste your key into `GEMINI_API_KEY=`, save, then run `python server.py`
again.

**Front end only, no Python at all (simulated AI only):**
If you don't want to touch Python, you can instead just open `index.html` directly in a
browser, or serve the folder with any static file server, e.g. `python -m http.server 5500`.
The AI calls will simply fail and fall back to the simulated assessment.

## Demo accounts

| Role       | Email               | Password       |
|------------|---------------------|----------------|
| Student    | student@edu.ph      | student123     |
| Facilities | facilities@edu.ph   | facilities123  |
| Admin      | admin@edu.ph        | (see js/state.js `DEMO_ADMIN_PASSWORD`) |

The admin-only login screen (`#/admin-login`) uses a separate username/password pair defined
near the top of `js/state.js` (`DEMO_ADMIN_USERNAME` / `DEMO_ADMIN_PASSWORD`) — edit those
constants directly since there's no build step to inject environment variables into the
front end.

All data (users, reports, notifications, theme, language) is stored in the browser's
`localStorage`, exactly like the original demo — there's no real database.
