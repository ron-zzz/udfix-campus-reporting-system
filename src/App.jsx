import React from 'react';
import { Routes, Route } from 'react-router-dom';
import ProtectedLayout from './components/ProtectedLayout.jsx';

import Landing from './pages/Landing.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import ForgotPassword from './pages/ForgotPassword.jsx';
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

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />

      <Route element={<ProtectedLayout />}>
        <Route path="/dashboard" element={<StudentDashboard />} />
        <Route path="/submit-report" element={<SubmitReport />} />
        <Route path="/report-tracking" element={<ReportTracking />} />
        <Route path="/reports/:id" element={<ReportDetails />} />
        <Route path="/facilities-dashboard" element={<FacilitiesDashboard />} />
        <Route path="/admin-dashboard" element={<AdminDashboard />} />
        <Route path="/case-management" element={<CaseManagement />} />
        <Route path="/analytics" element={<Analytics />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/help" element={<Help />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
