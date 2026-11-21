import React, { useEffect } from 'react';
import { Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import ProtectedLayout from './components/ProtectedLayout.jsx';
import { useAuth } from './context/AuthContext.jsx';

import Landing from './pages/Landing.jsx';
import Login from './pages/Login.jsx';
import AdminLogin from './pages/AdminLogin.jsx';
import Register from './pages/Register.jsx';
import ForgotPassword from './pages/ForgotPassword.jsx';
import PasswordReset from './pages/PasswordReset.jsx';
import StudentDashboard from './pages/StudentDashboard.jsx';
import SubmitReport from './pages/SubmitReport.jsx';
import ReportTracking from './pages/ReportTracking.jsx';
import ReportDetails from './pages/ReportDetails.jsx';
import FacilitiesDashboard from './pages/FacilitiesDashboard.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import CaseManagement from './pages/CaseManagement.jsx';
import Analytics from './pages/Analytics.jsx';
import Notifications from './pages/Notifications.jsx';
import Profile from './pages/Profile.jsx';
import Help from './pages/Help.jsx';
import NotFound from './pages/NotFound.jsx';

// BrowserRouter keeps the old scroll position between pages; start each page at the top.
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

function StudentRoute() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'student') return <Outlet />;
  return <Navigate to={user.role === 'admin' ? '/admin/dashboard' : '/facilities-dashboard'} replace />;
}

function AdminRoute() {
  const { user } = useAuth();

  if (!user) return <Navigate to="/admin/login" replace />;
  if (user.role !== 'admin') return <Navigate to={user.role === 'facilities' ? '/facilities-dashboard' : '/dashboard'} replace />;

  return <Outlet />;
}

function FacilitiesRoute() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'facilities') return <Outlet />;
  return <Navigate to={user.role === 'admin' ? '/admin/dashboard' : '/dashboard'} replace />;
}

function StudentOrFacilitiesRoute() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'admin') return <Navigate to="/admin/dashboard" replace />;
  return <Outlet />;
}

function StudentBlockedRoute() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'student') return <Navigate to="/dashboard" replace />;
  if (user.role === 'admin') return <Navigate to="/admin/dashboard" replace />;
  return <Outlet />;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin-login" element={<AdminLogin />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<PasswordReset />} />

        <Route element={<ProtectedLayout />}>
          <Route element={<StudentRoute />}>
            <Route path="/dashboard" element={<StudentDashboard />} />
          </Route>

          <Route element={<StudentOrFacilitiesRoute />}>
            <Route path="/submit-report" element={<SubmitReport />} />
            <Route path="/report-tracking" element={<ReportTracking />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/help" element={<Help />} />
            <Route path="/notifications" element={<Notifications />} />
          </Route>

          <Route element={<StudentBlockedRoute />}>
            <Route path="/analytics" element={<Analytics />} />
          </Route>

          <Route path="/reports/:id" element={<ReportDetails />} />

          <Route element={<FacilitiesRoute />}>
            <Route path="/facilities-dashboard" element={<FacilitiesDashboard />} />
          </Route>

          <Route element={<AdminRoute />}>
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/admin/reports" element={<ReportTracking />} />
            <Route path="/admin/analytics" element={<Analytics />} />
            <Route path="/admin/cases" element={<CaseManagement />} />
            <Route path="/admin/case-management" element={<CaseManagement />} />
            <Route path="/admin/facilities-staff" element={<FacilitiesDashboard />} />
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
