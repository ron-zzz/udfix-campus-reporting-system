import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowRight, CheckCircle2 } from 'lucide-react';
import { AuthShell } from './Login.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function ForgotPassword() {
  const { requestPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!email.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    setError('');
    setIsSubmitting(true);
    const result = await requestPasswordReset(email);
    setIsSubmitting(false);
    if (result.ok) setSent(true);
    else setError(result.error);
  };

  return (
    <AuthShell title="Reset your password" subtitle="Enter your email and we'll send password reset instructions.">
      {sent ? (
        <div className="text-center py-4">
          <div className="w-12 h-12 rounded-full bg-brand-500/15 text-brand-400 flex items-center justify-center mx-auto mb-3">
            <CheckCircle2 size={22} />
          </div>
          <p className="font-medium">Check your inbox</p>
          <p className="text-muted text-sm mt-1">
            If an account exists for <span className="text-ink">{email}</span>, reset instructions have been sent.
          </p>
          <Link to="/login" className="inline-block mt-5 text-brand-400 text-sm hover:underline">Back to Login</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          {error && <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded-xl p-3">{error}</div>}
          <div>
            <label className="text-sm font-medium">Email</label>
            <div className="relative mt-1">
              <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-bg-soft border border-border rounded-xl pl-9 pr-3 py-2.5 text-sm outline-none focus:border-brand-500"
                placeholder="you@gmail.com"
              />
            </div>
          </div>
          <button disabled={isSubmitting} type="submit" className="w-full bg-brand-600 hover:bg-brand-500 disabled:opacity-60 text-white py-2.5 rounded-xl font-medium flex items-center justify-center gap-2">
            {isSubmitting ? 'Sending…' : 'Send Reset Link'} <ArrowRight size={16} />
          </button>
          <p className="text-center text-sm text-muted">
            <Link to="/login" className="text-brand-400 hover:underline">Back to Login</Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
