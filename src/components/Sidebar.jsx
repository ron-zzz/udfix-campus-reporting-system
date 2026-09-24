import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutGrid, FilePlus2, ListChecks, BarChart3, ShieldCheck, Wrench,
  ArrowLeftCircle, ClipboardList, Bell, Settings, HelpCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const linksByRole = {
  student: [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutGrid },
    { to: '/submit-report', label: 'Submit Report', icon: FilePlus2 },
    { to: '/report-tracking', label: 'Report Tracking', icon: ListChecks },
    { to: '/analytics', label: 'Analytics', icon: BarChart3 },
    { to: '/notifications', label: 'Notifications', icon: Bell },
  ],
  admin: [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutGrid },
    { to: '/submit-report', label: 'Submit Report', icon: FilePlus2 },
    { to: '/report-tracking', label: 'Report Tracking', icon: ListChecks },
    { to: '/analytics', label: 'Analytics', icon: BarChart3 },
    { to: '/admin-dashboard', label: 'Admin Dashboard', icon: ShieldCheck },
    { to: '/case-management', label: 'Case Management', icon: ClipboardList },
    { to: '/facilities-dashboard', label: 'Facilities Staff', icon: Wrench },
    { to: '/notifications', label: 'Notifications', icon: Bell },
  ],
  facilities: [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutGrid },
    { to: '/submit-report', label: 'Submit Report', icon: FilePlus2 },
    { to: '/report-tracking', label: 'Report Tracking', icon: ListChecks },
    { to: '/analytics', label: 'Analytics', icon: BarChart3 },
    { to: '/facilities-dashboard', label: 'Facilities Staff', icon: Wrench },
    { to: '/notifications', label: 'Notifications', icon: Bell },
  ],
};

export default function Sidebar({ onNavigate }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const links = linksByRole[user?.role] || linksByRole.student;

  return (
    <div className="h-full flex flex-col bg-bg border-r border-border">
      <div className="flex items-center gap-2 px-5 h-16 shrink-0">
        <div className="w-8 h-8 rounded-lg bg-brand-500 text-black flex items-center justify-center font-bold">
          <ShieldCheck size={18} />
        </div>
        <div>
          <div className="font-bold leading-tight">SafeSumbong</div>
          <div className="text-xs text-muted leading-tight">DLSU-D</div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition ${
                isActive ? 'bg-brand-600 text-white' : 'text-muted hover:bg-bg-soft hover:text-white'
              }`
            }
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
        <div className="pt-2 mt-2 border-t border-border space-y-1">
          <NavLink
            to="/profile"
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition ${
                isActive ? 'bg-brand-600 text-white' : 'text-muted hover:bg-bg-soft hover:text-white'
              }`
            }
          >
            <Settings size={18} /> Profile & Settings
          </NavLink>
          <NavLink
            to="/help"
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition ${
                isActive ? 'bg-brand-600 text-white' : 'text-muted hover:bg-bg-soft hover:text-white'
              }`
            }
          >
            <HelpCircle size={18} /> Help
          </NavLink>
          <button
            onClick={() => navigate('/')}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-muted hover:bg-bg-soft hover:text-white transition"
          >
            <ArrowLeftCircle size={18} /> Back to Site
          </button>
        </div>
      </nav>

      <div className="p-4 m-3 mb-4 bg-bg-soft border border-border rounded-2xl text-xs">
        <div className="font-semibold mb-1">Need help?</div>
        <div className="text-muted">Visit the Physical Plant Office or contact campus maintenance.</div>
      </div>
    </div>
  );
}
