import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck, FileText, Sparkles, LineChart, Bell, EyeOff, ListChecks,
  Sun, Moon, ChevronDown, Send, MapPin, CheckCircle2,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const FEATURES = [
  { icon: Send, title: 'Quick Reporting', desc: 'Structured forms with categories, buildings, and photo uploads.' },
  { icon: Sparkles, title: 'AI Damage Assessment', desc: 'Simulated visual analysis estimates damage type, severity, and priority.' },
  { icon: LineChart, title: 'Analytics Dashboard', desc: 'Charts for categories, buildings, severity, and monthly trends.' },
  { icon: Bell, title: 'Real-time Notifications', desc: 'Stay updated on report status changes and assignments.' },
  { icon: EyeOff, title: 'Anonymous Reporting', desc: 'Report safely without revealing your identity when needed.' },
  { icon: ListChecks, title: 'Report Tracking', desc: 'A clear status timeline from submission to resolution.' },
];

const STEPS = [
  { icon: FileText, title: 'Report', desc: 'Snap a photo, describe the issue, and submit your concern in seconds.' },
  { icon: Sparkles, title: 'Assess', desc: 'Our AI estimates damage type, severity, and priority to help triage.' },
  { icon: ListChecks, title: 'Track', desc: 'Follow your report\u2019s status from submission through resolution.' },
  { icon: CheckCircle2, title: 'Resolve', desc: 'Assigned offices fix the issue and upload repair evidence when done.' },
];

const FAQS = [
  { q: 'Is my report really anonymous?', a: 'Yes. When you enable anonymous reporting, your name and student ID are never shown to facilities staff or admins reviewing the report.' },
  { q: 'How does the AI assessment work?', a: 'For this demo, SafeSumbong simulates an AI assessment using simple keyword and pattern matching to estimate category, severity, and routing. A production version would use a trained NLP and computer-vision pipeline.' },
  { q: 'Can I report in Filipino or Cebuano?', a: 'Yes, you can choose your preferred language when submitting a report, and the interface itself supports English, Filipino, and Cebuano.' },
  { q: 'What happens after I submit a report?', a: 'Your report is reviewed, routed to the right department, and you can track its status from Submitted all the way to Resolved.' },
];

export default function Landing() {
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [openFaq, setOpenFaq] = useState(null);

  return (
    <div className="min-h-screen bg-bg text-white">
      <header className="border-b border-border sticky top-0 bg-bg/95 backdrop-blur z-30">
        <div className="max-w-7xl mx-auto flex items-center justify-between px-4 sm:px-6 h-16">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-brand-500 text-black flex items-center justify-center">
              <ShieldCheck size={18} />
            </div>
            <div>
              <div className="font-bold leading-tight">SafeSumbong</div>
              <div className="text-xs text-muted leading-tight">DLSU-D</div>
            </div>
          </div>
          <nav className="hidden md:flex items-center gap-6 text-sm text-muted">
            <a href="#home" className="hover:text-white">Home</a>
            <a href="#about" className="hover:text-white">About</a>
            <a href="#how" className="hover:text-white">How it Works</a>
            <a href="#features" className="hover:text-white">Features</a>
            <a href="#stats" className="hover:text-white">Statistics</a>
            <a href="#faq" className="hover:text-white">Contact</a>
          </nav>
          <div className="flex items-center gap-2">
            <button onClick={toggleTheme} className="p-2 rounded-lg hover:bg-bg-soft text-muted hover:text-white">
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
            SafeSumbong lets DLSU-D students report damaged facilities and unsafe conditions in seconds — with AI-assisted damage assessment and real-time tracking.
          </p>
          <div className="flex flex-wrap gap-3 mt-7">
            <Link to={user ? '/submit-report' : '/register'} className="bg-brand-600 hover:bg-brand-500 text-white px-5 py-3 rounded-xl font-medium flex items-center gap-2">
              Report a Concern <Send size={16} />
            </Link>
            <a href="#about" className="border border-border hover:bg-bg-soft px-5 py-3 rounded-xl font-medium">Learn More</a>
          </div>
          <div className="flex gap-6 mt-6 text-sm text-muted">
            <span className="flex items-center gap-1.5"><CheckCircle2 size={14} className="text-brand-400" /> Anonymous reporting</span>
            <span className="flex items-center gap-1.5"><CheckCircle2 size={14} className="text-brand-400" /> AI assessment</span>
          </div>
        </div>
        <div className="bg-bg-card border border-border rounded-2xl p-5 relative">
          <div className="flex items-center justify-between mb-4">
            <span className="font-semibold flex items-center gap-2"><FileText size={16} className="text-brand-400"/> Recent Report</span>
            <span className="text-xs bg-red-500/15 text-red-400 px-2 py-0.5 rounded-full">Critical</span>
          </div>
          <div className="h-28 rounded-xl bg-bg-soft border border-border flex items-center gap-2 justify-center text-muted text-sm mb-4">
            <MapPin size={14} /> Loose handrail on stairs — Jorge B. Vargas Hall
          </div>
          <div className="bg-bg-soft border border-brand-600/40 rounded-xl p-4">
            <div className="flex items-center gap-2 text-brand-400 text-sm font-medium mb-3">
              <Sparkles size={14} /> AI Assessment
            </div>
            <div className="grid grid-cols-3 text-sm gap-2">
              <div><div className="text-muted text-xs">Type</div><div>Safety Risk</div></div>
              <div><div className="text-muted text-xs">Severity</div><div className="text-amber-400">Major</div></div>
              <div><div className="text-muted text-xs">Confidence</div><div className="text-brand-400">92%</div></div>
            </div>
          </div>
          <div className="absolute -bottom-5 -left-5 hidden sm:flex items-center gap-2 bg-bg-card border border-border rounded-xl px-3 py-2 shadow-lg">
            <CheckCircle2 size={16} className="text-brand-400" />
            <div className="text-xs">
              <div className="font-medium">Report resolved</div>
              <div className="text-muted">in 3 days</div>
            </div>
          </div>
        </div>
      </section>

      <section id="about" className="border-y border-border bg-bg-soft/40 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid lg:grid-cols-2 gap-10 items-center">
          <div>
            <span className="text-brand-400 text-xs font-semibold uppercase tracking-wide">About SafeSumbong</span>
            <h2 className="text-3xl font-bold mt-2">A smarter way to keep the campus safe</h2>
            <p className="text-muted mt-4">
              SafeSumbong is a Campus Facility Damage Reporting and Intelligent Assessment System built for De La Salle University-Dasmariñas. It empowers students to flag hazards and damaged facilities while giving staff the tools to respond faster — all in one place.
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
              ['15K+', 'Students Empowered'],
              ['8', 'Buildings Covered'],
              ['48h', 'Avg. Response Time'],
              ['1.2K+', 'Reports Resolved'],
            ].map(([num, label]) => (
              <div key={label} className="bg-bg-card border border-border rounded-2xl p-5">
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
          {STEPS.map(({ icon: Icon, title, desc }, i) => (
            <div key={title} className="bg-bg-card border border-border rounded-2xl p-5">
              <div className="w-10 h-10 rounded-xl bg-brand-500/15 text-brand-400 flex items-center justify-center mb-3">
                <Icon size={18} />
              </div>
              <div className="text-muted text-xs mb-1">Step {i + 1}</div>
              <div className="font-semibold mb-1">{title}</div>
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
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="bg-bg-card border border-border rounded-2xl p-5">
                <div className="w-10 h-10 rounded-xl bg-brand-500/15 text-brand-400 flex items-center justify-center mb-3">
                  <Icon size={18} />
                </div>
                <div className="font-semibold mb-1">{title}</div>
                <div className="text-muted text-sm">{desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="stats" className="bg-brand-500 text-black py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 text-center">
          <h2 className="text-2xl font-bold mb-1">Making an impact across campus</h2>
          <p className="text-black/70 mb-8 text-sm">Real numbers from our demonstration dataset.</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
            {[['1,200+', 'Reports Resolved'], ['8', 'Buildings Covered'], ['94%', 'Satisfaction Rate'], ['48h', 'Avg Response']].map(([num, label]) => (
              <div key={label}>
                <div className="text-3xl font-extrabold">{num}</div>
                <div className="text-black/70 text-sm mt-1">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="faq" className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <h2 className="text-3xl font-bold text-center mb-8">Frequently Asked Questions</h2>
        <div className="space-y-3">
          {FAQS.map((f, i) => (
            <div key={f.q} className="bg-bg-card border border-border rounded-2xl overflow-hidden">
              <button
                onClick={() => setOpenFaq(openFaq === i ? null : i)}
                className="w-full flex items-center justify-between px-5 py-4 text-left font-medium"
              >
                {f.q}
                <ChevronDown size={16} className={`text-muted transition ${openFaq === i ? 'rotate-180' : ''}`} />
              </button>
              {openFaq === i && <div className="px-5 pb-4 text-muted text-sm">{f.a}</div>}
            </div>
          ))}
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
            <span className="font-semibold">SafeSumbong</span>
            <span className="text-muted text-sm">— DLSU-D Campus Reporting</span>
          </div>
          <div className="text-muted text-sm">© 2026 SafeSumbong. Built for a safer campus.</div>
        </div>
      </footer>
    </div>
  );
}
