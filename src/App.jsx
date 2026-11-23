import React, { useEffect, useLayoutEffect } from 'react';
import { Routes, Route, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import ProtectedLayout from './components/ProtectedLayout.jsx';
import { useAuth } from './context/AuthContext.jsx';
import { authLinkType } from './lib/supabase';

import Landing from './pages/Landing.jsx';
import Login from './pages/Login.jsx';
import ForgotPassword from './pages/ForgotPassword.jsx';
import PasswordReset from './pages/PasswordReset.jsx';
import VerifySignIn from './pages/VerifySignIn.jsx';
import AdminAccounts from './pages/AdminAccounts.jsx';
import StudentDashboard from './pages/StudentDashboard.jsx';
import SubmitReport from './pages/SubmitReport.jsx';
import ReportTracking from './pages/ReportTracking.jsx';
import ReportDetails from './pages/ReportDetails.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import CaseManagement from './pages/CaseManagement.jsx';
import Analytics from './pages/Analytics.jsx';
import Notifications from './pages/Notifications.jsx';
import Profile from './pages/Profile.jsx';
import Help from './pages/Help.jsx';
import NotFound from './pages/NotFound.jsx';

// BrowserRouter keeps the old scroll position between pages; start each page at the top.
// Runs before paint and skips the smooth scrolling set in index.css, so a new page never
// shows at the old position or visibly scrolls up.
function ScrollToTop() {
  const { pathname } = useLocation();
  useLayoutEffect(() => { window.scrollTo({ top: 0, left: 0, behavior: 'instant' }); }, [pathname]);
  return null;
}

// A reset or invite link that Supabase sent somewhere else (e.g. the home page, when the
// page isn't in its Redirect URLs list) still opens the "choose a password" page. Waits
// until the session is loaded, so supabase-js has already read the tokens from the URL,
// and runs once per page load.
const AUTH_LINK_PAGES = { recovery: '/reset-password', invite: '/set-password' };
let pendingAuthLink = authLinkType;

function AuthLinkRedirect() {
  const { isLoading, authUser } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  useEffect(() => {
    if (isLoading || !pendingAuthLink) return;
    const page = AUTH_LINK_PAGES[pendingAuthLink];
    pendingAuthLink = null;
    if (authUser && pathname !== page) navigate(page, { replace: true });
  }, [isLoading, authUser, pathname, navigate]);
  return null;
}

// Admins are the FMO staff and use the /admin pages. Every other account has the 'student'
// role, whether it's labelled Student, Faculty or Staff, and all of them share these pages.
function StudentRoute() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'admin') return <Navigate to="/admin/dashboard" replace />;
  return <Outlet />;
}

function AdminRoute() {
  const { user } = useAuth();

  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'admin') return <Navigate to="/dashboard" replace />;

  return <Outlet />;
}

// The admin report list was merged into Case Management. Old links keep their filters and
// open every report (the "All" tab), the way the old list did.
function AdminReportsRedirect() {
  const { search } = useLocation();
  const params = new URLSearchParams(search);
  if (!params.has('view')) params.set('view', 'all');
  return <Navigate to={`/admin/cases?${params}`} replace />;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <AuthLinkRedirect />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        {/* One sign-in page for everyone; old admin sign-in links land there. */}
        <Route path="/admin/login" element={<Navigate to="/login" replace />} />
        <Route path="/admin-login" element={<Navigate to="/login" replace />} />
        {/* No registration: admins invite accounts from the Accounts page. Old links land on sign-in. */}
        <Route path="/register" element={<Navigate to="/login" replace />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<PasswordReset />} />
        {/* Invite links from the Accounts page land here to choose a password. */}
        <Route path="/set-password" element={<PasswordReset mode="invite" />} />
        {/* Second sign-in step: a code by email or from an authenticator app. */}
        <Route path="/verify" element={<VerifySignIn />} />

        <Route element={<ProtectedLayout />}>
          <Route element={<StudentRoute />}>
            <Route path="/dashboard" element={<StudentDashboard />} />
            <Route path="/submit-report" element={<SubmitReport />} />
            <Route path="/report-tracking" element={<ReportTracking />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/help" element={<Help />} />
            <Route path="/notifications" element={<Notifications />} />
          </Route>

          <Route path="/reports/:id" element={<ReportDetails />} />

          <Route element={<AdminRoute />}>
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/admin/reports" element={<AdminReportsRedirect />} />
            <Route path="/admin/analytics" element={<Analytics />} />
            <Route path="/admin/accounts" element={<AdminAccounts />} />
            <Route path="/admin/cases" element={<CaseManagement />} />
            <Route path="/admin/case-management" element={<CaseManagement />} />
            {/* The Repair Queue was merged into Case Management; old links still work. */}
            <Route path="/admin/repair-queue" element={<Navigate to="/admin/cases" replace />} />
            <Route path="/admin/facilities-staff" element={<Navigate to="/admin/cases" replace />} />
            <Route path="/admin/notifications" element={<Notifications />} />
            <Route path="/admin/profile" element={<Profile />} />
            <Route path="/admin/help" element={<Help />} />
            <Route path="/admin-dashboard" element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="/case-management" element={<Navigate to="/admin/cases" replace />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}
