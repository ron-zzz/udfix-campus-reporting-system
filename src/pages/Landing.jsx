import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, Sun, Moon, Send, MapPin, CheckCircle2 } from 'lucide-react';
import { useTheme } from '../context/ThemeContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const FEATURES = [
  { title: 'Quick Reporting', desc: 'Structured forms with categories, buildings, and photo uploads.' },
  { title: 'AI Damage Assessment', desc: 'Simulated visual analysis estimates damage type, severity, and priority.' },
  { title: 'Analytics Dashboard', desc: 'Charts for categories, buildings, severity, and monthly trends.' },
  { title: 'Real-time Notifications', desc: 'Stay updated on report status changes and assignments.' },
  { title: 'Anonymous Reporting', desc: 'Report safely without revealing your identity when needed.' },
  { title: 'Report Tracking', desc: 'A clear status timeline from submission to resolution.' },
];

const STEPS = [
  { title: 'Report', desc: 'Snap a photo, describe the issue, and submit your concern in seconds.' },
  { title: 'Assess', desc: 'Our AI estimates damage type, severity, and priority to help triage.' },
  { title: 'Track', desc: 'Follow your report’s status from submission through resolution.' },
  { title: 'Resolve', desc: 'Assigned offices fix the issue and upload repair evidence when done.' },
];

export default function Landing() {
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-bg text-white">
      <header className="border-b border-border sticky top-0 bg-bg/95 backdrop-blur z-30">
        <div className="max-w-7xl mx-auto flex items-center justify-between px-4 sm:px-6 h-16">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-brand-500 text-black flex items-center justify-center">
              <ShieldCheck size={18} />
            </div>
            <div>
              <div className="font-bold leading-tight">UD-Fix</div>
              <div className="text-xs text-muted leading-tight">Campus</div>
            </div>
          </div>
          <nav className="hidden md:flex items-center gap-6 text-sm text-muted">
            <a href="#home" className="hover:text-white">Home</a>
            <a href="#about" className="hover:text-white">About</a>
            <a href="#how" className="hover:text-white">How it Works</a>
            <a href="#features" className="hover:text-white">Features</a>
          </nav>
          <div className="flex items-center gap-2">
            <button onClick={toggleTheme} className="p-2 rounded-lg hover:bg-bg-soft text-muted hover:text-white" aria-label="Toggle theme">
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            {user ? (
              <button onClick={() => navigate('/dashboard')} className="bg-brand-600 hover:bg-brand-500 text-white px-4 py-2 rounded-xl text-sm font-medium">
                Dashboard
              </button>
            ) : (
              <>
                <Link to="/login" className="text-sm text-muted hover:text-white px-3 py-2 hidden sm:block">Login</Link>
                <Link to="/register" className="bg-brand-600 hover:bg-brand-500 text-white px-4 py-2 rounded-xl text-sm font-medium">Register</Link>
              </>
            )}
          </div>
        </div>
      </header>

      <section id="home" className="max-w-7xl mx-auto px-4 sm:px-6 pt-16 pb-20 grid lg:grid-cols-2 gap-10 items-center">
        <div>
          <span className="inline-block bg-brand-500/15 text-brand-400 text-xs font-medium px-3 py-1 rounded-full mb-4">
            Campus Safety, Reimagined
          </span>
          <h1 className="text-4xl sm:text-5xl font-extrabold leading-tight">
            Report Campus Facility Issues <span className="text-brand-400">Quickly and Safely</span>
          </h1>
          <p className="text-muted mt-5 text-lg max-w-lg">
            UD-Fix helps students report damaged facilities and unsafe conditions in seconds with clear updates and faster follow-through.
          </p>
          <div className="flex flex-wrap gap-3 mt-7">
            <Link to={user ? '/submit-report' : '/register'} className="bg-brand-600 hover:bg-brand-500 text-white px-5 py-3 rounded-xl font-medium flex items-center gap-2">
              Report a Concern <Send size={16} />
            </Link>
            <a href="#about" className="border border-border hover:bg-bg-soft px-5 py-3 rounded-xl font-medium">Learn More</a>
          </div>
          <div className="flex gap-6 mt-6 text-sm text-muted flex-wrap">
            <span className="flex items-center gap-1.5"><CheckCircle2 size={14} className="text-brand-400" /> Anonymous reporting</span>
            <span className="flex items-center gap-1.5"><CheckCircle2 size={14} className="text-brand-400" /> AI assessment</span>
          </div>
        </div>
        <div className="bg-bg-card border border-border rounded-2xl p-5 relative">
          <div className="flex items-center justify-between mb-4">
            <span className="font-semibold flex items-center gap-2"><ShieldCheck size={16} className="text-brand-400"/> Recent Report</span>
            <span className="text-xs bg-red-500/15 text-red-400 px-2 py-0.5 rounded-full">Critical</span>
          </div>
          <div className="h-28 rounded-xl bg-bg-soft border border-border flex items-center gap-2 justify-center text-muted text-sm mb-4 px-4 text-center">
            <MapPin size={14} /> Loose handrail on stairs — Jorge B. Vargas Hall
          </div>
          <div className="bg-bg-soft border border-brand-600/40 rounded-xl p-4">
            <div className="text-brand-400 text-sm font-medium mb-3">AI Assessment</div>
            <div className="grid grid-cols-3 text-sm gap-2">
              <div><div className="text-muted text-xs">Type</div><div>Safety Risk</div></div>
              <div><div className="text-muted text-xs">Severity</div><div className="text-amber-400">Major</div></div>
              <div><div className="text-muted text-xs">Confidence</div><div className="text-brand-400">92%</div></div>
            </div>
          </div>
        </div>
      </section>

      <section id="about" className="border-y border-border bg-bg-soft/40 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid lg:grid-cols-2 gap-10 items-center">
          <div>
            <span className="text-brand-400 text-xs font-semibold uppercase tracking-wide">About UD-Fix</span>
            <h2 className="text-3xl font-bold mt-2">A smarter way to keep the campus safe</h2>
            <p className="text-muted mt-4">
              UD-Fix is a campus reporting system designed to help students flag facility issues, safety hazards, and maintenance concerns quickly and clearly.
            </p>
            <ul className="mt-5 space-y-2 text-sm">
              <li className="flex items-center gap-2"><CheckCircle2 size={16} className="text-brand-400" /> Submit reports in under a minute with photos</li>
              <li className="flex items-center gap-2"><CheckCircle2 size={16} className="text-brand-400" /> AI-assisted damage severity and priority scoring</li>
              <li className="flex items-center gap-2"><CheckCircle2 size={16} className="text-brand-400" /> Track every report from submission to resolution</li>
              <li className="flex items-center gap-2"><CheckCircle2 size={16} className="text-brand-400" /> Analytics dashboards for administrators and staff</li>
            </ul>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[
              ['Data pending', 'Updated statistic'],
              ['Data pending', 'Updated statistic'],
              ['Data pending', 'Updated statistic'],
              ['Data pending', 'Updated statistic'],
            ].map(([num, label], index) => (
              <div key={`${label}-${index}`} className="bg-bg-card border border-border rounded-2xl p-5">
                <div className="text-2xl font-bold text-brand-400">{num}</div>
                <div className="text-muted text-sm mt-1">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="how" className="max-w-7xl mx-auto px-4 sm:px-6 py-16 text-center">
        <span className="text-brand-400 text-xs font-semibold uppercase tracking-wide">How it Works</span>
        <h2 className="text-3xl font-bold mt-2">Four simple steps to a safer campus</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-10 text-left">
          {STEPS.map(({ title, desc }, i) => (
            <div key={title} className="bg-bg-card border border-border rounded-2xl p-5 flex h-full flex-col justify-start">
              <div className="text-muted text-xs mb-2">Step {i + 1}</div>
              <div className="font-semibold mb-2">{title}</div>
              <div className="text-muted text-sm">{desc}</div>
            </div>
          ))}
        </div>
      </section>

      <section id="features" className="border-y border-border bg-bg-soft/40 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 text-center">
          <span className="text-brand-400 text-xs font-semibold uppercase tracking-wide">Key Features</span>
          <h2 className="text-3xl font-bold mt-2">Everything you need to report and respond</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-10 text-left">
            {FEATURES.map(({ title, desc }) => (
              <div key={title} className="bg-bg-card border border-border rounded-2xl p-5 flex h-full flex-col justify-start">
                <div className="font-semibold mb-2">{title}</div>
                <div className="text-muted text-sm">{desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-border py-14 text-center">
        <h2 className="text-2xl font-bold mb-2">Ready to help make campus safer?</h2>
        <p className="text-muted mb-6">Report a concern in less than a minute — anonymously if you prefer.</p>
        <Link to={user ? '/submit-report' : '/register'} className="bg-brand-600 hover:bg-brand-500 text-white px-6 py-3 rounded-xl font-medium inline-flex items-center gap-2">
          Report a Concern <Send size={16} />
        </Link>
      </section>

      <footer className="border-t border-border py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-brand-500 text-black flex items-center justify-center">
              <ShieldCheck size={14} />
            </div>
            <span className="font-semibold">UD-Fix</span>
            <span className="text-muted text-sm">— Campus Reporting</span>
          </div>
          <div className="text-muted text-sm">© 2026 UD-Fix. Built for a safer campus.</div>
        </div>
      </footer>
    </div>
  );
}
