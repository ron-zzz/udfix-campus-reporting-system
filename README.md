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

`npm run dev` starts the Vite frontend (http://localhost:5173), the AI Assessment API (http://localhost:3001), and the optional NLP inference service (http://127.0.0.1:8000) together, with Vite proxying `/api/*` requests to the API. To run the frontend, API, and NLP service separately: `npm run client`, `npm run server`, and `npm run nlp`.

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
3. Apply everything in `supabase/migrations/` with the Supabase CLI (runs
   through `npx`, nothing to install):

   ```sh
   npx supabase login
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push --remote
   ```

   `db push` applies only the migrations the project hasn't recorded yet, in
   timestamp order, so run it again after pulling new migrations. If you ever
   run a migration by hand in the SQL Editor, record it with
   `npx supabase migration repair --remote --status applied <version>` so the
   CLI doesn't run it a second time.
4. In Supabase **Authentication → URL Configuration**, set the local Site URL to
   `http://localhost:5173` and add `http://localhost:5173/**` to the allowed
   redirect URLs.
5. In **Authentication → Sign In / Providers**, turn **Allow new users to sign up**
   off and keep the **Email** provider on. There's no registration: admins invite
   accounts (see [Adding accounts](#adding-accounts)).
6. Set up email sending (see [Email (Gmail)](#email-gmail)). Invites, sign-in codes
   and password resets all need it.
7. Restart `npm run dev`. The app uses Supabase Auth for email + password sign-in
   with a second step, Postgres for app records, and the private
   `report-evidence` bucket for uploaded images.

### Sign-in and two-step verification

Student, faculty and staff accounts must be DLSU-D accounts (`@dlsud.edu.ph`). FMO
admin accounts can use any email. The database refuses other domains unless an admin
invited that address as an FMO admin on the **Accounts** page (migration
`admin_any_email`).

Signing in takes two steps: the password, then a 6-digit code. The code is
emailed to the account's DLSU-D inbox, or comes from an authenticator app
(Microsoft Authenticator, Google Authenticator…) if the person set one up under
**Profile → Two-step verification**. Microsoft Authenticator works: in the app, tap **+ → Other account (Google, Facebook, etc.)** and scan the QR code shown on the Profile page. Don't choose "Work or school account"; that's only for Microsoft sign-ins. Receiving the code proves the address is
real. The database enforces the second step: until it's done, a session sees no
reports, profiles or photos (`public.second_factor_ok()`, migration
`second_sign_in_step`), so it can't be skipped by calling Supabase directly. Each
device asks again after 30 days.

The Login page also signs in without the password, in two ways. Either one counts as
the second step too, so the person lands straight on their dashboard:

- **Email code** tab: the API emails a 6-digit code to the DLSU-D
  inbox (`server/codeSignIn.js`, same Gmail as the second-step codes) and Supabase
  checks it. This works for accounts with an authenticator app too. The page answers
  the same way for addresses without an account, and invited people who haven't
  accepted their invite get no code. It needs the `sign_in_codes` migration and, in
  Supabase → Authentication → Providers → Email, **Email OTP Length** `6` and **Email
  OTP Expiration** `600` seconds (the email says the code lasts 10 minutes).
- **Authenticator** tab: the email plus the app's current code, for
  accounts that set one up. Supabase only checks an app code for a signed-in session,
  so the API opens one and hands it to the browser only if the code is right. Wrong
  codes, unknown addresses and accounts without an app all get the same answer; 5
  wrong codes lock that address for 15 minutes. It needs the `authenticator_sign_in`
  migration.

So the inbox alone, or the phone alone, is enough to sign in. Both ways use a Supabase
one-time code, so they replace a reset link (or an emailed code) sent earlier to that
account.

**Remember me** (on both sign-in pages) keeps you signed in after the browser closes.
Left unchecked, the sign-in is kept only for that tab (sessionStorage) and ends when it
closes, so use that on shared computers. The last choice is remembered.

**Forgot password** emails a reset link. It opens the "choose a new password" page
even if Supabase sends it to the home page (same for invite links). Accounts with an
authenticator app also enter its code there, and on **Profile → Change password**
when they signed in with the emailed code: Supabase only lets the password change
after the app's code. If someone loses the phone, an admin removes the authenticator
on the **Accounts** page; they then sign in with the emailed code and can set it up again.

### Adding accounts

Admins invite people on the **Accounts** page (`/admin/accounts`): email (DLSU-D,
or any address for an FMO admin), name, Student / Faculty / Staff, and optionally FMO admin. Supabase emails them a
link to `/set-password`, where they choose their own password; opening the link
also confirms the address. The page lists every account with its status
(**Invited** until the invite is accepted, then **Active**), last sign-in and
whether it uses an authenticator app, and can resend an invite. That's also how to
check whether an account exists.

The Accounts page runs through the API (`server/accounts.js`) with the
`SUPABASE_SERVICE_ROLE_KEY`, so it only works where that is set (see
[Environment](#email-gmail)).

### Email (Gmail)

Invites and password resets are sent by Supabase, and all sign-in codes by the API.
Both use one Gmail account with an app password. (Supabase's built-in sender only
delivers to members of your Supabase team, so DLSU-D inboxes need this.)

1. On the Gmail account, turn on **2-Step Verification**, then create an **App
   password** (Google Account → Security → App passwords). Copy the 16 letters.
2. **API:** add to `.env` (and to Vercel's Environment Variables when deploying):

   ```
   SMTP_USER=yourname@gmail.com
   SMTP_PASS=the16letterapppassword
   SUPABASE_SERVICE_ROLE_KEY=...   # Supabase → Project Settings → API Keys
   ```

3. **Supabase:** Authentication → Emails → **SMTP Settings** → enable custom SMTP:
   host `smtp.gmail.com`, port `465`, username = the Gmail address, password =
   the app password, sender email = the Gmail address, sender name `UD-Fix`.

Gmail allows about 500 emails a day. If a code doesn't arrive, check the Junk
folder, and the API terminal for `Could not email a sign-in code`.

To make an existing account an admin (or use the Accounts page's checkbox when
inviting), run this in the Supabase SQL Editor:

```sql
update public.profiles
set role = 'admin'
where id = (select id from auth.users where email = 'admin@your-school.edu');
```

There are two roles: `student` and `admin`. Admins are the Facilities Management
Office (FMO) staff, shown as "FMO Admin", so they both triage reports and carry
out repairs; there is no separate facilities role.

Everyone else has a **Student**, **Faculty**, or **Staff** label
(`profiles.affiliation`), set when the account is added. It is only a label: all three have the
`student` role and the same access. Admins see it next to the reporter on Report
Details and Case Management (never for anonymous reports). To correct a label:

```sql
update public.profiles
set affiliation = 'faculty' -- or 'student' or 'staff'
where id = (select id from auth.users where email = 'name@your-school.edu');
```

Roles cannot be changed from the browser. Only promote accounts you control. The database policies limit students to their own
reports and let admin accounts view and manage all reports. Evidence is stored in a private bucket and served with short-lived
signed URLs. The auth role hardening migration restricts report updates to
status and severity; users cannot change ownership, IDs, timestamps,
or AI-generated fields after submission. Role checks and row access are enforced
in Postgres, not just by the frontend.

Notification settings (Profile page) are stored on each profile and enforced by
the database triggers that create notifications: students choose whether to get
status updates and comment notifications for their reports, and admins choose
whether to get an urgent alert when any report is rated Severe. They need the
`notification_preferences` migration (`npx supabase db push --remote`); users can
change only these settings, never their role.

Before production:

- Apply all migrations (`npx supabase db push --remote`) and test with separate
  student and admin accounts. Verify a student cannot read another student's
  reports and cannot update report status, ownership, or role.
- In Supabase Auth, keep **Allow new users to sign up** off, set up the Gmail SMTP
  (see [Email (Gmail)](#email-gmail)), set the exact production Site URL and
  redirect allowlist, and configure appropriate password length and
  authentication rate limits.
- Replace simple starting passwords: ask each person to change theirs on the
  Profile page after their first sign-in, especially admins.
- Microsoft sign-in for DLSU-D accounts is ready on the `microsoft-sign-in` branch,
  waiting for DLSU-D's IT to register or approve the app.
- Encourage admins to set up an authenticator app (Profile → Two-step
  verification), which doesn't depend on email.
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
ml-service\.venv\Scripts\python -m pip install -r ml-service\requirements.txt
```

There's no need to activate the environment: `npm run dev` (via `ml-service/start.js`)
uses `ml-service/.venv` automatically, and falls back to the system Python with a
warning if it doesn't exist.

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

The repository is private, so the model file is committed (only
`ml-service/models/sumbong_nlp_model.joblib`; other `.joblib` files stay ignored) and
the hosted NLP service loads it from there. Keep the training data private, and use
the same scikit-learn version used to train the model. Once installed, restart `npm run dev`; the report assessment will use
the NLP model for category and severity. That text model does not analyze images or
predict language. If the artifact is missing or the service is unavailable, the AI
Preview step shows that suggestions are unavailable; there is no Gemini or simulated
fallback for text.

## Deploying

The frontend and the Express API run on **Vercel**; the Python NLP service runs on
**Render**, because Vercel can't host the model's Python packages. Supabase is
already hosted.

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
   | `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API Keys (server only) |
   | `SMTP_USER`, `SMTP_PASS` | The Gmail address and its app password |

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

## Completed pages
1. Landing Page (hero, features, how it works, security/privacy, FAQ, footer)
2. Login (one page for every account, admins included) and Forgot Password (show/hide password, Supabase Auth); no self-registration
   - Two-step sign-in (`/verify`): emailed code or authenticator app; invite links set a password at `/set-password`
3. Student Dashboard
4. Submit Report (4-step form: details → location/options → AI preview → review & submit)
5. AI Assessment Preview (NLP category, severity, confidence, optional photo check, duplicate & needs-review flags)
6. Report Tracking (the reporter's own reports: search + category/status/severity filters + sort + pagination)
7. Report Details (info, description, evidence, AI assessment, comments, status timeline)
8. Repair Queue (admin: active/in-progress/completed stats, evidence modal, update-task modal, mark completed with repair photos)
9. Admin Dashboard (stat cards, category/severity/building/monthly charts, critical reports, needs-review & duplicate alerts)
10. Case Management (admins' list of every report: table view, filters, manage modal: update status or severity, resolve)
11. Analytics (top reported zones and categories, severity distribution, and monthly/category trends calculated from saved reports)
12. Notifications (filter, mark as read / mark all as read)
13. Profile & Settings (info, language, theme, notification toggles, change password, two-step verification, logout)
14. Accounts (admin: invite DLSU-D accounts, or FMO admins with any email; see status, resend invites)
15. Help page and 404 page

## Notes
- `server.js` is a standalone Express app (not part of the Vite build). It connects the frontend to the NLP service and the optional Gemini photo check.
- After pulling, run `npx supabase db push --remote` before using the new frontend. Reports follow Under Review → In Progress → Resolved; new reports start at Under Review.
- Existing seeded/mock reports are not uploaded to Supabase. New reports are stored in the signed-in user's account and receive database-generated IDs.
- Existing reports saved in this browser's localStorage are not automatically migrated; they remain in the browser but are no longer shown by the app.
- Sidebar becomes a slide-in drawer on mobile/tablet; dashboard cards stack vertically on small screens.
- Language switcher (English / Filipino / Cebuano) affects a small set of interface labels as a demonstration of multilingual support — extend `src/context/LanguageContext.jsx`'s `STRINGS` table to add more translated strings.
- Theme switcher toggles a light/dark variant via a `light` class on `<html>` (see `src/index.css`).
