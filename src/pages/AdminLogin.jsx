import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, Mail, Lock, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';

export default function AdminLogin() {
  const { adminLogin, authError } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async (e) => {
    e.preventDefault();

    if (!form.email.trim() || !form.password) {
      setError('Email and password are required.');
      return;
    }

    setIsSubmitting(true);
    const result = await adminLogin(form.email, form.password);
    setIsSubmitting(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setError('');
    addToast('Admin login successful.', 'success');
    navigate('/admin/dashboard');
  };

  return (
    <div className="relative min-h-screen bg-bg text-ink flex items-center justify-center p-4">
      <div className="absolute right-4 top-4"><ThemeToggle /></div>
      <div className="w-full max-w-md">
        <Link to="/login" className="flex items-center gap-2 justify-center mb-8">
          <div className="w-9 h-9 rounded-lg bg-brand-500 text-black flex items-center justify-center">
            <ShieldCheck size={20} />
          </div>
          <span className="font-bold text-lg">UD-Fix</span>
        </Link>
        <div className="bg-bg-card border border-border rounded-2xl p-6 sm:p-8">
          <h1 className="text-2xl font-bold mb-1">Administrator Login</h1>
          <p className="text-muted text-sm mb-6">Use your administrator account to continue.</p>

          <form onSubmit={submit} className="space-y-4">
            {(error || authError) && <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded-xl p-3">{error || authError}</div>}

            <div>
              <label className="text-sm font-medium">Administrator Email</label>
              <div className="relative mt-1">
                <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  type="email"
                  autoComplete="username"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full bg-bg-soft border border-border rounded-xl pl-9 pr-3 py-2.5 text-sm outline-none focus:border-brand-500"
                  placeholder="admin@school.edu"
                />
              </div>
            </div>

            <div>
              <label className="text-sm font-medium">Password</label>
              <div className="relative mt-1">
                <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full bg-bg-soft border border-border rounded-xl pl-9 pr-9 py-2.5 text-sm outline-none focus:border-brand-500"
                  placeholder="Enter password"
                />
                <button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted" aria-label="Toggle password visibility">
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button disabled={isSubmitting} type="submit" className="w-full bg-brand-600 hover:bg-brand-500 disabled:opacity-60 text-white py-2.5 rounded-xl font-medium flex items-center justify-center gap-2">
              {isSubmitting ? 'Signing in…' : 'Log In'} <ArrowRight size={16} />
            </button>
          </form>

          <p className="text-center text-sm text-muted mt-6">
            Return to <Link to="/login" className="text-brand-400 hover:underline">Regular User Login</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
