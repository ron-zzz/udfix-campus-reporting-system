import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, ArrowRight } from 'lucide-react';
import { AuthShell } from './Login.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function PasswordReset() {
  const { user, isLoading, updatePassword } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ password: '', confirm: '' });
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (form.password !== form.confirm) {
      setError('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    const result = await updatePassword(form.password);
    setIsSubmitting(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    navigate(user?.role === 'admin' ? '/admin/dashboard' : user?.role === 'facilities' ? '/facilities-dashboard' : '/dashboard', { replace: true });
  };

  if (isLoading) {
    return <div className="min-h-screen bg-bg text-ink flex items-center justify-center">Checking your reset link…</div>;
  }

  if (!user) {
    return (
      <AuthShell title="Reset link expired" subtitle="Request a new password reset link to continue.">
        <button onClick={() => navigate('/forgot-password')} className="w-full bg-brand-600 hover:bg-brand-500 text-white py-2.5 rounded-xl font-medium">
          Request another reset link
        </button>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Choose a new password" subtitle="Set a new password for your account.">
      <form onSubmit={submit} className="space-y-4">
        {error && <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded-xl p-3">{error}</div>}
        <div>
          <label className="text-sm font-medium">New Password</label>
          <div className="relative mt-1">
            <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="password"
              autoComplete="new-password"
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
              className="w-full bg-bg-soft border border-border rounded-xl pl-9 pr-3 py-2.5 text-sm outline-none focus:border-brand-500"
              placeholder="At least 8 characters"
            />
          </div>
        </div>
        <div>
          <label className="text-sm font-medium">Confirm Password</label>
          <div className="relative mt-1">
            <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="password"
              autoComplete="new-password"
              value={form.confirm}
              onChange={(event) => setForm({ ...form, confirm: event.target.value })}
              className="w-full bg-bg-soft border border-border rounded-xl pl-9 pr-3 py-2.5 text-sm outline-none focus:border-brand-500"
              placeholder="Re-enter your password"
            />
          </div>
        </div>
        <button disabled={isSubmitting} type="submit" className="w-full bg-brand-600 hover:bg-brand-500 disabled:opacity-60 text-white py-2.5 rounded-xl font-medium flex items-center justify-center gap-2">
          {isSubmitting ? 'Updating…' : 'Update Password'} <ArrowRight size={16} />
        </button>
      </form>
    </AuthShell>
  );
}
