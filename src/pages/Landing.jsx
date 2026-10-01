import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, Send, MapPin, CheckCircle2, FilePlus2, ListChecks, Wrench, Sparkles, BarChart3, Bell, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';

const FEATURES = [
  { title: 'Quick Reporting', desc: 'File a concern with its location, category, and supporting photos.', icon: FilePlus2 },
  { title: 'AI Damage Assessment', desc: 'Get an initial estimate of damage type and priority for staff review.', icon: Sparkles },
  { title: 'Analytics Dashboard', desc: 'See recurring concerns, severity levels, and reporting trends.', icon: BarChart3 },
  { title: 'Real-time Notifications', desc: 'Receive updates when your report changes status or gets assigned.', icon: Bell },
  { title: 'Anonymous Reporting', desc: 'Choose to hide your identity from staff reviewing your concern.', icon: EyeOff },
  { title: 'Report Tracking', desc: 'Follow your case from submission through repair and confirmation.', icon: ListChecks },
];

const STEPS = [
  { title: 'Report', desc: 'Describe the issue, add its location, and attach a photo. Submit anonymously if you prefer.', icon: FilePlus2 },
  { title: 'Track', desc: 'Follow each status change and read updates from the staff handling your report.', icon: ListChecks },
  { title: 'Resolve', desc: 'Facilities staff inspect the problem, complete the repair, and attach evidence of the work.', icon: Wrench },
  { title: 'Confirmation', desc: 'An admin confirms the repair is complete. Review the update and share feedback about the fix.', icon: CheckCircle2 },
];

export default function Landing() {
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-bg text-ink">
      <header className="border-b border-brand-700 sticky top-0 bg-brand-800 text-white shadow-soft z-30">
        <div className="max-w-7xl mx-auto flex items-center justify-between px-4 sm:px-6 h-16">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-white text-brand-800 flex items-center justify-center">
              <ShieldCheck size={18} />
            </div>
            <div>
              <div className="font-bold leading-tight">UD-Fix</div>
              <div className="text-xs text-brand-100 dark:text-brand-400 leading-tight">Campus</div>
            </div>
          </div>
          <nav className="hidden md:flex items-center gap-6 text-sm text-brand-100 dark:text-brand-400">
            <a href="#home" className="hover:text-white">Home</a>
            <a href="#about" className="hover:text-white">About</a>
            <a href="#how" className="hover:text-white">How it Works</a>
            <a href="#features" className="hover:text-white">Features</a>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle inverted />
            {user ? (
              <button onClick={() => navigate('/dashboard')} className="bg-brand-500 hover:bg-brand-400 text-white px-4 py-2 rounded-xl text-sm font-medium">
                Dashboard
              </button>
            ) : (
              <>
                <Link to="/login" className="text-sm text-brand-100 dark:text-brand-400 hover:text-white px-3 py-2 hidden sm:block">Login</Link>
                <Link to="/register" className="bg-brand-500 hover:bg-brand-400 text-white px-4 py-2 rounded-xl text-sm font-medium">Register</Link>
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
        <div className="bg-bg-card border-2 border-brand-300 border-t-4 border-t-brand-600 rounded-2xl shadow-glow p-5 sm:p-6 relative">
          <div className="flex items-center justify-between -mx-5 sm:-mx-6 -mt-5 sm:-mt-6 mb-5 px-5 sm:px-6 py-4 bg-brand-50 border-b border-brand-100 rounded-t-xl">
            <span className="font-semibold text-ink flex items-center gap-2"><ShieldCheck size={18} className="text-brand-600"/> Recent Report</span>
            <span className="text-xs font-semibold bg-red-100 text-red-700 border border-red-200 px-2.5 py-1 rounded-full">Severe</span>
          </div>
          <div className="h-28 rounded-xl bg-brand-50 border border-brand-200 flex items-center gap-2 justify-center text-ink text-sm mb-4 px-4 text-center">
            <MapPin size={14} /> Loose handrail on stairs — Jorge B. Vargas Hall
          </div>
          <div className="bg-brand-50 border border-brand-200 rounded-xl p-4">
            <div className="text-brand-700 dark:text-brand-400 text-sm font-semibold mb-3">AI Assessment</div>
            <div className="grid grid-cols-3 text-sm gap-2">
              <div><div className="text-muted text-xs">Type</div><div>Safety Risk</div></div>
              <div><div className="text-muted text-xs mb-1">Severity</div><span className="inline-flex items-center rounded-full border border-red-300 bg-red-100 px-2.5 py-1 text-xs font-semibold text-red-800">Severe</span></div>
              <div><div className="text-muted text-xs">Confidence</div><div className="text-brand-600 font-semibold">92%</div></div>
            </div>
          </div>
        </div>
      </section>

      <section id="how" className="border-y border-border bg-bg-soft/50 py-14 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 text-center">
          <span className="text-brand-600 text-xs font-semibold uppercase tracking-wide">How it Works</span>
          <h2 className="text-3xl font-bold mt-2">Four simple steps to a safer campus</h2>
          <p className="text-muted max-w-2xl mx-auto mt-3">From the first report to the final confirmation, you can see what is happening and who is taking action.</p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-9 text-left">
            {STEPS.map(({ title, desc, icon: Icon }, i) => (
              <div key={title} className="bg-bg-card border border-border rounded-xl p-5 min-h-52">
                <div className="flex items-center justify-between mb-5">
                  <span className="text-muted text-xs font-semibold uppercase">Step {i + 1}</span>
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
                    <Icon size={19} className="dark:text-brand-400" />
                  </span>
                </div>
                <h3 className="font-semibold text-lg mb-2">{title}</h3>
                <p className="text-muted text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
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

      <section id="features" className="border-y border-border bg-bg-soft/40 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 text-center">
          <span className="text-brand-400 text-xs font-semibold uppercase tracking-wide">Key Features</span>
          <h2 className="text-3xl font-bold mt-2">Everything you need to report and respond</h2>
          <p className="text-muted max-w-2xl mx-auto mt-3">From submitting a concern to confirming the repair, every part of the process stays connected.</p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-9 text-left">
            {FEATURES.map(({ title, desc, icon: Icon }) => (
              <div key={title} className="bg-bg-card border border-brand-100 border-l-4 border-l-brand-500 rounded-xl p-5 flex min-h-36 items-start gap-4 shadow-soft transition hover:-translate-y-0.5 hover:shadow-glow">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
                  <Icon size={20} strokeWidth={1.8} className="dark:text-brand-400" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-semibold mb-2 text-ink">{title}</h3>
                  <p className="text-muted text-sm leading-relaxed">{desc}</p>
                </div>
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

      <footer className="border-t border-brand-700 bg-brand-800 text-white py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-white text-brand-800 flex items-center justify-center">
              <ShieldCheck size={14} />
            </div>
            <span className="font-semibold">UD-Fix</span>
            <span className="text-brand-100 dark:text-brand-400 text-sm">— Campus Reporting</span>
          </div>
          <div className="text-brand-100 dark:text-brand-400 text-sm">© 2026 UD-Fix. Built for a safer campus.</div>
        </div>
      </footer>
    </div>
  );
}
