import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle.jsx';

export default function NotFound() {
  return (
    <div className="relative min-h-screen bg-bg text-ink flex flex-col items-center justify-center text-center p-6">
      <div className="absolute right-4 top-4"><ThemeToggle /></div>
      <div className="w-16 h-16 rounded-full bg-brand-500/15 text-brand-400 flex items-center justify-center mb-4">
        <ShieldAlert size={28} />
      </div>
      <h1 className="text-5xl font-extrabold mb-2">404</h1>
      <p className="text-muted mb-6">The page you're looking for doesn't exist or has been moved.</p>
      <Link to="/" className="bg-brand-600 hover:bg-brand-500 text-white px-5 py-2.5 rounded-xl font-medium">Back to Home</Link>
    </div>
  );
}
