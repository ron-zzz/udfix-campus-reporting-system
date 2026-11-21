# SafeSumbong

**SafeSumbong** is a campus concern reporting and case-triage app built with React, Vite, and Supabase.

Supabase Auth handles accounts, Postgres stores reports/comments/status history/notifications, and a private Supabase Storage bucket stores evidence photos. Theme and language preferences remain local to the browser. The AI assessment uses the Express API (`server.js`): a trained NLP model (`ml-service/`) classifies the report text, and Google's Gemini API can optionally check attached photos as supporting evidence. If the NLP model is unavailable, the report is submitted with the reporter's own category and severity.

## Tech stack
- React 18 + Vite
- Tailwind CSS
- React Router DOM
- lucide-react (icons)
- Recharts (charts)
- Supabase Auth, Postgres, and private Storage
- Browser localStorage (theme and language preferences only)
- Express AI assessment API, Python/Flask NLP service, and `@google/genai` (optional photo check)

## Getting started

```bash
npm install
npm run dev
```

`npm run dev` starts the Vite frontend (http://localhost:5173), the AI Assessment API (http://localhost:3001), and the optional NLP inference service (http://127.0.0.1:8000) together, with Vite proxying `/api/*` requests to the API. To run the frontend and API separately: `npm run client` and `npm run server`.

To build for production:
```bash
npm run build
npm run preview
```

### Supabase setup

1. Create a Supabase project and copy its **Project URL** and **publishable key**
   (or legacy `anon` key) from Project Settings → API.
2. Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and
   `VITE_SUPABASE_ANON_KEY`. Never use the `service_role` key in the browser or in
   a `VITE_` variable.
3. Apply the migrations in order. If you already ran the first migration, apply
   only the remaining migrations:
   - `supabase/migrations/20261104004000_initial_schema.sql`
   - `supabase/migrations/20261104012000_app_data_and_evidence.sql`
   - `supabase/migrations/20261104023000_auth_role_hardening.sql`
   - `supabase/migrations/20261104032000_remove_report_department.sql`
   - `supabase/migrations/20261104033000_rename_it_area_to_ictc_building.sql`
   - `supabase/migrations/20261106090000_duplicate_report_detection.sql`
   - `supabase/migrations/20261106100000_student_open_report_deletion.sql`

   In **Supabase → SQL Editor**, paste and run the first migration before the
   next migrations in timestamp order. If earlier migrations are already
   applied, run only the ones you have not applied yet.
   Avoid running `db push` against a database where migrations were applied
   manually unless the CLI migration history has been synchronized.
   The final migrations remove the obsolete report department column and its
   write permissions, rename the old IT area location to ICTC Building, and add
   a database-side duplicate check that compares report text at the same location.
   The last migration adds database-enforced deletion of a student's own open reports only.
   The duplicate check uses `pg_trgm` similarity and compares against all reports;
   apply the final migration before submitting reports with duplicate checking enabled.
4. In Supabase **Authentication → URL Configuration**, set the local Site URL to
   `http://localhost:5173` and add `http://localhost:5173/**` to the allowed
   redirect URLs. Users must confirm their email first if email confirmation is
   enabled in the Supabase Auth settings.
5. Restart the Vite dev server. The app uses Supabase Auth for sign-in and
   registration, Postgres for app records, and the private `report-evidence`
   bucket for uploaded images.

New accounts receive the `student` role. To grant staff access, first register
the account, then assign its role in the Supabase SQL Editor using the account's
email:

```sql
update public.profiles
set role = 'admin'
where id = (select id from auth.users where email = 'admin@your-school.edu');
```

Use `facilities` instead of `admin` for facilities staff. Roles cannot be changed
from the browser. Only promote accounts you control. The database policies limit
students to their own reports and let facilities/admin accounts view and manage
reports. Evidence is stored in a private bucket and served with short-lived
signed URLs. The auth role hardening migration restricts report updates to
status and severity; users cannot change ownership, IDs, timestamps,
or AI-generated fields after submission. Role checks and row access are enforced
in Postgres, not just by the frontend.

Before production:

- Apply all four migrations and test with separate student, facilities, and
  admin accounts. Verify a student cannot read another student's reports and
  cannot update report status, ownership, or role.
- In Supabase Auth, require email confirmation, configure SMTP, set the exact
  production Site URL and redirect allowlist, and configure appropriate password
  length, CAPTCHA, and authentication rate limits.
- Add and test an MFA enrollment/challenge flow for administrator and facilities
  accounts before enforcing an MFA assurance level in database policies.
- Keep account role changes restricted to trusted project administrators. Never
  expose a service-role/secret key in the browser or a `VITE_` variable.

### How the AI assessment works

- **Text (required):** two NLP classifiers predict the category and the severity from
  the title, description, and zone. Each score is calibrated with the temperature
  saved in the model file (`softmax(log(p) / T)`, as in `analyze()` in
  `mock_model_calibrated.ipynb`), and the website shows the two scores separately,
  each with its runner-up label.
- **Photos (optional supporting evidence):** if `GEMINI_API_KEY` is set and photos
  are attached, Gemini predicts a severity from the photos only (it never sees the
  report text). If it agrees with the NLP severity, the severity confidence rises by
  up to 30% of the remaining gap to 100%, scaled by the photo confidence. If it
  disagrees, the score is unchanged. A report without photos can still reach 100%.
  The text-only score is also saved (`textSeverityConfidence`).
- **Needs review:** a report is flagged for staff review when the category or the
  severity confidence is below that classifier's own review threshold (also saved in
  the model file; a threshold of 1.01 means every prediction is reviewed), when the
  NLP severity differs from the severity the reporter selected, or when the photo
  severity differs from the NLP severity. The reasons are saved in
  `reports.ai_assessment.reviewReasons` and shown to staff.
- **Saved score:** `reports.ai_confidence` is the severity confidence.
- **Unavailable:** if the API server or NLP model is down, the AI Preview step says
  so and the report is saved with the reporter's own category and severity, no
  confidence score, and no review flag.

To enable the optional photo check, get a key from
[Google AI Studio](https://aistudio.google.com/app/apikey), set
`GEMINI_API_KEY=your_key_here` in `.env`, and restart `npm run dev`.

### Using the traditional NLP model

The Python inference service loads the trained model from
`ml-service/models/sumbong_nlp_model.joblib`. Install its dependencies with
the following commands in PowerShell from the repository root:

```powershell
py -3.10 -m venv ml-service\.venv
.\ml-service\.venv\Scripts\Activate.ps1
python -m pip install -r ml-service\requirements.txt
```

Then put the `.joblib` artifact at that path. The file must be a trusted artifact containing a dictionary
with `category_model` and `severity_model` pipelines that support `predict_proba()`,
plus `category_temperature`, `severity_temperature`, `category_threshold`, and
`severity_threshold`. Train and export it with `mock_model_calibrated.ipynb`, which
fits the temperatures on a calibration split and the thresholds on a validation
split. An artifact without those four values still loads, but its scores are raw and
use a 70% threshold (the service logs a warning).

In Colab, install the same scikit-learn version the service uses
(`!pip install scikit-learn==1.6.1`), or update the pin in
`ml-service/requirements.txt` to match the version you trained with. The service
logs a warning when the artifact's recorded version differs.

The artifact is intentionally excluded from Git. Keep it and the training data in a
private, access-controlled location, and use the same scikit-learn version used to
train the model. Keep the virtual environment activated when starting `npm run dev`.
Once installed, restart `npm run dev`; the report assessment will use
the NLP model for category and severity. That text model does not analyze images or
predict language. If the artifact is missing or the service is unavailable, the AI
Preview step shows that suggestions are unavailable; there is no Gemini or simulated
fallback for text.

## Completed pages
1. Landing Page (hero, features, how it works, security/privacy, FAQ, footer)
2. Login, Register, Forgot Password (show/hide password, validation, Supabase Auth)
3. Student Dashboard
4. Submit Report (4-step form: details → location/options → AI preview → review & submit)
5. AI Assessment Preview (NLP category, severity, confidence, optional photo check, duplicate & needs-review flags)
6. Report Tracking (search + category/building/status/severity filters + sort + pagination)
7. Report Details (info, description, evidence, AI assessment, comments, status timeline)
8. Facilities Staff Dashboard (assigned/in-progress/completed stats, evidence modal, update-task modal, mark completed)
9. Admin Dashboard (stat cards, category/severity/building/monthly charts, critical reports, needs-review & duplicate alerts)
10. Case Management (table view, filters, manage modal: update status or severity, resolve)
11. Analytics (top reported zones and categories, severity distribution, and monthly/category trends calculated from saved reports)
12. Notifications (filter, mark as read / mark all as read)
13. Profile & Settings (info, language, theme, notification toggles, change password, logout)
14. Help page and 404 page

## Notes
- `server.js` is a standalone Express app (not part of the Vite build). It connects the frontend to the NLP service and the optional Gemini photo check.
- After pulling this change, apply the Supabase migration `20261120090000_rename_is_anomaly_to_needs_review.sql` before using the new frontend.
- Existing seeded/mock reports are not uploaded to Supabase. New reports are stored in the signed-in user's account and receive database-generated IDs.
- Existing reports saved in this browser's localStorage are not automatically migrated; they remain in the browser but are no longer shown by the app.
- Sidebar becomes a slide-in drawer on mobile/tablet; dashboard cards stack vertically on small screens.
- Language switcher (English / Filipino / Cebuano) affects a small set of interface labels as a demonstration of multilingual support — extend `src/context/LanguageContext.jsx`'s `STRINGS` table to add more translated strings.
- Theme switcher toggles a light/dark variant via a `light` class on `<html>` (see `src/index.css`).
