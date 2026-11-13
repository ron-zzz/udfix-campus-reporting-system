import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, Mail, Lock, ArrowRight, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';

function AuthShell({ children, title, subtitle }) {
  return (
    <div className="relative min-h-screen bg-bg text-ink flex items-center justify-center p-4">
      <div className="absolute right-4 top-4"><ThemeToggle /></div>
      <div className="w-full max-w-md">
        <Link to="/" className="flex items-center gap-2 justify-center mb-8">
          <div className="w-9 h-9 rounded-lg bg-brand-500 text-black flex items-center justify-center">
            <ShieldCheck size={20} />
          </div>
          <span className="font-bold text-lg">UD-Fix</span>
        </Link>
        <div className="bg-bg-card border border-border rounded-2xl p-6 sm:p-8">
          <Link to="/" aria-label="Back to home" className="inline-flex items-center gap-2 rounded-lg border border-brand-200 bg-brand-50 px-3 py-2 text-sm font-semibold text-brand-700 shadow-sm transition-colors hover:bg-brand-100 dark:border-brand-400/50 dark:text-brand-400 mb-5">
            <ArrowLeft size={16} /> Back
          </Link>
          <h1 className="text-2xl font-bold mb-1">{title}</h1>
          <p className="text-muted text-sm mb-6">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}

export default function Login() {
  const { login, authError } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const email = form.email.trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setErrors({ email: 'Please enter a valid email address.' });
      return;
    }
    if (!form.password) {
      setErrors({ password: 'Enter your password.' });
      return;
    }

    setErrors({});
    setIsSubmitting(true);
    const result = await login(email, form.password);
    setIsSubmitting(false);
    if (!result.ok) {
      setErrors({ form: result.error });
      return;
    }
    addToast('Welcome to UD-Fix.', 'success');
    navigate(result.user.role === 'admin' ? '/admin/dashboard' : result.user.role === 'facilities' ? '/facilities-dashboard' : '/dashboard');
  };

  return (
    <AuthShell title="Welcome to UD-Fix" subtitle="Sign in with your account to continue.">
      <form onSubmit={submit} className="space-y-4">
        {(errors.form || authError) && <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded-xl p-3">{errors.form || authError}</div>}
        <div>
          <label className="text-sm font-medium">Email Address</label>
          <div className="relative mt-1">
            <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full bg-bg-soft border border-border rounded-xl pl-9 pr-3 py-2.5 text-sm outline-none focus:border-brand-500"
              placeholder="you@school.edu"
            />
          </div>
          {errors.email && <p className="text-red-400 text-xs mt-1">{errors.email}</p>}
        </div>

        <div>
          <label className="text-sm font-medium">Password</label>
          <div className="relative mt-1">
            <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="password"
              autoComplete="current-password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full bg-bg-soft border border-border rounded-xl pl-9 pr-3 py-2.5 text-sm outline-none focus:border-brand-500"
              placeholder="Enter your password"
            />
          </div>
          {errors.password && <p className="text-red-400 text-xs mt-1">{errors.password}</p>}
        </div>

        <button disabled={isSubmitting} type="submit" className="w-full bg-brand-600 hover:bg-brand-500 disabled:opacity-60 text-white py-2.5 rounded-xl font-medium flex items-center justify-center gap-2">
          {isSubmitting ? 'Signing in…' : 'Sign in'} <ArrowRight size={16} />
        </button>
        <div className="text-right">
          <Link to="/forgot-password" className="text-sm text-brand-400 hover:underline">Forgot password?</Link>
        </div>
      </form>

      <div className="mt-5 pt-5 border-t border-border">
        <button
          type="button"
          onClick={() => navigate('/admin-login')}
          className="w-full border border-border hover:bg-bg-soft rounded-xl py-2.5 text-sm font-medium text-ink"
        >
          Admin Login
        </button>
      </div>

      <p className="text-center text-sm text-muted mt-6">
        Need an account? <Link to="/register" className="text-brand-400 hover:underline">Create one</Link>
      </p>
    </AuthShell>
  );
}

export { AuthShell };
