# UD-Fix — Project Documentation

UD-Fix is a web app for reporting campus facility issues at De La Salle University–Dasmariñas (DLSU-D) and
sorting them with AI assistance. Students report problems such as broken lights, leaks or damaged equipment,
optionally with photos. A trained text model suggests the report's category and severity, an optional photo
check by Google Gemini supports or questions that severity, and Facilities Management Office (FMO) staff
follow each report from review to repair.

The code also uses the name **SafeSumbong**: it's the npm package name and the README title, and report IDs
start with `SS-` (for example `SS-2026-000123`). The repository is `sumbong-kita`.

## Contents

1. [Features](#1-features)
2. [Architecture](#2-architecture)
3. [Tech stack](#3-tech-stack)
4. [Project structure](#4-project-structure)
5. [Getting started](#5-getting-started)
6. [Configuration](#6-configuration)
7. [Pages and routes](#7-pages-and-routes)
8. [Report workflow](#8-report-workflow)
9. [AI assessment](#9-ai-assessment)
10. [API reference](#10-api-reference)
11. [Database](#11-database)
12. [Security and permissions](#12-security-and-permissions)
13. [Training the NLP model](#13-training-the-nlp-model)
14. [Common changes](#14-common-changes)
15. [Troubleshooting](#15-troubleshooting)
16. [Known limitations](#16-known-limitations)
17. [Deployment notes](#17-deployment-notes)
18. [Diagrams](#18-diagrams)

---

## 1. Features

There are two roles: **student** and **admin**. Admins are the FMO staff (shown as "FMO Admin"), so they
both review reports and carry out repairs.

Everyone else has a label, **Student**, **Faculty** or **Staff**, set when an admin adds the account or
picked once at first sign-in. The label is only shown
(on their profile, and to admins next to their reports, unless the report is anonymous). All three have the
`student` role and exactly the same access. "Students" below means any of them.

### Students

- Sign in with their DLSU-D Microsoft account (`@dlsud.edu.ph`). There are no passwords and no
  registration: an admin adds each account (see [Microsoft sign-in](#microsoft-sign-in)).
- Submit a report in four steps: details → location and options → AI preview → review and submit.
- Attach up to 4 photos (JPG or PNG). Photos of any size are accepted; they are resized automatically.
- Report anonymously, which hides their name in the app.
- Track their own reports with search, filters, sorting and pagination. Each report card has a small
  progress tracker (Under Review → In Progress → Resolved).
- On phones, use a **bottom tab bar** (Home, My reports, a raised **Report** button, Alerts with an unread dot,
  and Profile) instead of opening the menu for every page.
- Open a report to see its description, photos, AI assessment, comments and status history.
- Comment on their own reports.
- Delete their own report while it is still Under Review or In Progress.
- Receive notifications and choose which kinds they get.
- See a **"Being verified"** badge and notice when staff will double-check the AI's suggestion for one of
  their reports, with a shortcut to add details in the comments.
- Change language (English or Filipino) and theme (light or dark) on the Profile page.

### Admins (FMO staff)

- **Admin dashboard:** summary cards (including a **Needs review** count), charts (by category, severity,
  location and month), critical reports, and alerts for reports that need review or may be duplicates.
- **Reports that need review stand out** until they're resolved: a count next to Case Management in the
  sidebar, and an amber marker with the main reason on each card or row in All Reports and Case Management.
  They stay in the list's normal order.
- **All reports:** every report, with the same filters students have.
- **Case Management** (the one admin work page; the old Repair Queue was merged into it):
  - summary cards for active, in-progress and completed reports and the average repair time;
  - **Active / Completed / All** tabs, opening on Active with Severe reports first, plus the full filters;
  - a table on laptops and cards on phones and tablets;
  - per report: Manage (status, severity, note posted as a comment), Resolve with repair photos, view photos,
    and Delete (Under Review only);
  - on a report's page, the Manage panel stays in view while scrolling.
- **Analytics:** an **AI review** section (reports waiting for review, split into Under Review and In Progress;
  how many reports were flagged overall and what share that is; how many flagged reports were resolved; why
  reports were flagged; pending reviews by severity), then most-reported zones and categories, severity
  distribution, and monthly and category trends.
- Delete a report that is still Under Review. The reporter is notified, with an optional reason.
- Get an urgent notification whenever a report is rated Severe (can be turned off).

### Everyone

- Comments, notifications and report cards show relative times ("2 hours ago"), with the exact date and time
  on hover; the status timeline shows when each stage was reached.
- Form fields have clearly visible edges (at least 3:1 contrast in light and dark mode).
- Pages show grey placeholder shapes while data loads instead of a spinner, so nothing jumps when it arrives.

---

## 2. Architecture

```
 Browser: React app (Vite)
   │
   │  Supabase JS client: sign-in, reports, comments, notifications, photos
   ├──────────────────────────────────────────────► Supabase
   │                                                  • Auth (accounts)
   │                                                  • Postgres + row-level security
   │                                                  • Storage bucket "report-evidence" (private)
   │
   │  POST /api/analyze-report   (Vite forwards /api to port 3001 during development)
   └──────────────────────────────────────────────► AI Assessment API — server.js (Express, port 3001)
                                                      ├─► NLP service — ml-service/app.py (Flask, port 8000)
                                                      │     loads ml-service/models/sumbong_nlp_model.joblib
                                                      └─► Google Gemini (optional, photos only)
```

- **The browser talks to Supabase directly** for all data. Postgres decides what each user may read or
  change (see [Security and permissions](#12-security-and-permissions)); the route guards in the app only
  control navigation.
- **The AI Assessment API has no database access.** It returns an assessment to the browser, and the browser
  saves it with the report.
- **The NLP service** runs the trained text model. The API calls it for every assessment.
- **Gemini** only sees the photos, never the report text, and is only called when photos are attached and an
  API key is set.

`npm run dev` starts the frontend, the API and the NLP service together.

---

## 3. Tech stack

| Area | Technology |
|---|---|
| Frontend | React 18, Vite 8 (`@vitejs/plugin-react` 6), React Router 7 |
| Styling | Tailwind CSS 3, light and dark themes defined in `src/index.css` |
| Animation | Motion (`motion/react`) with shared presets in `src/lib/transitions.js`. GSAP is installed and set up in `src/lib/gsap.js`, but no page uses it yet. |
| Charts and icons | Recharts, lucide-react |
| Accounts and data | Supabase Auth, Postgres with row-level security, Supabase Storage |
| AI Assessment API | Node.js, Express 4, `@google/genai` (Gemini 2.5 Flash) |
| NLP service | Python 3.10, Flask 3, scikit-learn 1.6.1, NumPy, SciPy, joblib |
| Model training | Jupyter notebook (`mock_model_calibrated.ipynb`), designed for Google Colab |

Required versions: **Node.js 20.19+ or 22.12+** (required by the Vite React plugin; development uses
Node 24) and **Python 3.10**.

---

## 4. Project structure

```
sumbong-kita/
├── index.html                  Vite entry page (browser title "UD-Fix | Campus Reporting")
├── server.js                   AI Assessment API (Express)
├── api/index.js                Vercel entry point for the API (imports server.js)
├── vercel.json                 Vercel routing: /api/* to the API, everything else to index.html
├── render.yaml                 Render Blueprint for the NLP service
├── vite.config.js              React plugin, and /api forwarding to port 3001
├── tailwind.config.js, postcss.config.js
├── package.json                npm scripts and dependencies
├── .env.example                Template for .env and .env.local
├── src/
│   ├── main.jsx, App.jsx       App start-up and all routes
│   ├── index.css               Tailwind layers and theme colors
│   ├── pages/                  One file per screen (see Pages and routes)
│   ├── components/             Shared UI: form fields, badges, modals, photo uploader, layout, charts
│   ├── context/                App-wide state (see below)
│   └── lib/                    Helpers (see below)
├── ml-service/
│   ├── app.py                  NLP inference service (Flask)
│   ├── start.js                Starts app.py with ml-service/.venv (used by npm run dev / nlp)
│   ├── requirements.txt        Python packages for the service
│   └── models/                 The trained model file
├── supabase/migrations/        Database changes, applied in timestamp order
├── docs/                       This document and the use-case diagrams (PlantUML)
├── out/docs/                   Rendered PNG images of the use-case diagrams
├── mock_model_calibrated.ipynb Notebook that trains and exports the NLP model
├── udfix_reports_dataset_2000_with_zone.csv   Training dataset
└── udfix-vanilla/              A separate plain HTML/CSS/JS version of the front end. Not used by the main app.
```

### `src/context/`

| File | Responsibility |
|---|---|
| `AuthContext.jsx` | Session, profile and role; Microsoft sign-in, sign-out and the one-time label choice; notification settings |
| `ReportsContext.jsx` | Loads reports and notifications; submits reports, uploads photos, runs the duplicate and reused-photo checks, updates status and severity, comments, deletes |
| `LanguageContext.jsx` | English and Filipino text (`STRINGS`), plus the wording of review reasons and photo-check results |
| `ThemeContext.jsx` | Light and dark theme |
| `ToastContext.jsx` | Pop-up messages |

### `src/lib/`

| File | Responsibility |
|---|---|
| `supabase.js` | Creates the Supabase client from the `VITE_SUPABASE_*` variables |
| `aiClient.js` | Sends a report and its photos to `/api/analyze-report` |
| `imageProcessing.js` | Resizes photos in the browser and computes photo fingerprints |
| `mockData.js` | Reference lists: categories, severities, statuses and badge colors. `server.js` also imports from it. The demo report data and `BUILDINGS` list in this file are no longer used. |
| `roles.js` | Role-based paths, and the rule for when admins may delete a report |
| `reportFilters.js`, `reportStats.js` | Filtering for report lists; counts and trends for charts |
| `storage.js` | Saves theme, language and unfinished report drafts in the browser |
| `transitions.js`, `gsap.js` | Animation presets (Motion) and GSAP setup |
| `format.js`, `useDismiss.js`, `useSignOut.js` | Small helpers |

---

## 5. Getting started

These commands are for Windows PowerShell, run from the repository folder.

### 1. Install the JavaScript packages

```powershell
npm install
```

### 2. Set up the Python environment for the NLP service

```powershell
py -3.10 -m venv ml-service\.venv
ml-service\.venv\Scripts\python -m pip install -r ml-service\requirements.txt
```

You don't need to activate this environment. `npm run dev` finds `ml-service/.venv` and uses it automatically.

### 3. Add the trained model

The model file is committed at `ml-service/models/sumbong_nlp_model.joblib` (the repository is private), so
it's there after cloning. To replace it, train a new one (see [Training the NLP model](#13-training-the-nlp-model)).

### 4. Create the environment files

Copy `.env.example` to `.env` and to `.env.local`, then fill them in (see [Configuration](#6-configuration)).
At minimum, `.env.local` needs `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.

### 5. Set up the database

```powershell
npx supabase login
npx supabase link --project-ref <your-project-ref>
npx supabase db push --remote
```

`db push` applies only the migrations the project doesn't have yet. Run it again whenever you pull new
migrations. To see what's applied, run `npx supabase migration list --remote`.

In the Supabase dashboard, go to **Authentication → URL Configuration**. Set the Site URL to
`http://localhost:5173` and add `http://localhost:5173/**` to the allowed redirect URLs. Microsoft sign-in
returns to `/auth/callback`, which this covers.

Then set up Microsoft sign-in, the only way to sign in (see [Microsoft sign-in](#microsoft-sign-in)).

### 6. Run the app

```powershell
npm run dev
```

Open <http://localhost:5173>. To check the backend, open <http://localhost:3001/api/health>. It should show
`"nlpModelLoaded": true`.

The NLP service is started by `ml-service/start.js`, which uses `ml-service/.venv` when it exists. If it
doesn't, it warns and falls back to the system Python, which usually lacks the model's packages.

### 7. Create an admin account

Add the account (see [Adding accounts](#adding-accounts)), then run this in the Supabase SQL Editor:

```sql
update public.profiles
set role = 'admin'
where id = (select id from auth.users where email = 'admin@your-school.edu');
```

Admins sign in at `/admin/login`.

To correct someone's Student / Faculty / Staff label (it doesn't change their access):

```sql
update public.profiles
set affiliation = 'faculty' -- or 'student' or 'staff'
where id = (select id from auth.users where email = 'name@your-school.edu');
```

Reports already submitted keep the label the reporter had at the time.

### npm scripts

| Command | What it does |
|---|---|
| `npm run dev` | Starts the frontend (5173), AI Assessment API (3001) and NLP service (8000) together |
| `npm run client` | Frontend only |
| `npm run server` | AI Assessment API only |
| `npm run nlp` | NLP service only (uses `ml-service/.venv` when it exists) |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serves the production build locally |

---

## 6. Configuration

| Variable | Where to set it | Used by | Required | Purpose |
|---|---|---|---|---|
| `VITE_SUPABASE_URL` | `.env.local` | Frontend | Yes | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | `.env.local` | Frontend | Yes | Supabase publishable (anon) key. Never use the `service_role` key here. |
| `GEMINI_API_KEY` | `.env` | `server.js` | No | Turns on the photo check. Get a key from Google AI Studio. |
| `NLP_SERVICE_URL` | `.env` | `server.js` | No | Address of the NLP service. Default `http://127.0.0.1:8000`. |
| `PORT` | `.env` | `server.js` | No | API port. Default `3001`. |
| `NLP_MODEL_PATH` | Terminal environment | `ml-service/app.py` | No | Model file location. Default `ml-service/models/sumbong_nlp_model.joblib`. |
| `NLP_PORT` | Terminal environment | `ml-service/app.py` | No | NLP service port. Default `8000`. |
| `NLP_API_KEY` | Vercel and Render (deployment only) | `server.js`, `ml-service/app.py` | No | Shared secret. When set on the NLP service, `/predict` requires the same value in the `X-NLP-Key` header, which `server.js` sends. Leave unset locally. |
| `NLP_TIMEOUT_MS` | Vercel (deployment only) | `server.js` | No | How long the API waits for the NLP service. Default `5000`; use `45000` with Render's free tier. |

- `server.js` reads `.env`. Vite reads `.env` and `.env.local`, but only passes variables that start with
  `VITE_` to the browser.
- **`ml-service/app.py` does not read `.env`.** Set `NLP_MODEL_PATH` or `NLP_PORT` in the terminal before
  starting, for example `$env:NLP_PORT = '8001'`. If you change the port, change `NLP_SERVICE_URL` to match.
- `.env` and `.env.local` are ignored by Git. Never commit keys.
- If you change environment files, restart `npm run dev`.

---

## 7. Pages and routes

| Path | Page | Who can open it |
|---|---|---|
| `/` | Landing page | Everyone |
| `/login` | Continue with Microsoft (DLSU-D accounts an admin has added) | Everyone |
| `/admin/login` | Same, for admins (non-admin accounts are signed out again) | Everyone |
| `/auth/callback` | Where Microsoft sign-in returns; finishes signing in or shows what went wrong | Everyone |
| `/dashboard` | Student dashboard | Students |
| `/submit-report` | Four-step report form | Students |
| `/report-tracking` | The student's own reports | Students |
| `/notifications`, `/profile`, `/help` | Notifications, profile and settings, help | Students |
| `/reports/:id` | Report details | Any signed-in user allowed to see that report |
| `/admin/dashboard` | Admin dashboard | Admins |
| `/admin/reports` | All reports | Admins |
| `/admin/cases` | Case Management (`?view=active`, `completed` or `all`) | Admins |
| `/admin/analytics` | Analytics | Admins |
| `/admin/notifications`, `/admin/profile`, `/admin/help` | Notifications, profile and settings, help | Admins |
| anything else | Not found page | Everyone |

Signed-out users are sent to the sign-in page. A new account sees the one-time Student / Faculty / Staff
step before any other signed-in page. `/register`, `/forgot-password` and `/reset-password` (from before
Microsoft sign-in) redirect to `/login`. Students who open an admin page are sent to `/dashboard`, and
admins who open a student page are sent to `/admin/dashboard`. Older paths such as `/admin-login`,
`/case-management`, `/admin/repair-queue` and `/admin/facilities-staff` redirect to their current pages. All routes are defined in
[`src/App.jsx`](../src/App.jsx).

---

## 8. Report workflow

### Submitting a report

| Step | What the reporter does |
|---|---|
| 1. Details | Title, description, category, photos (optional, up to 4) |
| 2. Location and options | Zone, floor (1st or 2nd), their own severity rating (required), room number, extra location details, report anonymously |
| 3. AI preview | The app runs the AI assessment, the duplicate check and the reused-photo check, and shows the results |
| 4. Review and submit | Check everything and submit |

- **Zones:** Hallway, Front Stair, Back Stair, Restroom, Classrooms, Faculty Rooms, Help Desk Room, Admin Rooms.
  A room number can only be entered for Classrooms, Faculty Rooms, Help Desk Room and Admin Rooms.
- **Building:** currently always "ICT Building"; the form has no building choice.
- **What gets saved:** when the AI assessment is available, the report is saved with the AI's category and
  severity. Otherwise it keeps the reporter's own choices.
- **Checks run twice:** the duplicate and reused-photo checks run again at submit time, in case someone filed a
  matching report in the meantime.
- **Drafts:** an unfinished report is kept in the browser tab (per account) until the tab is closed. Photos
  can't be kept, so only their count is remembered as a reminder.

### Statuses

```
Under Review  ──►  In Progress  ──►  Resolved
```

New reports start as **Under Review**. Admins change the status from Case Management or the report's details
page, optionally with a note (saved as a comment) and repair photos. Every status change is
recorded in the report's history and appears on its timeline.

### Who can delete a report

| Who | Which reports | What happens |
|---|---|---|
| Student | Their own, while Under Review or In Progress | The report and its photos are deleted |
| Admin | Any report, while Under Review | The report and photos are deleted; the reporter is notified, with the reason if one was given |

Resolved reports can't be deleted.

### Notifications

Notifications are created by the database, so they're sent no matter which page made the change.

| Event | Who is notified | Setting that controls it |
|---|---|---|
| Report submitted | The reporter | Status updates |
| Status changed | The reporter | Status updates |
| Someone else commented | The reporter | Comments |
| Report submitted as Severe, or re-rated to Severe | Every admin except the one who made the change | Severe report alerts |
| Report deleted by an admin | The reporter | Always sent |

Settings are on the Profile page and are all on by default. Students choose status updates and comments;
admins choose Severe report alerts.

---

## 9. AI assessment

The assessment is **advisory**. It suggests a category and severity and flags reports that a staff member
should look at; admins can always change the severity.

### What happens in the AI preview step

1. The browser sends the title, description, zone, the reporter's severity and the photos to
   `POST /api/analyze-report`.
2. The API sends the text to the NLP service, and the photos to Gemini (if any are attached and a key is set).
   Both run at the same time.
3. The API combines the results, decides whether the report needs review, and returns the assessment.
4. In the browser, the app also runs the duplicate check and the reused-photo check against the database.

### Text model (NLP service)

- **Two classifiers:** one for category (11 categories) and one for severity (Mild, Concerning, Severe). Both
  use TF-IDF features (words and character groups) with logistic regression.
- **Input:** `Title: {title} Description: {description} Zone: {zone}`.
- **Calibration:** each classifier's probabilities are adjusted with a temperature fitted during training
  (`softmax(log(p) / T)`), so the confidence scores better match how often the model is actually right.
- **Review thresholds:** each classifier has its own threshold, saved in the model file. A confidence below it
  flags the report for review. A threshold of 101% means every prediction is reviewed. The model in use when
  this was written has 30% for category and 74% for severity; `GET /api/health` and every assessment report
  the current values.
- **Runner-up:** the second most likely label is shown with each prediction.

### Photo check (Gemini)

Gemini (`gemini-2.5-flash`) looks only at the photos and returns:

- a **severity** using the same three levels: Mild (cosmetic, no risk), Concerning (inconvenience or moderate
  safety concern), Severe (disruptive or an immediate hazard);
- its **confidence** (0–100), whether a facility issue is **visible at all**, and a one-sentence
  **description** of the photos;
- the **source of each photo:** a camera photo, screenshot, photo of a screen or printout, stock or
  downloaded image, edited or AI-generated image, or "can't tell".

| Photo check result | Effect on the severity confidence |
|---|---|
| Supports: same severity as the text model | Raised by up to 30% of the gap to 100%, scaled by the photo's confidence |
| Differs: different severity | No change; the report is flagged for review |
| No facility issue visible | No change |
| May not be genuine: any photo isn't a camera photo (or "can't tell") | No boost; the report is flagged for review |
| Not analyzed: no photos, no API key, or a Gemini error | No change |

A report without photos can still reach 100% confidence. The text model's own score is saved separately as
`textSeverityConfidence`.

### Duplicate checks

- **Similar text:** a report counts as a possible duplicate when an existing report has the same building,
  zone, floor and room, and its title and description are at least 30% similar (Postgres trigram similarity).
- **Reused photos:** each uploaded photo gets a 64-bit fingerprint (a "dHash") computed in the browser. If a
  new photo's fingerprint is within 6 bits of a photo on an existing report, the report is a possible
  duplicate. This catches copies that were re-saved, resized or recompressed. Only reporters' photos are
  compared, not staff repair photos, and nearly blank photos are skipped.

### Review reasons

A report is flagged (`needs_review`) when any of these apply. The reasons are saved in
`ai_assessment.reviewReasons` and shown to staff.

| Code | Meaning |
|---|---|
| `low_category_confidence` | Category confidence is below the category threshold |
| `low_severity_confidence` | Severity confidence is below the severity threshold |
| `severity_mismatch` | The model's severity differs from the reporter's |
| `photo_mismatch` | The photo's severity differs from the model's |
| `photo_authenticity` | A photo looks like a screenshot, photo of a screen, stock image, or edited/AI-generated image |
| `photo_reused` | A photo matches a photo on an existing report |
| `low_confidence` | Older reports only, from before each classifier had its own threshold |

A flagged report counts as **pending review** until it's resolved (`isPendingReview` in `src/lib/review.js`).
While pending, admins see it emphasized everywhere, with the main reason, and it appears in the "Needs review
only" filter. The reporter sees a neutral "Being verified" notice without the reasons. Once the report is
resolved, the emphasis goes away, but the flag stays saved and still shows in the report's AI section.

Unresolved **Severe** reports that aren't flagged get a red outline instead (`isUrgentSevere`), in report
cards and in Case Management, for admins and reporters. A flagged Severe report keeps the amber highlight.

### Photo processing

When photos are picked, the browser resizes each one so its longest side is at most 1,600 pixels and saves it
as a JPEG (quality 85%). This makes the AI check and uploads faster, and removes hidden photo data such as GPS
location. There's no limit on the size of the selected file. Stored photos are capped at 5 MB; a resized
photo is normally well under 1 MB.

### When the AI is unavailable

If the API or the NLP service isn't running, or the model file is missing, the AI preview step says
suggestions are unavailable. The report can still be submitted; it keeps the reporter's own category and
severity, has no confidence score and isn't flagged. The photo check alone never decides anything, so a Gemini
failure only means the photo check shows "Not analyzed".

---

## 10. API reference

### AI Assessment API (`server.js`, port 3001)

**`POST /api/analyze-report`**

Request body:

```json
{
  "title": "Broken ceiling light",
  "description": "The ceiling light in room 204 is flickering and sparking.",
  "zone": "Classrooms",
  "severity": "Severe",
  "images": ["data:image/jpeg;base64,..."]
}
```

`severity` is the reporter's choice. `images` is optional; each item is a base64 data URL. The request body is
limited to 10 MB.

Response (shortened):

```json
{
  "category": "Electrical Issue",
  "severity": "Severe",
  "confidence": 75,
  "categoryConfidence": 49,
  "severityConfidence": 75,
  "textSeverityConfidence": 67,
  "categoryThreshold": 30,
  "severityThreshold": 74,
  "categoryRunnerUp": { "label": "Facility Damage", "confidence": 25 },
  "severityRunnerUp": { "label": "Concerning", "confidence": 28 },
  "calibrated": true,
  "photo": {
    "severity": "Severe", "confidence": 90, "observation": "...", "boost": 8,
    "sources": [{ "index": 1, "source": "camera_photo" }]
  },
  "photoCheck": "supports",
  "reviewReasons": [],
  "needsReview": false,
  "source": "nlp"
}
```

In this example the text model gave 67%, and an agreeing photo raised it to 75%, which clears the 74% severity
threshold, so the report isn't flagged. `confidence` (saved as `reports.ai_confidence`) is the final severity
confidence. `photoCheck` is one of `supports`, `differs`, `no_issue_visible`, `suspicious` or `not_analyzed`.
All confidences are whole percentages. The API returns **503** with an `error` message when the NLP service is
unavailable.

**`GET /api/health`** returns `{ ok, nlpModelLoaded, nlpCalibrated, photoAnalysisConfigured }`.

### NLP service (`ml-service/app.py`, port 8000)

**`POST /predict`** takes `{ "title", "description", "zone" }` (title up to 200 characters, description up to
10,000, zone up to 200; a title or a description is required) and returns, for both `category` and
`severity`: `label`, `confidence` (0–1), `threshold`, `belowThreshold` and `runnerUp`. It also returns
`calibrated`. It returns 503 when no model is loaded.

**`GET /health`** returns `{ ok, modelLoaded, calibrated }`.

---

## 11. Database

All schema changes are SQL files in [`supabase/migrations/`](../supabase/migrations). Never edit a migration
that has already been applied; add a new file instead.

### Tables

| Table | Holds | Key columns |
|---|---|---|
| `profiles` | One row per account | `display_name`, `role` (`student` or `admin`), `affiliation` (`student`, `faculty` or `staff`; display only), `affiliation_confirmed` (false until a new Microsoft account picks its label), `notify_status_updates`, `notify_comments`, `notify_severe_reports` |
| `reports` | Reports | `public_id` (`SS-YYYY-000001`), `owner_id`, `title`, `description`, `category`, `building`, `zone`, `floor`, `room`, `location_details`, `severity`, `status`, `anonymous`, `reporter_name`, `reporter_affiliation` (set by the database; empty for anonymous reports), `ai_confidence`, `needs_review`, `is_duplicate`, `ai_assessment` (JSON), `created_at`, `updated_at` |
| `report_comments` | Comments | `report_id`, `author_id`, `author_name` (filled in by the database), `content` |
| `report_events` | Status history | `report_id`, `from_status`, `to_status`, `actor_id`, `created_at` |
| `report_images` | Photo records | `report_id`, `uploaded_by`, `storage_path`, `file_name`, `mime_type`, `size_bytes`, `perceptual_hash` |
| `notifications` | Notifications | `recipient_id`, `report_id`, `title`, `body`, `type` (`info`, `critical`, `success`, `warning`), `read_at` |

Allowed values:

- `severity`: Mild, Concerning, Severe (default Concerning)
- `status`: Under Review, In Progress, Resolved (default Under Review)
- Title 1–200 characters, description 1–10,000, comment 1–5,000.

### Photo storage

Photos are stored in the private **`report-evidence`** bucket (JPEG or PNG, at most 5 MB each) at
`<report id>/<random id>.jpg`. The app shows them through signed links that expire after one hour. Reporter
photos and staff repair photos are told apart by who uploaded them.

### Database functions

| Function | Called by | Purpose |
|---|---|---|
| `check_report_duplicate(...)` | Report form | Similar-text duplicate check |
| `find_reused_report_photos(hashes)` | Report form | Reused-photo check; returns only the positions of matching photos |
| `delete_own_open_report(public_id)` | Students | Deletes the caller's own unresolved report and returns photo paths to remove |
| `admin_delete_report(public_id, reason)` | Admins | Deletes an Under Review report, notifies the reporter, returns photo paths |
| `current_app_role()` | Permission rules | The signed-in user's role |
| `confirm_own_affiliation(affiliation)` | New accounts | Sets the caller's label once; refused after that |

### Automatic actions (triggers)

| When | What the database does |
|---|---|
| An account is added | Refuses emails outside `@dlsud.edu.ph`; creates the profile with the `student` role, the given name, and the given label (or an unconfirmed `student` label) |
| A report is created | Copies the reporter's affiliation onto it, unless it's anonymous |
| A report is created or its status changes | Records a status history entry and notifies the reporter |
| A report is created as, or changed to, Severe | Notifies admins |
| A comment is added | Fills in the author's name and notifies the reporter |
| A report is updated | Updates `updated_at` |

### Migrations

| File | Change |
|---|---|
| `20261104004000_initial_schema` | Profiles, reports, comments, status history, roles, permission rules |
| `20261104012000_app_data_and_evidence` | Comment author names, photo records, notifications, photo storage bucket |
| `20261104023000_auth_role_hardening` | Limits which columns each role may write |
| `20261104032000_remove_report_department` | Removes the department field |
| `20261104033000_rename_it_area_to_ictc_building` | Renames old zone values |
| `20261106090000_duplicate_report_detection` | Similar-text duplicate check |
| `20261106100000_student_open_report_deletion` | Students can delete their own open reports |
| `20261118110000_rename_moderate_severity_to_concerning` | Moderate becomes Concerning |
| `20261120090000_rename_is_anomaly_to_needs_review` | Renames the review flag |
| `20261121120000_admin_report_deletion` | Admins can delete Under Review reports |
| `20261121130000_remove_facilities_role` | Merges the facilities role into admin |
| `20261121140000_remove_submitted_status` | Removes the Submitted status |
| `20261122090000_photo_hash_duplicates` | Photo fingerprints and the reused-photo check |
| `20261123090000_notification_preferences` | Notification settings and Severe-report alerts for admins |
| `20261124090000_account_affiliation` | Student / Faculty / Staff labels on profiles and reports |
| `20261125090000_microsoft_sign_in` | One-time label choice for Microsoft accounts, and the name Microsoft sends |

---

## 12. Security and permissions

All permissions are enforced by Postgres row-level security and column privileges, not just hidden in the
app.

| Action | Student | Admin |
|---|---|---|
| See reports | Their own | All |
| Submit a report | Yes, for themselves | No (the report form is for students only) |
| Change a report's status or severity | No | Yes |
| Change any other report field after submitting | No | No |
| Comment | On their own reports | On any report |
| Delete a report | Their own, before it's resolved | Any, while Under Review |
| See profiles | Their own | All |
| Change their role | No | No |
| Change their Student / Faculty / Staff label | Once, on first sign-in | No |
| Change notification settings | Their own | Their own |

- **Roles** and **affiliation labels** can only be changed in the Supabase SQL Editor by a project
  administrator. Only promote accounts you control. The label never affects access.
- **Keys:** the browser uses only the publishable (anon) key. Never put the `service_role` key in the browser
  or in a `VITE_` variable.
- **Photos** are in a private bucket and are only shown through signed links that expire.
- **Anonymous reports** hide the reporter's name in the app, but the report is still linked to their account so
  they can track it. Anyone with direct database access can see who submitted it.

### Microsoft sign-in

Sign-in is Microsoft only, through Supabase's **Azure** provider, and limited to DLSU-D accounts
(`@dlsud.edu.ph`, which run on Microsoft 365). The app has no passwords and no registration: sign-ups are off,
so only accounts an admin has added can sign in, and `handle_new_user` refuses any other email domain.

**Register the app with Microsoft** (free, one time):

1. Sign in at [portal.azure.com](https://portal.azure.com) and open **Microsoft Entra ID → App registrations →
   New registration**.
2. Name it (e.g. `UD-Fix`). **Supported account types:** *Accounts in any organizational directory*
   (multitenant; personal accounts aren't needed).
3. **Redirect URI:** platform **Web**, value `https://<project-ref>.supabase.co/auth/v1/callback` (your
   `VITE_SUPABASE_URL` plus `/auth/v1/callback`). Click **Register**.
4. Copy the **Application (client) ID**.
5. **Certificates & secrets → Client secrets → New client secret.** Copy the **Value** column (not the Secret
   ID) straight away; it's shown only once. Note the expiry date: sign-in stops working when it expires, so
   create a new one before then and paste it into Supabase.
6. **Manifest:** replace the value of `"optionalClaims"` with the block below and save. It makes Microsoft
   say whether the email address is verified, which Supabase needs before it matches a Microsoft sign-in to
   an existing account with the same email.

   ```json
   "optionalClaims": {
       "idToken": [
           { "name": "xms_edov", "source": null, "essential": false, "additionalProperties": [] },
           { "name": "email", "source": null, "essential": false, "additionalProperties": [] }
       ],
       "accessToken": [
           { "name": "xms_edov", "source": null, "essential": false, "additionalProperties": [] }
       ],
       "saml2Token": []
   },
   ```

**Turn it on in Supabase** (Authentication → Sign In / Providers):

- **Azure:** enable it, paste the Client ID and the secret Value, and set **Azure Tenant URL** to DLSU-D's
  tenant: `https://login.microsoftonline.com/08195d68-0190-47b8-8344-b172f23ce9c5`.
- **User Signups:** turn **Allow new users to sign up** off.
- **Email:** turn the provider off.

If Microsoft shows **Need admin approval** at the first sign-in, DLSU-D's IT has to approve (consent to) the app
before anyone can sign in.

#### Adding accounts

1. **Authentication → Users → Add user → Create new user:** their `@dlsud.edu.ph` email, any long random password
   (never used), **Auto Confirm User** on.
2. In the SQL Editor, set the name and, optionally, the label (until then the name is the email's first part):

   ```sql
   update public.profiles
   set display_name = 'Juan Dela Cruz',
       affiliation = 'faculty', affiliation_confirmed = true -- or leave these out to let them pick
   where id = (select id from auth.users where email = 'jdc1234@dlsud.edu.ph');
   ```

3. For an admin, also run the SQL in [Getting started](#7-create-an-admin-account).

When they click Continue with Microsoft, Supabase matches their school email to the account. A DLSU-D account
nobody added is refused, and `/auth/callback` tells them to ask the FMO to add them.

**How it works in the app:** "Continue with Microsoft" calls `signInWithOAuth({ provider: 'azure' })` with
`redirectTo` set to `/auth/callback` and `domain_hint=dlsud.edu.ph`, which opens DLSU-D's sign-in page
directly. supabase-js restores the session from the returned URL, and `AuthCallback.jsx` sends the user to their
home page, or explains the error (cancelled, or no account added). Sign-ins started on `/admin/login` are signed
out again if the account isn't an admin. An account added without a label has `affiliation_confirmed = false`,
so `ProtectedLayout` shows `ChooseAffiliation.jsx` until the user picks one.

Changing the site's address needs no change in Azure, only in Supabase's URL Configuration.

### Before production

- Apply all migrations and test with separate student and admin accounts. Check that a student can't read
  another student's reports or change a report's status, ownership or their own role.
- In Supabase Auth, set the production Site URL and redirect URLs, turn off the Email provider (see
  [Microsoft sign-in](#microsoft-sign-in)), and set sign-in rate limits.
- Turn on two-step verification for the admins' Microsoft accounts.
- Put the Microsoft client secret's expiry date in a calendar and replace it before then.

---

## 13. Training the NLP model

The model is trained with [`mock_model_calibrated.ipynb`](../mock_model_calibrated.ipynb) on
`udfix_reports_dataset_2000_with_zone.csv`.

1. Open the notebook in Google Colab, or locally with Jupyter.
2. Use **scikit-learn 1.6.1**, the version the NLP service runs. In Colab: `!pip install scikit-learn==1.6.1`.
   If you train with a different version, update the pin in `ml-service/requirements.txt` to match.
3. In Colab, leave `DATA_PATH = None` and upload the CSV when asked. Locally, set
   `DATA_PATH = "udfix_reports_dataset_2000_with_zone.csv"`.
4. Run all cells. The notebook splits the data into training, calibration, validation and test sets, fits
   both classifiers, fits the temperatures on the calibration set and picks the review thresholds on the
   validation set.
5. It saves `sumbong_nlp_model.joblib`. Copy it to `ml-service/models/sumbong_nlp_model.joblib` and restart
   `npm run dev`.

The model file is a dictionary containing `category_model` and `severity_model` (scikit-learn pipelines with
`predict_proba()`), `category_temperature`, `severity_temperature`, `category_threshold`,
`severity_threshold`, and `metadata` (including the scikit-learn version and the input template). A model
without the temperatures and thresholds still loads, but its scores aren't calibrated and it uses a 70%
threshold; the service logs a warning.

`.joblib` files are ignored by Git. Keep model files in a private location. Only load model files you trust:
loading a `.joblib` file can run code.

---

## 14. Common changes

| Change | What to update |
|---|---|
| Add or rename a category | `CATEGORIES` in `src/lib/mockData.js` and in `ml-service/app.py`, its translation in `LanguageContext.jsx`, then retrain the model (it only predicts categories it was trained on) |
| Add a zone | `ZONES` (and `ROOM_ZONES` if it has numbered rooms) in `src/pages/SubmitReport.jsx`, plus its translation. Retrain if the model should learn it, since the zone is part of the model's input. |
| Add or change interface text | `STRINGS` in `src/context/LanguageContext.jsx`, in both `en` and `fil` |
| Change the database | Add a new file `supabase/migrations/<timestamp>_<name>.sql`, then run `npx supabase db push --remote` |
| Change review thresholds | Retrain or re-export the model; the thresholds are stored in the model file |
| Make someone an admin | Run the SQL in [Getting started](#7-create-an-admin-account) |

---

## 15. Troubleshooting

| Problem | Likely cause and fix |
|---|---|
| AI preview says suggestions are unavailable | The API or NLP service isn't running, or the model file is missing. Open <http://localhost:3001/api/health>. If `nlpModelLoaded` is false, check that `ml-service/models/sumbong_nlp_model.joblib` exists and that `ml-service/.venv` exists with the requirements installed. The NLP terminal prints a warning when it can't find the environment. |
| Photo check always says "Not analyzed" | `GEMINI_API_KEY` is missing from `.env`, or Gemini returned an error. Look for `Photo severity check unavailable` in the API terminal. "High demand" (503) errors are temporary. |
| "Supabase is not configured" | `.env.local` is missing `VITE_SUPABASE_URL` or `VITE_SUPABASE_ANON_KEY`. Fix it and restart `npm run dev`. |
| "Could not load your account profile" | The database migrations haven't been applied. Run `npx supabase db push --remote`. |
| Microsoft sign-in: "Unsupported provider: provider is not enabled" | The Azure provider is off in Supabase. Turn it on (see [Microsoft sign-in](#microsoft-sign-in)). |
| Microsoft shows error AADSTS50011 (redirect URI mismatch) | The app registration's Redirect URI must be exactly `https://<project-ref>.supabase.co/auth/v1/callback`. |
| "Error getting user email from external provider" | Microsoft didn't send an email address. Add the `email` optional claim from [Microsoft sign-in](#microsoft-sign-in). |
| After Microsoft sign-in, the browser lands on localhost or another wrong address | That address isn't in Supabase's redirect URLs. Add `https://<your-site>/**` under Authentication → URL Configuration. |
| "There's no UD-Fix account for this Microsoft account yet" | Nobody has added that DLSU-D account, or it was added with a different email. Add it (see [Adding accounts](#adding-accounts)). |
| Microsoft says "Need admin approval" | DLSU-D's IT hasn't approved (consented to) the app yet. Ask them to approve its Application (client) ID. |
| Adding a user in Supabase fails with "Database error creating new user" | The email isn't `@dlsud.edu.ph`; the database refuses other domains. |
| The one-time label step says "This account's label is already set" | The label was saved in another tab. Reload the page. |
| Reused-photo check never finds matches | The photo-fingerprint migration isn't applied (the browser console shows a warning), or the matching photos were uploaded before it was. |
| `npx supabase` commands don't know the project | The project link (`supabase/.temp/`) is missing. Run `npx supabase link --project-ref <your-project-ref>`. |
| Port 3001, 8000 or 5173 already in use | Another `npm run dev` is still running. Close it first. |
| Python environment errors such as "No pyvenv.cfg file" | The environment is damaged. Rebuild it with the commands in [Getting started](#2-set-up-the-python-environment-for-the-nlp-service) (`py -3.10 -m venv --clear ml-service\.venv`, then reinstall the requirements). |
| Model file or Python environment disappeared after switching branches | A branch whose `.gitignore` didn't exclude them made GitHub Desktop stash them. Both branches now ignore these files. If it happens again, restore the files from the stash; don't discard it. |

---

## 16. Known limitations

- The AI Assessment API has no sign-in check or rate limit, and accepts requests from any website. Anyone who
  can reach it can use the Gemini quota.
- If Gemini fails (for example, during high demand), the photo check isn't retried; it shows "Not analyzed".
- Photo fingerprints are computed in the browser, so they could be faked. They only flag reports for review,
  never block them.
- Photos uploaded before the photo-fingerprint migration aren't compared.
- The report form is fixed to the ICT Building.
- Anonymous reports are only anonymous inside the app (see [Security and permissions](#12-security-and-permissions)).
- The production build has one large JavaScript file (over 500 KB), which Vite warns about.
- The use-case diagrams still show a separate Facilities Staff role (see [Diagrams](#18-diagrams)).

---

## 17. Deployment notes

| Part | Where | Set up by |
|---|---|---|
| Frontend | Vercel (static files from `npm run build`) | Vercel's Vite preset |
| AI Assessment API | Vercel serverless function | `api/index.js` imports the app from `server.js`, which only calls `listen()` when not on Vercel. `vercel.json` routes `/api/*` to it. |
| NLP service | Render web service, run with Gunicorn | `render.yaml` |

**1. NLP service on Render**

1. Commit and push, including `ml-service/models/sumbong_nlp_model.joblib`. The repo is private, so the
   model ships with it; `.gitignore` allows only that one `.joblib` file.
2. Choose a shared secret, for example the output of `node -e "console.log(crypto.randomUUID())"`.
3. In Render, choose **New → Blueprint** and pick the repo. It reads `render.yaml`, which sets up the
   service. Enter the secret as `NLP_API_KEY` when asked.
4. When it's live, open `https://<service>.onrender.com/health`. It should show `"modelLoaded": true`.

**2. Frontend and API on Vercel**

1. In Vercel, choose **Add New → Project** and import the repo. Vercel detects Vite; keep the defaults
   (build command `npm run build`, output directory `dist`).
2. Add these environment variables:

   | Variable | Value |
   |---|---|
   | `VITE_SUPABASE_URL` | Same as in `.env.local` |
   | `VITE_SUPABASE_ANON_KEY` | Same as in `.env.local` |
   | `NLP_SERVICE_URL` | `https://<service>.onrender.com` |
   | `NLP_API_KEY` | The same secret as on Render |
   | `NLP_TIMEOUT_MS` | `45000` |
   | `GEMINI_API_KEY` | Optional, turns on the photo check |

3. Deploy. `vercel.json` sends `/api/*` to the Express app (`api/index.js` → `server.js`) and every other
   path to `index.html`, so page refreshes work.
4. Open `https://<site>.vercel.app/api/health`. It should show `"nlpModelLoaded": true`. It may show
   `false` the first time, while Render wakes up.

**3. Supabase**

1. Apply any new migrations: `npx supabase db push --remote`.
2. In **Authentication → URL Configuration**, set the Site URL to `https://<site>.vercel.app` and add
   `https://<site>.vercel.app/**` to the redirect URLs. Keep the `localhost:5173` entries for development.

**Free-tier cold starts:** Render's free service sleeps after about 15 minutes without traffic and takes
30–60 seconds to wake. Opening the Submit Report page pings the API to start waking it, and
`NLP_TIMEOUT_MS=45000` makes the API wait. If it still isn't ready, the AI Preview shows suggestions as
unavailable and the report can still be submitted. Render's paid plan stays awake.

**Request size:** Vercel accepts at most 4.5 MB per request. Photos sent for the AI check are shrunk to
1024 px, and if they still add up to more than about 4 MB they're left out of the check (the text is still
classified). Stored evidence photos are unaffected.

- Address the [known limitations](#16-known-limitations) around the API (authentication, rate limiting,
  allowed origins) and complete the [before-production checklist](#before-production).

---

## 18. Diagrams

| File | Contents |
|---|---|
| [`docs/use-case-diagram.puml`](use-case-diagram.puml) | Use-case diagram, first version |
| [`docs/use-case-diagram-v2.puml`](use-case-diagram-v2.puml) | Use-case diagram, current version |
| `out/docs/…/*.png` | Rendered images of both diagrams |

Render `.puml` files with a PlantUML extension for VS Code or at plantuml.com.

The v2 diagram still shows **Facilities Staff** as a separate actor. That role has since been merged into
**Administrator** (migration `20261121130000_remove_facilities_role`): admins now handle both case management
and repair work.
