// Page render + wire functions. Each page module exports:
//   render(params) -> HTML string
//   wire(container, params) -> attaches event listeners (called right after the HTML is inserted)
// This is the plain-JS stand-in for what used to be one React component per page.

import { auth, reportsStore, themeStore, langStore, addToast } from './state.js';
import { BUILDINGS, CATEGORIES, SEVERITIES, STATUSES, DEPARTMENTS, LANGUAGES, MONTHLY_TRENDS, DEMO_REPORTS, evidenceColor, simulateAssessment } from './data.js';
import { esc, severityBadge, statusBadge, pageHeader, dashboardCard, reportCard, timeline, evidenceGrid, modal, pagination, selectField } from './components.js';
import { barChartHorizontal, barChartVertical, pieChart, lineChart } from './charts.js';
import { getAIAssessment } from './aiClient.js';
import { navigate } from './router.js';

const SEV_COLORS = { Critical: '#f87171', Major: '#fbbf24', Moderate: '#38bdf8', Minor: '#4ade80' };
const CAT_COLORS = ['#4ade80', '#fbbf24', '#38bdf8', '#a78bfa', '#f472b6'];

/* =========================================================================
   PUBLIC SITE HEADER / FOOTER (shared by Landing + auth pages if needed)
   ========================================================================= */
export function publicHeader(active = '') {
  return `
    <header class="site-header">
      <div class="container">
        <a href="#/" class="brand-mark">
          <span class="brand-logo">UD</span>
          <span>
            <div class="brand-name">UD-Fix</div>
            <div class="brand-sub">ICT Building Reporting</div>
          </span>
        </a>
        <nav class="public-nav">
          <a href="#/">Home</a>
          <a href="#/help">Help</a>
        </nav>
        <div class="flex gap-2">
          <a href="#/login" class="btn btn-outline btn-sm">Login</a>
          <a href="#/register" class="btn btn-primary btn-sm">Register</a>
        </div>
      </div>
    </header>`;
}

export function publicFooter() {
  return `
    <footer class="site-footer">
      <div class="container">
        <div class="brand-mark">
          <span class="brand-logo">UD</span>
          <span class="brand-name">UD-Fix</span>
        </div>
        <div class="muted" style="font-size:.85rem">© ${new Date().getFullYear()} UD-Fix. An ICT Building facility and safety concern reporting system.</div>
        <div class="flex gap-3">
          <a href="#/admin/login" class="muted" style="font-size:.85rem">Administrator Login</a>
        </div>
      </div>
    </footer>`;
}

/* =========================================================================
   LANDING
   ========================================================================= */
export const Landing = {
  render() {
    return `
      ${publicHeader()}
      <section class="container hero">
        <div>
          <span class="eyebrow">AI-assisted issue reporting</span>
          <h1>Report ICT Building concerns. <span class="brand-text">Get them fixed faster.</span></h1>
          <p class="lead">UD-Fix helps students and authorized users report facility and safety issues within the ICT Building so maintenance teams can respond quickly and transparently.</p>
          <div class="hero-actions">
            <a href="#/register" class="btn btn-primary">Report a Concern</a>
            <a href="#/help" class="btn btn-outline">Learn More</a>
          </div>
          <div class="hero-checks">
            <span>Free for students and authorized users</span>
            <span>Real-time tracking</span>
            <span>AI severity triage</span>
          </div>
        </div>
        <div class="card" style="padding:2rem">
          <div class="flex items-center justify-between mb-3">
            <strong>Live snapshot</strong>
            <span class="badge st-progress">Demo data</span>
          </div>
          <div class="grid grid-2">
            ${dashboardCard({ label: 'Open Reports', value: '18', iconSvg: 'R' })}
            ${dashboardCard({ label: 'Resolved this month', value: '42', iconSvg: 'S' })}
          </div>
          <div class="mt-4">
            ${reportCard(DEMO_REPORTS[2], { showActions: false })}
          </div>
        </div>
      </section>

      <section class="section section-alt">
        <div class="container section-title-wrap">
          <span class="section-eyebrow">How it works</span>
          <h2>From concern to resolution in a few steps</h2>
        </div>
        <div class="container feature-grid cols-4">
          ${[
            ['1', 'Submit', 'Describe the issue, pick a location, and attach a photo if you have one.'],
            ['2', 'AI Assessment', 'Our assistant estimates category, severity, and routes it to the right department.'],
            ['3', 'Track', 'Follow status updates in real time, from Submitted to Resolved.'],
            ['4', 'Resolved', 'Facilities staff close the loop and you get notified.'],
          ].map(([n, t, d]) => `
            <div class="card feature-card">
              <span class="num">Step ${n}</span>
              <span class="title">${t}</span>
              <span class="muted" style="font-size:.9rem">${d}</span>
            </div>`).join('')}
        </div>
      </section>

      <section class="section">
        <div class="container section-title-wrap">
          <span class="section-eyebrow">Built for the ICT Building</span>
          <h2>One system for reporting and tracking</h2>
        </div>
        <div class="container feature-grid cols-3">
          <div class="card feature-card">
            <span class="title">Students and authorized users</span>
            <span class="muted" style="font-size:.9rem">Submit reports, track status, and stay updated on ICT Building facility concerns.</span>
          </div>
          <div class="card feature-card">
            <span class="title">Facilities team</span>
            <span class="muted" style="font-size:.9rem">See assigned tasks, update progress, and log evidence of completed repairs.</span>
          </div>
          <div class="card feature-card">
            <span class="title">Administrators</span>
            <span class="muted" style="font-size:.9rem">Monitor ICT Building analytics, case management, and issue trends.</span>
          </div>
        </div>
      </section>

      <section class="cta-section">
        <div class="container">
          <h2 style="margin-bottom:.5rem">Ready to report your first concern?</h2>
          <p class="muted mb-4">It only takes a couple of minutes.</p>
          <a href="#/register" class="btn btn-primary">Get Started</a>
        </div>
      </section>
      ${publicFooter()}
    `;
  },
  wire() {},
};

/* =========================================================================
   LOGIN
   ========================================================================= */
export const Login = {
  render() {
    return `
      ${publicHeader()}
      <div class="auth-shell">
        <div class="auth-box">
          <div class="auth-logo">
            <span class="brand-logo">UD</span>
            <span class="brand-name" style="font-size:1.1rem">UD-Fix</span>
          </div>
          <div class="card auth-card">
            <h1>Welcome back</h1>
            <p class="sub">Sign in with your school email to report facility issues in the ICT Building.</p>
            <div id="login-error"></div>
            <form id="login-form" class="stack-form">
              <div>
                <label class="field-label">School Email Address</label>
                <input class="input" type="email" name="email" placeholder="student@edu.ph" required />
              </div>
              <button type="submit" class="btn btn-primary w-full">Continue with School Email</button>
            </form>
            <div class="divider-line center-text muted" style="font-size:.85rem">
              <button class="btn btn-outline btn-sm" type="button" onclick="location.hash='#/admin/login'">Admin Login</button>
            </div>
          </div>
        </div>
      </div>
      ${publicFooter()}
    `;
  },
  wire(container) {
    container.querySelector('#login-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const result = auth.login(fd.get('email'));
      if (!result.ok) {
        container.querySelector('#login-error').innerHTML = `<div class="alert alert-error mb-3">${esc(result.error)}</div>`;
        return;
      }
      addToast(`Welcome back, ${result.user.name}!`, 'success');
      routeAfterLogin(result.user);
    });
  },
};

function routeAfterLogin(user) {
  if (user.role === 'admin') navigate('/admin/dashboard');
  else if (user.role === 'facilities') navigate('/dashboard');
  else navigate('/dashboard');
}

/* =========================================================================
   ADMIN LOGIN
   ========================================================================= */
export const AdminLogin = {
  render() {
    return `
      ${publicHeader()}
      <div class="auth-shell">
        <div class="auth-box">
          <div class="auth-logo">
            <span class="brand-logo">UD</span>
            <span class="brand-name" style="font-size:1.1rem">UD-Fix Admin</span>
          </div>
          <div class="card auth-card">
            <h1>Administrator Login</h1>
            <p class="sub">Restricted access for ICT Building administrators.</p>
            <div id="admin-login-error"></div>
            <form id="admin-login-form" class="stack-form">
              <div>
                <label class="field-label">Username</label>
                <input class="input" type="text" name="username" placeholder="admin" required />
              </div>
              <div>
                <label class="field-label">Password</label>
                <input class="input" type="password" name="password" id="admin-password" placeholder="••••••••" required />
              </div>
              <div class="flex justify-between items-center">
                <label class="flex items-center gap-2" style="font-size:.85rem"><input type="checkbox" id="admin-password-toggle" /> Show password</label>
              </div>
              <button type="submit" class="btn btn-primary w-full">Log In</button>
            </form>
            <div class="divider-line center-text muted" style="font-size:.85rem">
              <a href="#/login" class="btn-link">Return to Regular User Login</a>
            </div>
          </div>
        </div>
      </div>
      ${publicFooter()}
    `;
  },
  wire(container) {
    const toggle = container.querySelector('#admin-password-toggle');
    const field = container.querySelector('#admin-password');
    toggle?.addEventListener('change', () => {
      field.type = toggle.checked ? 'text' : 'password';
    });

    container.querySelector('#admin-login-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const result = auth.adminLogin(fd.get('username'), fd.get('password'));
      if (!result.ok) {
        container.querySelector('#admin-login-error').innerHTML = `<div class="alert alert-error mb-3">${esc(result.error)}</div>`;
        return;
      }
      addToast('Welcome back, Administrator.', 'success');
      navigate('/admin/dashboard');
    });
  },
};

/* =========================================================================
   REGISTER
   ========================================================================= */
export const Register = {
  render() {
    return `
      ${publicHeader()}
      <div class="auth-shell">
        <div class="auth-box">
          <div class="auth-logo">
            <span class="brand-logo">UD</span>
            <span class="brand-name" style="font-size:1.1rem">UD-Fix</span>
          </div>
          <div class="card auth-card">
            <h1>Continue with your school email</h1>
            <p class="sub">Only approved school email addresses ending in @edu.ph are accepted.</p>
            <div id="register-error"></div>
            <form id="register-form" class="stack-form">
              <div>
                <label class="field-label">School Email Address</label>
                <input class="input" type="email" name="email" placeholder="student@edu.ph" required />
              </div>
              <button type="submit" class="btn btn-primary w-full">Continue with School Email</button>
            </form>
            <div class="divider-line center-text muted" style="font-size:.85rem">
              Already have an account? <a href="#/login" class="btn-link">Login</a>
            </div>
          </div>
        </div>
      </div>
      ${publicFooter()}
    `;
  },
  wire(container) {
    container.querySelector('#register-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const email = String(fd.get('email') || '').trim();
      const errBox = container.querySelector('#register-error');
      const result = auth.register(email);
      if (!result.ok) {
        errBox.innerHTML = `<div class="alert alert-error mb-3">${esc(result.error)}</div>`;
        return;
      }
      addToast(`Signed in as ${result.user.email}.`, 'success');
      navigate('/dashboard');
    });
  },
};

/* =========================================================================
   FORGOT PASSWORD
   ========================================================================= */
export const ForgotPassword = {
  render() {
    return `
      ${publicHeader()}
      <div class="auth-shell">
        <div class="auth-box">
          <div class="auth-logo">
            <span class="brand-logo">UD</span>
            <span class="brand-name" style="font-size:1.1rem">UD-Fix</span>
          </div>
          <div class="card auth-card">
            <h1>Reset your password</h1>
            <p class="sub">Enter your email and we'll simulate sending you a reset link.</p>
            <div id="forgot-msg"></div>
            <form id="forgot-form" class="stack-form">
              <div>
                <label class="field-label">Email</label>
                <input class="input" type="email" name="email" placeholder="you@edu.ph" required />
              </div>
              <button type="submit" class="btn btn-primary w-full">Send Reset Link</button>
            </form>
            <div class="divider-line center-text muted" style="font-size:.85rem">
              <a href="#/login" class="btn-link">Back to login</a>
            </div>
          </div>
        </div>
      </div>
      ${publicFooter()}
    `;
  },
  wire(container) {
    container.querySelector('#forgot-form').addEventListener('submit', (e) => {
      e.preventDefault();
      container.querySelector('#forgot-msg').innerHTML = `<div class="alert alert-info mb-3">If an account exists for that email, a reset link has been sent (simulated).</div>`;
      e.target.reset();
    });
  },
};

/* =========================================================================
   STUDENT DASHBOARD
   ========================================================================= */
export const StudentDashboard = {
  render() {
    const user = auth.user;
    const mine = reportsStore.reports.filter((r) => r.reporter === user.name);
    const inProgress = mine.filter((r) => r.status === 'In Progress' || r.status === 'Assigned').length;
    const resolved = mine.filter((r) => ['Resolved', 'Closed'].includes(r.status)).length;

    return `
      ${pageHeader({
        title: `Welcome back, ${esc(user.name.split(' ')[0])}`,
        subtitle: 'Submit facility reports for the ICT Building.',
        actionHtml: '',
      })}
      <div class="grid grid-3 mb-6">
        ${dashboardCard({ label: 'My Reports', value: mine.length, iconSvg: 'Reports' })}
        ${dashboardCard({ label: 'In Progress', value: inProgress, iconSvg: 'Active', iconClass: 'amber' })}
        ${dashboardCard({ label: 'Resolved', value: resolved, iconSvg: 'Done' })}
      </div>

      <div class="card" style="padding:1.5rem;max-width:none">
        <div class="mb-4">
          <h2 style="margin:0 0 .35rem;font-size:1.35rem;font-weight:700">Submit a Report</h2>
          <p class="muted" style="margin:0;line-height:1.6">Report damaged facilities, equipment problems, or unsafe conditions inside the ICT Building.</p>
        </div>
        <div id="dashboard-form-success"></div>
        <form id="dashboard-report-form" class="stack-form">
          <div class="grid grid-lg-2" style="gap:1rem">
            <div>
              <label class="field-label" for="dashboard-report-title">Concern title</label>
              <input class="input" id="dashboard-report-title" name="title" type="text" required />
            </div>
            <div>
              <label class="field-label" for="dashboard-report-category">Report category</label>
              <select class="input" id="dashboard-report-category" name="category" required>
                <option value="">Select a category</option>
                ${CATEGORIES.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}
              </select>
            </div>
          </div>

          <div>
            <label class="field-label" for="dashboard-report-description">Detailed description</label>
            <textarea class="input" id="dashboard-report-description" name="description" rows="5" required></textarea>
          </div>

          <div class="grid grid-lg-2" style="gap:1rem">
            <div>
              <label class="field-label" for="dashboard-report-floor">Floor</label>
              <input class="input" id="dashboard-report-floor" name="floor" type="text" placeholder="e.g. 2" required />
            </div>
            <div>
              <label class="field-label" for="dashboard-report-room">Room or specific area</label>
              <input class="input" id="dashboard-report-room" name="room" type="text" placeholder="e.g. Room 204 or Lab 2" required />
            </div>
          </div>

          <div>
            <label class="field-label" for="dashboard-report-location">Additional location details</label>
            <textarea class="input" id="dashboard-report-location" name="locationDetails" rows="3" placeholder="Include nearby landmarks or any extra context."></textarea>
          </div>

          <div class="card" style="padding:1rem;background:var(--bg-soft);border:1px solid var(--border)">
            <div class="mb-2" style="font-weight:600">Photo upload</div>
            <div class="muted" style="font-size:.8rem;margin-bottom:.75rem">Accepted: JPG, JPEG, PNG. Maximum file size: 5 MB.</div>
            <div class="flex items-center gap-3 flex-wrap">
              <label class="btn btn-outline btn-sm" for="dashboard-photo-input" style="cursor:pointer">Choose file</label>
              <input id="dashboard-photo-input" type="file" accept=".jpg,.jpeg,.png,image/jpeg,image/png" style="display:none" />
              <span class="muted" id="dashboard-photo-name" style="font-size:.85rem">No file selected</span>
            </div>
            <div id="dashboard-photo-preview" style="margin-top:.75rem"></div>
          </div>

          <div class="card" style="padding:1rem;background:var(--bg-soft);border:1px solid var(--border)">
            <div class="mb-2" style="font-weight:600">Review</div>
            <div class="space-y-sm" id="dashboard-report-review" style="font-size:.9rem">
              <div class="flex justify-between"><span class="muted">Building</span><span>ICT Building</span></div>
              <div class="flex justify-between"><span class="muted">Concern title</span><span>Not added yet</span></div>
              <div class="flex justify-between"><span class="muted">Category</span><span>Not selected</span></div>
              <div class="flex justify-between"><span class="muted">Location</span><span>Not added yet</span></div>
            </div>
          </div>

          <div class="flex justify-end mt-2">
            <button type="submit" class="btn btn-primary">Submit Report</button>
          </div>
        </form>
      </div>
    `;
  },
  wire(container) {
    const form = container.querySelector('#dashboard-report-form');
    if (!form) return;

    const titleInput = form.querySelector('#dashboard-report-title');
    const descriptionInput = form.querySelector('#dashboard-report-description');
    const categoryInput = form.querySelector('#dashboard-report-category');
    const floorInput = form.querySelector('#dashboard-report-floor');
    const roomInput = form.querySelector('#dashboard-report-room');
    const locationInput = form.querySelector('#dashboard-report-location');
    const photoInput = form.querySelector('#dashboard-photo-input');
    const photoName = form.querySelector('#dashboard-photo-name');
    const photoPreview = form.querySelector('#dashboard-photo-preview');
    const review = form.querySelector('#dashboard-report-review');

    const updateReview = () => {
      const title = titleInput.value.trim();
      const category = categoryInput.value.trim();
      const floor = floorInput.value.trim();
      const room = roomInput.value.trim();
      const location = locationInput.value.trim();
      const locationText = [floor ? `Floor ${floor}` : '', room ? room : '', location ? `(${location})` : ''].filter(Boolean).join(' ');
      review.innerHTML = `
        <div class="flex justify-between"><span class="muted">Building</span><span>ICT Building</span></div>
        <div class="flex justify-between"><span class="muted">Concern title</span><span>${title || 'Not added yet'}</span></div>
        <div class="flex justify-between"><span class="muted">Category</span><span>${category || 'Not selected'}</span></div>
        <div class="flex justify-between"><span class="muted">Location</span><span>${locationText || 'Not added yet'}</span></div>
      `;
    };

    [titleInput, descriptionInput, categoryInput, floorInput, roomInput, locationInput].forEach((el) => {
      el.addEventListener('input', updateReview);
      el.addEventListener('change', updateReview);
    });

    const renderPhotoPreview = (file) => {
      if (!file) {
        photoName.textContent = 'No file selected';
        photoPreview.innerHTML = '<div class="muted" style="font-size:.85rem">No photo uploaded yet.</div>';
        return;
      }

      const valid = /^image\/(jpeg|jpg|png)$/i.test(file.type) || /\.(jpe?g|png)$/i.test(file.name);
      if (!valid) {
        photoName.textContent = file.name;
        photoPreview.innerHTML = '<div class="alert alert-error">Please upload a JPG, JPEG, or PNG image.</div>';
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        photoName.textContent = file.name;
        photoPreview.innerHTML = '<div class="alert alert-error">The selected file exceeds the 5 MB limit.</div>';
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        photoName.textContent = file.name;
        photoPreview.innerHTML = `
          <div style="position:relative;display:inline-block;max-width:260px;width:100%">
            <img src="${reader.result}" alt="Uploaded report preview" style="width:100%;border-radius:.75rem;border:1px solid var(--border);display:block" />
            <button type="button" class="btn btn-outline btn-sm" data-clear-photo style="position:absolute;top:.5rem;right:.5rem">Remove</button>
          </div>
        `;
      };
      reader.readAsDataURL(file);
    };

    photoInput.addEventListener('change', (event) => {
      const file = event.target.files && event.target.files[0];
      renderPhotoPreview(file);
    });

    photoPreview.addEventListener('click', (event) => {
      if (event.target.matches('[data-clear-photo]')) {
        photoInput.value = '';
        renderPhotoPreview(null);
      }
    });

    form.addEventListener('submit', (event) => {
      event.preventDefault();

      const title = titleInput.value.trim();
      const description = descriptionInput.value.trim();
      const category = categoryInput.value.trim();
      const floor = floorInput.value.trim();
      const room = roomInput.value.trim();
      const locationDetails = locationInput.value.trim();
      const photoFile = photoInput.files && photoInput.files[0];

      if (!title) return addToast('Please enter a concern title.', 'warning');
      if (!description) return addToast('Please enter a detailed description.', 'warning');
      if (!category) return addToast('Please select a report category.', 'warning');
      if (!floor) return addToast('Please enter the floor number.', 'warning');
      if (!room) return addToast('Please enter the room or specific area.', 'warning');
      if (photoFile && !/^image\/(jpeg|jpg|png)$/i.test(photoFile.type) && !/\.(jpe?g|png)$/i.test(photoFile.name)) {
        return addToast('Please upload a JPG, JPEG, or PNG image.', 'warning');
      }
      if (photoFile && photoFile.size > 5 * 1024 * 1024) {
        return addToast('Please upload an image smaller than 5 MB.', 'warning');
      }

      const ai = simulateAssessment({ title, description });
      const newReport = reportsStore.addReport({
        title,
        description,
        category,
        building: 'ICT Building',
        room,
        floor,
        locationDetails,
        severity: ai.severity || 'Moderate',
        department: ai.department || 'Campus Maintenance',
        anonymous: false,
        reporter: auth.user.name,
        language: langStore.lang,
        aiConfidence: ai.confidence || 80,
        isAnomaly: !!ai.anomaly,
        isDuplicate: !!ai.possibleDuplicate,
        images: photoFile ? 1 : 0,
      });

      const successBox = container.querySelector('#dashboard-form-success');
      if (successBox) {
        successBox.innerHTML = `<div class="alert alert-success mb-3">Report ${newReport.id} submitted successfully and sent to the administrator review queue.</div>`;
      }

      photoInput.value = '';
      renderPhotoPreview(null);
      form.reset();
      updateReview();
      addToast(`Report ${newReport.id} submitted successfully.`, 'success');
    });

    updateReview();
    renderPhotoPreview(null);
  },
};

function wireReportCardLinks(container) {
  container.querySelectorAll('[data-action="view-report"]').forEach((btn) => {
    btn.addEventListener('click', () => navigate(`/reports/${btn.dataset.id}`));
  });
}

/* =========================================================================
   SUBMIT REPORT (multi-step form)
   ========================================================================= */
const submitState = {
  step: 1,
  building: '',
  room: '',
  category: '',
  title: '',
  description: '',
  anonymous: false,
  files: [],
  ai: null,
  aiLoading: false,
};

function resetSubmitState() {
  Object.assign(submitState, {
    step: 1, building: '', room: '', category: '', title: '', description: '',
    anonymous: false, files: [], ai: null, aiLoading: false,
  });
}

export const SubmitReport = {
  onEnter() { resetSubmitState(); },
  render() {
    const steps = ['Location', 'Details', 'Evidence', 'Review'];
    return `
      ${pageHeader({ title: 'Submit a Report', subtitle: 'Tell us what\'s wrong so the right team can respond.' })}
      <div class="step-track">
        ${steps.map((label, i) => {
          const n = i + 1;
          const cls = n === submitState.step ? 'current' : n < submitState.step ? 'done' : '';
          return `<div class="step-pill ${cls}"><span class="step-num">${n < submitState.step ? n : n}</span> ${label}</div>${n < steps.length ? '<div class="step-connector"></div>' : ''}`;
        }).join('')}
      </div>
      <div class="card" style="max-width:640px">
        <div id="submit-step-body">${renderStep()}</div>
        <div class="flex justify-between mt-6">
          <button class="btn btn-outline" data-action="submit-back" ${submitState.step === 1 ? 'disabled' : ''}>Back</button>
          ${submitState.step < 4
            ? `<button class="btn btn-primary" data-action="submit-next">Continue</button>`
            : `<button class="btn btn-primary" data-action="submit-final">Submit Report</button>`}
        </div>
      </div>
    `;
  },
  wire(container) {
    wireSubmitStep(container);
  },
};

function renderStep() {
  if (submitState.step === 1) {
    return `
      <div class="stack-form">
        <div>
          <label class="field-label">Building</label>
          <select class="input" data-field="building">
            <option value="">Select a building…</option>
            ${BUILDINGS.map((b) => `<option value="${esc(b)}" ${submitState.building === b ? 'selected' : ''}>${esc(b)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="field-label">Room / Location</label>
          <input class="input" type="text" data-field="room" placeholder="e.g. Room 204" value="${esc(submitState.room)}" />
        </div>
        <div>
          <label class="field-label">Category</label>
          <div class="category-grid">
            ${CATEGORIES.map((c) => `<button type="button" class="category-chip ${submitState.category === c ? 'selected' : ''}" data-category="${esc(c)}">${esc(c)}</button>`).join('')}
          </div>
        </div>
      </div>`;
  }
  if (submitState.step === 2) {
    return `
      <div class="stack-form">
        <div>
          <label class="field-label">Title</label>
          <input class="input" type="text" data-field="title" placeholder="Short summary of the issue" value="${esc(submitState.title)}" />
        </div>
        <div>
          <label class="field-label">Description</label>
          <textarea class="input" rows="5" data-field="description" placeholder="Describe what you noticed, when, and how urgent it seems...">${esc(submitState.description)}</textarea>
        </div>
        <label class="flex items-center gap-2" style="font-size:.9rem">
          <input type="checkbox" data-field="anonymous" ${submitState.anonymous ? 'checked' : ''} /> Submit this report anonymously
        </label>
        <div id="ai-preview-box"></div>
      </div>`;
  }
  if (submitState.step === 3) {
    return `
      <div>
        <div class="uploader-drop" id="uploader-drop">
          <div class="uploader-icon">Attach</div>
          <div style="font-weight:600">Click or drag photos here</div>
          <div class="muted" style="font-size:.8rem;margin-top:.25rem">PNG or JPG, up to 5 images (optional)</div>
          <input type="file" id="uploader-input" accept="image/*" multiple class="hidden" />
        </div>
        <div class="uploader-previews" id="uploader-previews">${renderPreviews()}</div>
      </div>`;
  }
  // step 4: review
  const ai = submitState.ai;
  return `
    <div class="space-y-sm">
      <div class="review-row"><span class="muted">Building</span><span class="val">${esc(submitState.building || '—')}</span></div>
      <div class="review-row"><span class="muted">Room</span><span class="val">${esc(submitState.room || '—')}</span></div>
      <div class="review-row"><span class="muted">Category</span><span class="val">${esc(submitState.category || (ai ? ai.category : '—'))}</span></div>
      <div class="review-row"><span class="muted">Title</span><span class="val">${esc(submitState.title || '—')}</span></div>
      <div class="review-row"><span class="muted">Description</span><span class="val">${esc(submitState.description || '—')}</span></div>
      <div class="review-row"><span class="muted">Anonymous</span><span class="val">${submitState.anonymous ? 'Yes' : 'No'}</span></div>
      <div class="review-row"><span class="muted">Photos attached</span><span class="val">${submitState.files.length}</span></div>
      ${ai ? `
        <div class="alert alert-info mt-3">
          <strong>AI Assessment ${ai.source === 'simulated' ? '(simulated)' : ''}:</strong>
          Severity <strong>${esc(ai.severity)}</strong>, routed to <strong>${esc(ai.department)}</strong> (${ai.confidence}% confidence).
        </div>` : ''}
    </div>`;
}

function renderPreviews() {
  if (!submitState.files.length) return '';
  return submitState.files.map((f, i) => `
    <div class="preview-thumb">
      <img src="${f.dataUrl}" alt="${esc(f.name)}" />
      <button type="button" class="preview-remove" data-remove-file="${i}">Remove</button>
    </div>`).join('');
}

function wireSubmitStep(container) {
  container.querySelectorAll('[data-field]').forEach((el) => {
    const field = el.dataset.field;
    const evt = el.tagName === 'SELECT' || el.type === 'checkbox' ? 'change' : 'input';
    el.addEventListener(evt, () => {
      submitState[field] = el.type === 'checkbox' ? el.checked : el.value;
    });
  });

  container.querySelectorAll('[data-category]').forEach((btn) => {
    btn.addEventListener('click', () => {
      submitState.category = btn.dataset.category;
      rerenderSubmitStep(container);
    });
  });

  const dropZone = container.querySelector('#uploader-drop');
  const fileInput = container.querySelector('#uploader-input');
  if (dropZone && fileInput) {
    dropZone.addEventListener('click', () => fileInput.click());
    ['dragover', 'dragleave', 'drop'].forEach((evt) => {
      dropZone.addEventListener(evt, (e) => {
        e.preventDefault();
        dropZone.classList.toggle('dragover', evt === 'dragover');
      });
    });
    dropZone.addEventListener('drop', (e) => handleFiles(e.dataTransfer.files, container));
    fileInput.addEventListener('change', (e) => handleFiles(e.target.files, container));
  }
  container.querySelectorAll('[data-remove-file]').forEach((btn) => {
    btn.addEventListener('click', () => {
      submitState.files.splice(Number(btn.dataset.removeFile), 1);
      rerenderSubmitStep(container);
    });
  });

  container.querySelector('[data-action="submit-back"]')?.addEventListener('click', () => {
    if (submitState.step > 1) { submitState.step--; rerenderSubmitStep(container, true); }
  });
  container.querySelector('[data-action="submit-next"]')?.addEventListener('click', async () => {
    if (submitState.step === 1 && (!submitState.building || !submitState.category)) {
      addToast('Please select a building and category.', 'warning'); return;
    }
    if (submitState.step === 2 && (!submitState.title.trim() || !submitState.description.trim())) {
      addToast('Please fill in a title and description.', 'warning'); return;
    }
    if (submitState.step === 2) {
      const box = container.querySelector('#ai-preview-box');
      if (box) box.innerHTML = `<div class="alert alert-info mt-2">Running AI assessment…</div>`;
      submitState.ai = await getAIAssessment({ title: submitState.title, description: submitState.description });
      if (!submitState.category) submitState.category = submitState.ai.category;
    }
    submitState.step++;
    rerenderSubmitStep(container, true);
  });
  container.querySelector('[data-action="submit-final"]')?.addEventListener('click', () => {
    const ai = submitState.ai || {};
    const report = reportsStore.addReport({
      title: submitState.title,
      description: submitState.description,
      category: submitState.category || ai.category || 'Other',
      building: submitState.building,
      room: submitState.room,
      severity: ai.severity || 'Minor',
      department: ai.department || 'Campus Maintenance',
      anonymous: submitState.anonymous,
      reporter: submitState.anonymous ? 'Anonymous' : auth.user.name,
      language: langStore.lang,
      aiConfidence: ai.confidence || 70,
      isAnomaly: !!ai.anomaly,
      isDuplicate: !!ai.possibleDuplicate,
      images: submitState.files.length,
    });
    addToast(`Report ${report.id} submitted successfully.`, 'success');
    resetSubmitState();
    navigate(`/reports/${report.id}`);
  });
}

function handleFiles(fileList, container) {
  const files = Array.from(fileList || []).slice(0, 5 - submitState.files.length);
  let pending = files.length;
  if (!pending) return;
  files.forEach((file) => {
    const reader = new FileReader();
    reader.onload = () => {
      submitState.files.push({ name: file.name, dataUrl: reader.result, file });
      pending--;
      if (pending === 0) rerenderSubmitStep(container);
    };
    reader.readAsDataURL(file);
  });
}

function rerenderSubmitStep(container, fullStepChange = false) {
  const body = container.querySelector('#submit-step-body');
  if (fullStepChange) {
    // step changed: re-render the whole page (updates progress track + buttons too)
    container.innerHTML = SubmitReport.render();
    wireSubmitStep(container);
  } else if (body) {
    body.innerHTML = renderStep();
    wireSubmitStep(container);
  }
}

/* =========================================================================
   REPORT TRACKING (student's own reports, searchable)
   ========================================================================= */
const trackingState = { q: '', status: 'All' };

export const ReportTracking = {
  render() {
    const user = auth.user;
    const mine = reportsStore.reports.filter((r) => r.reporter === user.name || r.reporter === 'Anonymous');
    const source = mine.length ? mine : reportsStore.reports;
    const filtered = source.filter((r) => {
      const matchesQ = !trackingState.q || `${r.title} ${r.id}`.toLowerCase().includes(trackingState.q.toLowerCase());
      return matchesQ && (trackingState.status === 'All' || r.status === trackingState.status);
    });
    return `
      ${pageHeader({ title: 'Report Tracking', subtitle: 'Track the status of reports you have submitted.' })}
      <div class="card mb-6 grid grid-2" style="gap:.75rem">
        <div>
          <label class="field-label">Search</label>
          <input class="input" type="text" id="track-search" placeholder="Search by title or ID..." value="${esc(trackingState.q)}" />
        </div>
        ${selectField('Status', trackingState.status, STATUSES, { name: 'status' })}
      </div>
      <div class="space-y">
        ${filtered.map((r) => reportCard(r)).join('') || `<div class="empty-state">No reports match your filters.</div>`}
      </div>
    `;
  },
  wire(container) {
    wireReportCardLinks(container);
    const search = container.querySelector('#track-search');
    search.addEventListener('input', () => { trackingState.q = search.value; rerenderTracking(container); });
    const statusSel = container.querySelector('[data-field="status"]');
    statusSel.addEventListener('change', () => { trackingState.status = statusSel.value; rerenderTracking(container); });
  },
};

function rerenderTracking(container) {
  container.innerHTML = ReportTracking.render();
  ReportTracking.wire(container);
  container.querySelector('#track-search').focus();
  const val = container.querySelector('#track-search').value;
  container.querySelector('#track-search').setSelectionRange(val.length, val.length);
}

/* =========================================================================
   REPORT DETAILS
   ========================================================================= */
export const ReportDetails = {
  render(params) {
    const report = [...reportsStore.reports, ...DEMO_REPORTS].find((r) => r.id === params.id);
    if (!report) {
      return `${pageHeader({ title: 'Report Not Found' })}<div class="empty-state">We couldn't find report <strong>${esc(params.id)}</strong>. <a href="#/report-tracking" class="btn-link">Back to tracking</a></div>`;
    }
    const role = auth.user?.role;
    const canManage = role === 'admin' || role === 'facilities';
    return `
      ${pageHeader({
        title: report.title,
        subtitle: `${report.id} · ${report.building}${report.room ? ' · ' + report.room : ''}`,
        actionHtml: `<a href="javascript:history.back()" class="btn btn-outline btn-sm">Back</a>`,
      })}
      <div class="grid grid-lg-3">
        <div class="space-y">
          <div class="card">
            <div class="flex gap-2 flex-wrap mb-3">${statusBadge(report.status)}${severityBadge(report.severity)}
              ${report.isAnomaly ? '<span class="badge badge-anomaly">Anomaly</span>' : ''}
              ${report.isDuplicate ? `<span class="badge badge-dup">Duplicate of ${esc(report.duplicateOf || '')}</span>` : ''}
            </div>
            <p style="line-height:1.6">${esc(report.description)}</p>
          </div>

          <div class="card">
            <h3 style="margin:0 0 .75rem;font-weight:600">Evidence</h3>
            ${evidenceGrid(report.images, report.id.length)}
          </div>

          <div class="card">
            <h3 style="margin:0 0 1rem;font-weight:600">Status Timeline</h3>
            ${timeline(report.timeline)}
          </div>

          <div class="card">
            <h3 style="margin:0 0 1rem;font-weight:600">Comments</h3>
            <div class="space-y-sm" id="comments-list">
              ${(report.comments || []).map((c) => `
                <div class="card" style="background:var(--bg-soft);padding:.75rem">
                  <div class="flex justify-between"><strong style="font-size:.85rem">${esc(c.author)}</strong><span class="muted" style="font-size:.75rem">${esc(c.date)}</span></div>
                  <div style="font-size:.9rem;margin-top:.25rem">${esc(c.text)}</div>
                </div>`).join('') || '<p class="muted" style="font-size:.9rem">No comments yet.</p>'}
            </div>
            <form id="comment-form" class="flex gap-2 mt-3">
              <input class="input" type="text" name="comment" placeholder="Add a comment..." required />
              <button class="btn btn-primary" type="submit">Post</button>
            </form>
          </div>
        </div>

        <div class="space-y">
          <div class="card">
            <h3 style="margin:0 0 .75rem;font-weight:600">Details</h3>
            <div class="space-y-sm" style="font-size:.9rem">
              <div class="flex justify-between"><span class="muted">Category</span><span>${esc(report.category)}</span></div>
              <div class="flex justify-between"><span class="muted">Department</span><span>${esc(report.department)}</span></div>
              <div class="flex justify-between"><span class="muted">Reported by</span><span>${report.anonymous ? 'Anonymous' : esc(report.reporter)}</span></div>
              <div class="flex justify-between"><span class="muted">Date filed</span><span>${esc(report.date)}</span></div>
              <div class="flex justify-between"><span class="muted">AI confidence</span><span>${report.aiConfidence ?? '—'}%</span></div>
            </div>
          </div>
          ${canManage ? `
          <div class="card">
            <h3 style="margin:0 0 .75rem;font-weight:600">Manage Case</h3>
            <label class="field-label">Status</label>
            <select class="input mb-2" id="manage-status">
              ${STATUSES.map((s) => `<option value="${esc(s)}" ${s === report.status ? 'selected' : ''}>${esc(s)}</option>`).join('')}
            </select>
            <button class="btn btn-primary w-full" id="manage-save">Update Status</button>
          </div>` : ''}
        </div>
      </div>
    `;
  },
  wire(container, params) {
    const commentForm = container.querySelector('#comment-form');
    if (commentForm) {
      commentForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const text = fd.get('comment').trim();
        if (!text) return;
        reportsStore.addComment(params.id, auth.user.name, text);
        addToast('Comment added.', 'success');
        rerenderDetails(container, params);
      });
    }
    const saveBtn = container.querySelector('#manage-save');
    if (saveBtn) {
      saveBtn.addEventListener('click', () => {
        const status = container.querySelector('#manage-status').value;
        reportsStore.updateReport(params.id, { status });
        addToast(`${params.id} updated to "${status}".`, 'success');
        rerenderDetails(container, params);
      });
    }
  },
};

function rerenderDetails(container, params) {
  container.innerHTML = ReportDetails.render(params);
  ReportDetails.wire(container, params);
}

/* =========================================================================
   FACILITIES DASHBOARD
   ========================================================================= */
let facilitiesModal = null; // { type: 'evidence'|'update', report }

export const FacilitiesDashboard = {
  render() {
    const reports = reportsStore.reports;
    const assigned = reports.filter((r) => ['Assigned', 'In Progress', 'Waiting for Information', 'Resolved', 'Closed'].includes(r.status));
    const assignedToMe = assigned.length ? assigned : reports;
    const inProgress = assignedToMe.filter((r) => r.status === 'In Progress').length;
    const completed = assignedToMe.filter((r) => ['Resolved', 'Closed'].includes(r.status)).length;

    return `
      ${pageHeader({ title: 'Facilities Staff Dashboard', subtitle: 'Manage your assigned repair tasks.' })}
      <div class="grid grid-4-lg grid-4 mb-6">
        ${dashboardCard({ label: 'Assigned to me', value: assignedToMe.length, iconSvg: 'Assigned' })}
        ${dashboardCard({ label: 'In Progress', value: inProgress, iconSvg: 'Active', iconClass: 'amber' })}
        ${dashboardCard({ label: 'Completed', value: completed, iconSvg: 'Done' })}
        ${dashboardCard({ label: 'Avg. Repair Time', value: '2.1d', iconSvg: 'Time', iconClass: 'amber' })}
      </div>
      <h2 style="font-weight:600;font-size:1.1rem;margin-bottom:.75rem">Assigned Reports</h2>
      <div class="space-y">
        ${assignedToMe.map((r) => `
          <div class="card" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:1rem">
            <div>
              <div class="flex items-center gap-2 mb-1 flex-wrap">
                <span class="mono brand-text" style="font-size:.75rem">${esc(r.id)}</span>
                ${statusBadge(r.status)}${severityBadge(r.severity)}
              </div>
              <div style="font-weight:600">${esc(r.title)}</div>
              <div class="muted" style="font-size:.875rem">${esc(r.building)} · ${esc(r.room || '')} · <span class="brand-text">${esc(r.department)}</span></div>
            </div>
            <div class="flex gap-2 flex-wrap">
              <button class="btn btn-outline btn-sm" data-action="view-report" data-id="${esc(r.id)}">View</button>
              <button class="btn btn-outline btn-sm" data-action="fac-evidence" data-id="${esc(r.id)}">Evidence</button>
              <button class="btn btn-primary btn-sm" data-action="fac-update" data-id="${esc(r.id)}">Update Task</button>
              ${!['Resolved', 'Closed'].includes(r.status) ? `<button class="btn btn-success btn-sm" data-action="fac-complete" data-id="${esc(r.id)}">Complete</button>` : ''}
            </div>
          </div>`).join('')}
      </div>
      <div id="facilities-modal-slot"></div>
    `;
  },
  wire(container) {
    wireReportCardLinks(container);
    container.querySelectorAll('[data-action="fac-evidence"]').forEach((btn) =>
      btn.addEventListener('click', () => { facilitiesModal = { type: 'evidence', id: btn.dataset.id }; renderFacilitiesModal(container); }));
    container.querySelectorAll('[data-action="fac-update"]').forEach((btn) =>
      btn.addEventListener('click', () => { facilitiesModal = { type: 'update', id: btn.dataset.id }; renderFacilitiesModal(container); }));
    container.querySelectorAll('[data-action="fac-complete"]').forEach((btn) =>
      btn.addEventListener('click', () => {
        reportsStore.updateReport(btn.dataset.id, { status: 'Resolved' });
        addToast(`${btn.dataset.id} marked as completed.`, 'success');
        rerenderFacilities(container);
      }));
  },
};

function renderFacilitiesModal(container) {
  const slot = container.querySelector('#facilities-modal-slot');
  if (!facilitiesModal) { slot.innerHTML = ''; return; }
  const report = reportsStore.reports.find((r) => r.id === facilitiesModal.id);
  if (facilitiesModal.type === 'evidence') {
    slot.innerHTML = modal({
      id: 'fac-evidence', title: `Evidence — ${report.id}`,
      bodyHtml: evidenceGrid(report.images, report.id.length),
    });
  } else {
    slot.innerHTML = modal({
      id: 'fac-update', title: `Update ${report.id}`,
      bodyHtml: `
        <div class="stack-form">
          <div>
            <label class="field-label">Task Status</label>
            <select class="input" id="fac-status">${STATUSES.map((s) => `<option ${s === report.status ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select>
          </div>
          <div>
            <label class="field-label">Repair Notes</label>
            <textarea class="input" id="fac-note" rows="4" placeholder="Describe the repair work done..."></textarea>
          </div>
        </div>`,
      footerHtml: `<button class="btn btn-outline" data-action="close-modal">Cancel</button><button class="btn btn-primary" id="fac-save">Save Update</button>`,
    });
    slot.querySelector('#fac-save').addEventListener('click', () => {
      const status = slot.querySelector('#fac-status').value;
      const note = slot.querySelector('#fac-note').value.trim();
      reportsStore.updateReport(report.id, { status });
      if (note) reportsStore.addComment(report.id, 'Facilities Staff', note);
      addToast(`${report.id} updated to "${status}".`, 'success');
      facilitiesModal = null;
      rerenderFacilities(container);
    });
  }
  wireModalClose(slot, () => { facilitiesModal = null; slot.innerHTML = ''; });
}

function rerenderFacilities(container) {
  container.innerHTML = FacilitiesDashboard.render();
  FacilitiesDashboard.wire(container);
}

function wireModalClose(scope, onClose) {
  scope.querySelectorAll('[data-action="close-modal"]').forEach((b) => b.addEventListener('click', onClose));
  const overlay = scope.querySelector('[data-modal-overlay]');
  if (overlay) overlay.addEventListener('click', (e) => { if (e.target === overlay) onClose(); });
}

/* =========================================================================
   ADMIN DASHBOARD
   ========================================================================= */
export const AdminDashboard = {
  render() {
    const display = [...DEMO_REPORTS, ...reportsStore.reports];
    const total = display.length;
    const newReports = display.filter((r) => r.status === 'Submitted').length;
    const critical = display.filter((r) => r.severity === 'Critical').length;
    const inProgress = display.filter((r) => r.status === 'In Progress').length;
    const resolved = display.filter((r) => ['Resolved', 'Closed'].includes(r.status)).length;

    const byCategory = CATEGORIES
      .map((c) => ({ category: c.replace(' Issue', '').replace(' Concern', ''), count: display.filter((r) => r.category === c).length }))
      .filter((d) => d.count > 0);
    const bySeverity = SEVERITIES.map((s) => ({ name: s, value: display.filter((r) => r.severity === s).length })).reverse();
    const criticalReports = display.filter((r) => r.severity === 'Critical').slice(0, 3);
    const anomalies = display.filter((r) => r.isAnomaly);
    const duplicates = display.filter((r) => r.isDuplicate);

    return `
      ${pageHeader({ title: 'Admin Dashboard', subtitle: 'Overview of ICT Building reports and maintenance trends.' })}
      <div class="grid grid-5 mb-6">
        ${dashboardCard({ label: 'Total Reports', value: total, iconSvg: 'Total', trend: '14% vs last month' })}
        ${dashboardCard({ label: 'New Reports', value: newReports, iconSvg: 'New', iconClass: 'sky', trend: '6% vs last month' })}
        ${dashboardCard({ label: 'Critical Reports', value: critical, iconSvg: 'Critical', iconClass: 'red', trend: '3% vs last month' })}
        ${dashboardCard({ label: 'In Progress', value: inProgress, iconSvg: 'Active', iconClass: 'amber', trend: '5% vs last month' })}
        ${dashboardCard({ label: 'Resolved Reports', value: resolved, iconSvg: 'Done', trend: '9% vs last month' })}
      </div>
      <div class="grid grid-lg-2 mb-6">
        <div class="card">
          <h3 class="chart-title">Reports by Category</h3>
          <p class="chart-sub">Distribution across concern types</p>
          ${barChartHorizontal(byCategory, { key: 'count', labelKey: 'category' })}
        </div>
        <div class="card">
          <h3 class="chart-title">Damage Severity Distribution</h3>
          <p class="chart-sub">By severity level</p>
          ${pieChart(bySeverity, SEV_COLORS)}
        </div>
      </div>
      <div class="card mb-6">
        <h3 class="chart-title">Monthly Submissions</h3>
        <p class="chart-sub">Reports over the year</p>
        ${lineChart(MONTHLY_TRENDS)}
      </div>
      <div class="grid grid-lg-2">
        <div>
          <h3 style="font-weight:600;margin-bottom:.75rem">Recent Critical Reports</h3>
          <div class="space-y">
            ${criticalReports.map((r) => reportCard(r)).join('') || '<p class="muted" style="font-size:.9rem">No critical reports right now.</p>'}
          </div>
        </div>
        <div class="space-y">
          <div class="card">
            <h3 style="font-weight:600;margin-bottom:.75rem">Anomaly Alerts</h3>
            <div class="space-y-sm">
              ${anomalies.map((r) => `<button class="w-full flex items-center justify-between" style="text-align:left;background:var(--bg-soft);border:none;border-radius:.8rem;padding:.5rem .75rem;font-size:.9rem;color:var(--white)" data-action="view-report" data-id="${esc(r.id)}"><span>${esc(r.id)} — ${esc(r.title)}</span><span style="color:var(--red);font-size:.75rem">Flagged</span></button>`).join('') || '<p class="muted" style="font-size:.9rem">No anomalies detected.</p>'}
            </div>
          </div>
          <div class="card">
            <h3 style="font-weight:600;margin-bottom:.75rem">Possible Duplicate Reports</h3>
            <div class="space-y-sm">
              ${duplicates.map((r) => `<button class="w-full flex items-center justify-between" style="text-align:left;background:var(--bg-soft);border:none;border-radius:.8rem;padding:.5rem .75rem;font-size:.9rem;color:var(--white)" data-action="view-report" data-id="${esc(r.id)}"><span>${esc(r.id)} — ${esc(r.title)}</span><span style="color:var(--pink);font-size:.75rem">of ${esc(r.duplicateOf || '')}</span></button>`).join('') || '<p class="muted" style="font-size:.9rem">No possible duplicates found.</p>'}
            </div>
          </div>
        </div>
      </div>
    `;
  },
  wire(container) { wireReportCardLinks(container); },
};

/* =========================================================================
   CASE MANAGEMENT
   ========================================================================= */
const caseState = { q: '', status: 'All', category: 'All' };
let caseEditing = null;
let caseDraft = {};

export const CaseManagement = {
  render() {
    const filtered = reportsStore.reports.filter((r) => {
      const matchesQ = !caseState.q || `${r.title} ${r.id}`.toLowerCase().includes(caseState.q.toLowerCase());
      return matchesQ && (caseState.status === 'All' || r.status === caseState.status) && (caseState.category === 'All' || r.category === caseState.category);
    });
    return `
      ${pageHeader({ title: 'Case Management', subtitle: 'Assign, update, and resolve ICT Building issue reports.' })}
      <div class="card mb-6 grid grid-3" style="gap:.75rem">
        <div>
          <label class="field-label">Search</label>
          <input class="input" type="text" id="case-search" placeholder="Search by title or ID..." value="${esc(caseState.q)}" />
        </div>
        ${selectField('Status', caseState.status, STATUSES, { name: 'status' })}
        ${selectField('Category', caseState.category, CATEGORIES, { name: 'category' })}
      </div>
      <div class="card table-wrap" style="padding:0">
        <table class="data-table">
          <thead><tr><th>ID</th><th>Title</th><th>Department</th><th>Severity</th><th>Status</th><th style="text-align:right">Actions</th></tr></thead>
          <tbody>
            ${filtered.map((r) => `
              <tr>
                <td class="mono brand-text">${esc(r.id)}</td>
                <td>${esc(r.title)}</td>
                <td class="muted">${esc(r.department)}</td>
                <td>${severityBadge(r.severity)}</td>
                <td>${statusBadge(r.status)}</td>
                <td style="text-align:right">
                  <div class="flex justify-between" style="justify-content:flex-end;gap:.5rem">
                    <button class="btn btn-outline btn-sm" data-action="case-manage" data-id="${esc(r.id)}">Manage</button>
                    ${r.status !== 'Resolved' ? `<button class="btn btn-primary btn-sm" data-action="case-resolve" data-id="${esc(r.id)}">Resolve</button>` : ''}
                  </div>
                </td>
              </tr>`).join('') || `<tr><td colspan="6" class="text-center muted" style="padding:2rem">No matching cases.</td></tr>`}
          </tbody>
        </table>
      </div>
      <div id="case-modal-slot"></div>
    `;
  },
  wire(container) {
    const search = container.querySelector('#case-search');
    search.addEventListener('input', () => { caseState.q = search.value; rerenderCase(container, true); });
    container.querySelector('[data-field="status"]').addEventListener('change', (e) => { caseState.status = e.target.value; rerenderCase(container); });
    container.querySelector('[data-field="category"]').addEventListener('change', (e) => { caseState.category = e.target.value; rerenderCase(container); });
    container.querySelectorAll('[data-action="case-manage"]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const r = reportsStore.reports.find((x) => x.id === btn.dataset.id);
        caseEditing = r; caseDraft = { status: r.status, severity: r.severity, department: r.department };
        renderCaseModal(container);
      }));
    container.querySelectorAll('[data-action="case-resolve"]').forEach((btn) =>
      btn.addEventListener('click', () => {
        reportsStore.updateReport(btn.dataset.id, { status: 'Resolved' });
        addToast(`${btn.dataset.id} marked as resolved.`, 'success');
        rerenderCase(container);
      }));
  },
};

function renderCaseModal(container) {
  const slot = container.querySelector('#case-modal-slot');
  if (!caseEditing) { slot.innerHTML = ''; return; }
  slot.innerHTML = modal({
    id: 'case-manage', title: `Manage ${caseEditing.id}`,
    bodyHtml: `
      <div class="stack-form">
        <div><label class="field-label">Assign Department</label>
          <select class="input" id="case-dept">${DEPARTMENTS.map((d) => `<option ${d === caseDraft.department ? 'selected' : ''}>${esc(d)}</option>`).join('')}</select>
        </div>
        <div><label class="field-label">Status</label>
          <select class="input" id="case-status-sel">${STATUSES.map((s) => `<option ${s === caseDraft.status ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select>
        </div>
        <div><label class="field-label">Severity</label>
          <select class="input" id="case-sev">${SEVERITIES.map((s) => `<option ${s === caseDraft.severity ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select>
        </div>
      </div>`,
    footerHtml: `<button class="btn btn-outline" data-action="close-modal">Cancel</button><button class="btn btn-primary" id="case-save">Save Changes</button>`,
  });
  slot.querySelector('#case-save').addEventListener('click', () => {
    reportsStore.updateReport(caseEditing.id, {
      department: slot.querySelector('#case-dept').value,
      status: slot.querySelector('#case-status-sel').value,
      severity: slot.querySelector('#case-sev').value,
    });
    addToast(`${caseEditing.id} case updated.`, 'success');
    caseEditing = null;
    rerenderCase(container);
  });
  wireModalClose(slot, () => { caseEditing = null; slot.innerHTML = ''; });
}

function rerenderCase(container, refocusSearch = false) {
  container.innerHTML = CaseManagement.render();
  CaseManagement.wire(container);
  if (refocusSearch) {
    const s = container.querySelector('#case-search');
    s.focus(); s.setSelectionRange(s.value.length, s.value.length);
  }
}

/* =========================================================================
   ANALYTICS
   ========================================================================= */
export const Analytics = {
  render() {
    const reports = reportsStore.reports;
    const byBuilding = BUILDINGS
      .map((b) => ({ name: b.split(' ')[0], count: reports.filter((r) => r.building === b).length }))
      .sort((a, b) => b.count - a.count).slice(0, 5);
    const catMap = {};
    reports.forEach((r) => { catMap[r.category] = (catMap[r.category] || 0) + 1; });
    const byCategoryTop = Object.entries(catMap).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 5);
    const bySeverity = SEVERITIES.map((s) => ({ name: s, value: reports.filter((r) => r.severity === s).length })).reverse();
    const trending = [
      { label: 'Ceiling leaks', up: true, pct: '34%' },
      { label: 'Faulty wiring', up: true, pct: '18%' },
      { label: 'Broken chairs', up: false, pct: '12%' },
      { label: 'Restroom sanitation', up: true, pct: '27%' },
      { label: 'Loose handrails', up: true, pct: '9%' },
    ];
    return `
      ${pageHeader({ title: 'Analytics', subtitle: 'Insights into ICT Building facility concerns.' })}
      <div class="grid grid-lg-2 mb-6">
        <div class="card">
          <h3 class="chart-title">Most Reported Buildings</h3>
          <p class="chart-sub">Top 5 locations</p>
          ${barChartHorizontal(byBuilding, { key: 'count', labelKey: 'name', colors: CAT_COLORS })}
        </div>
        <div class="card">
          <h3 class="chart-title">Most Common Issues</h3>
          <p class="chart-sub">Top concern categories</p>
          ${barChartVertical(byCategoryTop, { key: 'count', labelKey: 'name', colors: CAT_COLORS, angledLabels: true })}
        </div>
      </div>
      <div class="grid grid-lg-2">
        <div class="card">
          <h3 class="chart-title">Severity Breakdown</h3>
          <p class="chart-sub">Distribution by severity</p>
          ${pieChart(bySeverity, SEV_COLORS, { donut: false })}
        </div>
        <div class="card">
          <h3 class="chart-title">Trending Campus Concerns</h3>
          <p class="chart-sub">Monthly submission trend</p>
          ${lineChart(MONTHLY_TRENDS)}
          <div class="mt-3 space-y-sm">
            ${trending.map((t) => `<div class="flex justify-between" style="font-size:.9rem"><span>${esc(t.label)}</span><span style="color:${t.up ? 'var(--red)' : 'var(--brand-400)'}">${t.up ? '▲' : '▼'} ${t.pct}</span></div>`).join('')}
          </div>
        </div>
      </div>
    `;
  },
  wire() {},
};

/* =========================================================================
   NOTIFICATIONS
   ========================================================================= */
const notifState = { filter: 'All' };
const NOTIF_ICONS = { info: 'Info', critical: 'Alert', success: 'OK', warning: 'Notice' };

export const Notifications = {
  render() {
    const filtered = reportsStore.notifications.filter((n) => {
      if (notifState.filter === 'All') return true;
      if (notifState.filter === 'Unread') return !n.read;
      return n.type === notifState.filter;
    });
    const filters = ['All', 'Unread', 'info', 'critical', 'success', 'warning'];
    return `
      ${pageHeader({
        title: 'Notifications', subtitle: 'Stay updated on your reports and building activity.',
        actionHtml: `<button class="btn btn-outline" id="mark-all-read">Mark all as read</button>`,
      })}
      <div class="flex gap-2 mb-4 flex-wrap">
        ${filters.map((f) => `<button class="btn btn-sm ${notifState.filter === f ? 'btn-primary' : 'btn-outline'}" style="border-radius:999px;text-transform:capitalize" data-filter="${f}">${f}</button>`).join('')}
      </div>
      <div class="space-y-sm">
        ${filtered.map((n) => `
          <div class="card" style="display:flex;align-items:flex-start;gap:.75rem;${n.read ? '' : 'border-color:rgba(34,197,94,.5)'}">
            <div class="stat-icon" style="width:2.25rem;height:2.25rem;background:var(--bg-soft);color:inherit">${NOTIF_ICONS[n.type] || 'Notice'}</div>
            <div style="flex:1">
              <div style="font-weight:500">${esc(n.title)}</div>
              <div class="muted" style="font-size:.9rem">${esc(n.body)}</div>
              <div class="muted" style="font-size:.75rem;margin-top:.25rem">${esc(n.date)}</div>
            </div>
            ${!n.read ? `<button class="btn-link" data-mark-read="${n.id}" style="font-size:.75rem">Mark as read</button>` : ''}
          </div>`).join('') || '<p class="muted text-center" style="padding:3rem 0">No notifications here.</p>'}
      </div>
    `;
  },
  wire(container) {
    container.querySelector('#mark-all-read').addEventListener('click', () => {
      reportsStore.markAllNotificationsRead();
      rerenderNotifications(container);
    });
    container.querySelectorAll('[data-filter]').forEach((btn) =>
      btn.addEventListener('click', () => { notifState.filter = btn.dataset.filter; rerenderNotifications(container); }));
    container.querySelectorAll('[data-mark-read]').forEach((btn) =>
      btn.addEventListener('click', () => { reportsStore.markNotificationRead(btn.dataset.markRead); rerenderNotifications(container); }));
  },
};
function rerenderNotifications(container) { container.innerHTML = Notifications.render(); Notifications.wire(container); }

/* =========================================================================
   PROFILE
   ========================================================================= */
const notifSettings = { statusUpdates: true, comments: true, criticalAlerts: true };

export const Profile = {
  render() {
    const user = auth.user;
    return `
      ${pageHeader({ title: 'Profile & Settings', subtitle: 'Manage your account, preferences, and notifications.' })}
      <div class="grid grid-lg-3">
        <div class="card" style="height:fit-content;text-align:center">
          <div class="avatar" style="width:4rem;height:4rem;font-size:1.2rem;margin:0 auto .75rem">${esc(user.initials)}</div>
          <div style="font-weight:600">${esc(user.name)}</div>
          <div class="muted" style="font-size:.9rem">${esc(user.email)}</div>
          <span class="badge" style="background:rgba(34,197,94,.15);color:var(--brand-400);margin-top:.5rem;text-transform:capitalize">${esc(user.role)}</span>
          <button id="profile-logout" class="btn btn-danger-outline w-full mt-4">Logout</button>
        </div>
        <div style="grid-column:span 2" class="space-y">
          <div class="card">
            <h3 style="font-weight:600;margin-bottom:1rem">User Information</h3>
            <div class="grid grid-2" style="font-size:.9rem">
              <div><div class="muted" style="font-size:.75rem">Full Name</div><div>${esc(user.name)}</div></div>
              <div><div class="muted" style="font-size:.75rem">Email</div><div>${esc(user.email)}</div></div>
              <div><div class="muted" style="font-size:.75rem">Role</div><div style="text-transform:capitalize">${esc(user.role)}</div></div>
            </div>
          </div>
          <div class="card">
            <h3 style="font-weight:600;margin-bottom:1rem">Preferred Language</h3>
            <div class="flex gap-2">
              ${LANGUAGES.map((l) => `<button class="btn btn-sm ${langStore.lang === l.code ? 'btn-outline' : 'btn-outline'}" style="${langStore.lang === l.code ? 'border-color:var(--brand-500);color:var(--brand-400);background:rgba(34,197,94,.1)' : ''}" data-lang="${l.code}">${esc(l.label)}</button>`).join('')}
            </div>
          </div>
          <div class="card">
            <h3 style="font-weight:600;margin-bottom:1rem">Theme Preference</h3>
            <div class="flex gap-2">
              ${['dark', 'light'].map((t) => `<button class="btn btn-sm" style="text-transform:capitalize;${themeStore.theme === t ? 'border-color:var(--brand-500);color:var(--brand-400);background:rgba(34,197,94,.1)' : 'border:1px solid var(--border)'}" data-theme-btn="${t}">${t}</button>`).join('')}
            </div>
          </div>
          <div class="card">
            <h3 style="font-weight:600;margin-bottom:1rem">Notification Settings</h3>
            <div class="space-y-sm">
              ${[['statusUpdates', 'Report status updates'], ['comments', 'New comments on my reports'], ['criticalAlerts', 'Critical report alerts']].map(([key, label]) => `
                <div class="flex justify-between items-center">
                  <span style="font-size:.9rem">${label}</span>
                  <button class="switch ${notifSettings[key] ? 'on' : ''}" data-notif-toggle="${key}"><span class="knob"></span></button>
                </div>`).join('')}
            </div>
          </div>
          <div class="card">
            <h3 style="font-weight:600;margin-bottom:1rem">Change Password</h3>
            <form id="pw-form" class="stack-form">
              <input class="input" type="password" name="current" placeholder="Current password" />
              <input class="input" type="password" name="next" placeholder="New password" />
              <input class="input" type="password" name="confirm" placeholder="Confirm new password" />
              <button class="btn btn-primary" type="submit">Update Password</button>
            </form>
          </div>
        </div>
      </div>
    `;
  },
  wire(container) {
    container.querySelector('#profile-logout').addEventListener('click', () => { auth.logout(); navigate('/'); });
    container.querySelectorAll('[data-lang]').forEach((btn) => btn.addEventListener('click', () => { langStore.set(btn.dataset.lang); rerenderProfile(container); }));
    container.querySelectorAll('[data-theme-btn]').forEach((btn) => btn.addEventListener('click', () => { themeStore.set(btn.dataset.themeBtn); rerenderProfile(container); }));
    container.querySelectorAll('[data-notif-toggle]').forEach((btn) => btn.addEventListener('click', () => {
      const key = btn.dataset.notifToggle; notifSettings[key] = !notifSettings[key]; rerenderProfile(container);
    }));
    container.querySelector('#pw-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const current = fd.get('current'), next = fd.get('next'), confirm = fd.get('confirm');
      if (!current || !next) return addToast('Please fill in all password fields.', 'warning');
      if (next !== confirm) return addToast('New passwords do not match.', 'warning');
      addToast('Password updated successfully (simulated).', 'success');
      e.target.reset();
    });
  },
};
function rerenderProfile(container) { container.innerHTML = Profile.render(); Profile.wire(container); }

/* =========================================================================
   HELP
   ========================================================================= */
const FAQS = [
  { q: 'How do I submit a report?', a: 'Go to Submit Report from the sidebar, fill in the details across each step, and confirm on the review screen.' },
  { q: 'Can I edit a report after submitting?', a: 'In this demo, reports cannot be edited after submission, but you can add comments with additional information.' },
  { q: 'How is severity determined?', a: 'Severity is estimated by the AI assessment based on your title and description. Staff can adjust it during case management.' },
  { q: 'Who can see anonymous reports?', a: 'Anonymous reports hide your name from staff and admins reviewing the case, though the system still tracks the report internally.' },
  { q: 'What do I do in an emergency?', a: 'UD-Fix is for non-emergency facility and safety concerns. For emergencies, contact the ICT Building security desk or emergency services directly.' },
];
let openFaq = null;

export const Help = {
  render() {
    return `
      ${pageHeader({ title: 'Help & Support', subtitle: 'Answers to common questions and ways to reach us.' })}
      <div class="grid grid-lg-3">
        <div style="grid-column:span 2" class="space-y-sm">
          ${FAQS.map((f, i) => `
            <div class="card faq-item" style="padding:0">
              <button class="faq-q" data-faq="${i}"><span>${esc(f.q)}</span><span class="chevron ${openFaq === i ? 'open' : ''}">▾</span></button>
              ${openFaq === i ? `<div class="faq-a">${esc(f.a)}</div>` : ''}
            </div>`).join('')}
        </div>
        <div class="card" style="height:fit-content">
          <h3 style="font-weight:600;margin-bottom:1rem">Contact Support</h3>
          <div class="muted space-y-sm" style="font-size:.9rem">
            <div>support@udfix.edu.ph</div>
            <div>(046) 000-0000</div>
            <div>ICT Building Support Office</div>
          </div>
        </div>
      </div>
    `;
  },
  wire(container) {
    container.querySelectorAll('[data-faq]').forEach((btn) => btn.addEventListener('click', () => {
      const i = Number(btn.dataset.faq);
      openFaq = openFaq === i ? null : i;
      container.innerHTML = Help.render();
      Help.wire(container);
    }));
  },
};

/* =========================================================================
   NOT FOUND
   ========================================================================= */
export const NotFound = {
  render() {
    return `
      <div class="auth-shell" style="flex-direction:column">
        <div class="stat-icon red" style="width:4rem;height:4rem;font-size:1.5rem;margin-bottom:1rem">404</div>
        <h1 style="font-size:3rem;font-weight:800;margin:0 0 .5rem">404</h1>
        <p class="muted mb-4">The page you're looking for doesn't exist or has been moved.</p>
        <a href="#/" class="btn btn-primary">Back to Home</a>
      </div>`;
  },
  wire() {},
};
