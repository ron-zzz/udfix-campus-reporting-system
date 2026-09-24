import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, Mail, Lock, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

function AuthShell({ children, title, subtitle }) {
  return (
    <div className="min-h-screen bg-bg text-white flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Link to="/" className="flex items-center gap-2 justify-center mb-8">
          <div className="w-9 h-9 rounded-lg bg-brand-500 text-black flex items-center justify-center">
            <ShieldCheck size={20} />
          </div>
          <span className="font-bold text-lg">SafeSumbong</span>
        </Link>
        <div className="bg-bg-card border border-border rounded-2xl p-6 sm:p-8">
          <h1 className="text-2xl font-bold mb-1">{title}</h1>
          <p className="text-muted text-sm mb-6">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}

export default function Login() {
  const { login } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPw, setShowPw] = useState(false);
  const [errors, setErrors] = useState({});

  const submit = (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.email) errs.email = 'Email is required.';
    if (!form.password) errs.password = 'Password is required.';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const res = login(form.email, form.password);
    if (res.ok) {
      addToast(`Welcome back, ${res.user.name.split(' ')[0]}!`, 'success');
      navigate('/dashboard');
    } else {
      setErrors({ form: res.error });
    }
  };

  const quickFill = (role) => {
    const creds = {
      student: ['student@dlsud.edu.ph', 'student123'],
      admin: ['admin@dlsud.edu.ph', 'admin123'],
      facilities: ['facilities@dlsud.edu.ph', 'facilities123'],
    }[role];
    setForm({ email: creds[0], password: creds[1] });
  };

  return (
    <AuthShell title="Welcome back" subtitle="Login to continue reporting and tracking campus concerns.">
      <form onSubmit={submit} className="space-y-4">
        {errors.form && <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded-xl p-3">{errors.form}</div>}
        <div>
          <label className="text-sm font-medium">Email</label>
          <div className="relative mt-1">
            <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full bg-bg-soft border border-border rounded-xl pl-9 pr-3 py-2.5 text-sm outline-none focus:border-brand-500"
              placeholder="you@dlsud.edu.ph"
            />
          </div>
          {errors.email && <p className="text-red-400 text-xs mt-1">{errors.email}</p>}
        </div>
        <div>
          <div className="flex justify-between items-center">
            <label className="text-sm font-medium">Password</label>
            <Link to="/forgot-password" className="text-xs text-brand-400 hover:underline">Forgot password?</Link>
          </div>
          <div className="relative mt-1">
            <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type={showPw ? 'text' : 'password'}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full bg-bg-soft border border-border rounded-xl pl-9 pr-9 py-2.5 text-sm outline-none focus:border-brand-500"
              placeholder="••••••••"
            />
            <button type="button" onClick={() => setShowPw((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted">
              {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {errors.password && <p className="text-red-400 text-xs mt-1">{errors.password}</p>}
        </div>
        <button type="submit" className="w-full bg-brand-600 hover:bg-brand-500 text-white py-2.5 rounded-xl font-medium flex items-center justify-center gap-2">
          Login <ArrowRight size={16} />
        </button>
      </form>

      <div className="mt-5 pt-5 border-t border-border">
        <p className="text-xs text-muted mb-2">Quick demo login:</p>
        <div className="flex gap-2">
          {['student', 'admin', 'facilities'].map((r) => (
            <button key={r} onClick={() => quickFill(r)} className="flex-1 border border-border hover:bg-bg-soft rounded-lg py-1.5 text-xs capitalize">
              {r}
            </button>
          ))}
        </div>
      </div>

      <p className="text-center text-sm text-muted mt-6">
        Don't have an account? <Link to="/register" className="text-brand-400 hover:underline">Register</Link>
      </p>
    </AuthShell>
  );
}

export { AuthShell };
