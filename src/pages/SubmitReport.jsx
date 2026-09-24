import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, ArrowRight, ArrowLeft, CheckCircle2 } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import FileUploader from '../components/FileUploader.jsx';
import AIAssessmentCard from '../components/AIAssessmentCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useReports } from '../context/ReportsContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { BUILDINGS, CATEGORIES, LANGUAGES } from '../lib/mockData';
import { getAIAssessment } from '../lib/aiClient';

const STEPS = ['Details', 'Location & Options', 'AI Preview', 'Review & Submit'];

export default function SubmitReport() {
  const { user } = useAuth();
  const { addReport } = useReports();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [form, setForm] = useState({
    title: '', description: '', category: CATEGORIES[0], building: BUILDINGS[0],
    room: '', language: 'en', anonymous: false, images: [],
  });
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(null);
  const [assessment, setAssessment] = useState(null);
  const [assessing, setAssessing] = useState(false);

  const validateStep = () => {
    const errs = {};
    if (step === 0) {
      if (!form.title.trim()) errs.title = 'Please give your concern a title.';
      if (!form.description.trim() || form.description.trim().length < 10) errs.description = 'Please describe the issue in at least 10 characters.';
    }
    if (step === 1) {
      if (!form.room.trim()) errs.room = 'Please specify a room or area.';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const runAssessment = async () => {
    setAssessing(true);
    setAssessment(null);
    const imageFiles = form.images.map((i) => i.file).filter(Boolean);
    const result = await getAIAssessment({ title: form.title, description: form.description }, imageFiles);
    setAssessment(result);
    setAssessing(false);
  };

  const next = async () => {
    if (!validateStep()) return;
    const nextStep = Math.min(step + 1, STEPS.length - 1);
    setStep(nextStep);
    if (nextStep === 2) await runAssessment();
  };
  const back = () => setStep((s) => Math.max(s - 1, 0));

  const handleSubmit = () => {
    if (!assessment) return;
    const report = addReport({
      title: form.title.trim(),
      description: form.description.trim(),
      category: assessment.category,
      building: form.building,
      room: form.room.trim(),
      severity: assessment.severity,
      department: assessment.department,
      anonymous: form.anonymous,
      language: form.language,
      reporter: form.anonymous ? 'Anonymous' : user?.name || 'Student',
      aiConfidence: assessment.confidence,
      isDuplicate: assessment.possibleDuplicate,
      isAnomaly: assessment.anomaly,
      images: form.images.length,
    });
    setSubmitted(report);
    addToast(`Report ${report.id} submitted successfully.`, 'success');
  };

  if (submitted) {
    return (
      <div className="max-w-lg mx-auto text-center py-16">
        <div className="w-16 h-16 rounded-full bg-brand-500/15 text-brand-400 flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 size={32} />
        </div>
        <h1 className="text-2xl font-bold mb-2">Report Submitted</h1>
        <p className="text-muted mb-1">Your report ID is</p>
        <p className="text-brand-400 font-mono text-xl mb-6">{submitted.id}</p>
        <div className="flex gap-3 justify-center">
          <button onClick={() => navigate(`/reports/${submitted.id}`)} className="bg-brand-600 hover:bg-brand-500 text-white px-4 py-2.5 rounded-xl font-medium">
            View Details
          </button>
          <button onClick={() => navigate('/dashboard')} className="border border-border hover:bg-bg-soft px-4 py-2.5 rounded-xl font-medium">
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="Submit a Report" subtitle="Report a damaged facility or unsafe condition on campus." />

      <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-1">
        {STEPS.map((s, i) => (
          <React.Fragment key={s}>
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm whitespace-nowrap ${i === step ? 'bg-brand-600 text-white' : i < step ? 'bg-brand-500/15 text-brand-400' : 'bg-bg-soft text-muted'}`}>
              <span className="w-5 h-5 rounded-full bg-black/20 flex items-center justify-center text-xs">{i + 1}</span>
              {s}
            </div>
            {i < STEPS.length - 1 && <div className="w-6 h-px bg-border shrink-0" />}
          </React.Fragment>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-bg-card border border-border rounded-2xl p-5 sm:p-6">
          {step === 0 && (
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">Concern Title</label>
                <input
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. Cracked wall near stairwell"
                  className="w-full mt-1 bg-bg-soft border border-border rounded-xl px-3 py-2.5 text-sm outline-none focus:border-brand-500"
                />
                {errors.title && <p className="text-red-400 text-xs mt-1">{errors.title}</p>}
              </div>
              <div>
                <label className="text-sm font-medium">Description</label>
                <textarea
                  rows={5}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Describe the issue in detail..."
                  className="w-full mt-1 bg-bg-soft border border-border rounded-xl px-3 py-2.5 text-sm outline-none focus:border-brand-500"
                />
                {errors.description && <p className="text-red-400 text-xs mt-1">{errors.description}</p>}
              </div>
              <div>
                <label className="text-sm font-medium">Category (optional — AI will also suggest one)</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-1">
                  {CATEGORIES.map((c) => (
                    <button
                      type="button"
                      key={c}
                      onClick={() => setForm({ ...form, category: c })}
                      className={`text-sm px-3 py-2 rounded-xl border text-left ${form.category === c ? 'border-brand-500 bg-brand-500/10 text-brand-400' : 'border-border text-muted hover:bg-bg-soft'}`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-sm font-medium">Upload Photo</label>
                <div className="mt-1">
                  <FileUploader files={form.images} onChange={(images) => setForm({ ...form, images })} />
                </div>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Building</label>
                  <select
                    value={form.building}
                    onChange={(e) => setForm({ ...form, building: e.target.value })}
                    className="w-full mt-1 bg-bg-soft border border-border rounded-xl px-3 py-2.5 text-sm outline-none focus:border-brand-500"
                  >
                    {BUILDINGS.map((b) => <option key={b}>{b}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium">Room Number / Area</label>
                  <input
                    value={form.room}
                    onChange={(e) => setForm({ ...form, room: e.target.value })}
                    placeholder="e.g. 201"
                    className="w-full mt-1 bg-bg-soft border border-border rounded-xl px-3 py-2.5 text-sm outline-none focus:border-brand-500"
                  />
                  {errors.room && <p className="text-red-400 text-xs mt-1">{errors.room}</p>}
                </div>
              </div>
              <div>
                <label className="text-sm font-medium">Preferred Language</label>
                <div className="flex gap-2 mt-1">
                  {LANGUAGES.map((l) => (
                    <button
                      key={l.code}
                      type="button"
                      onClick={() => setForm({ ...form, language: l.code })}
                      className={`px-3 py-2 rounded-xl border text-sm ${form.language === l.code ? 'border-brand-500 bg-brand-500/10 text-brand-400' : 'border-border text-muted hover:bg-bg-soft'}`}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between bg-bg-soft border border-border rounded-xl p-4">
                <div>
                  <div className="font-medium">Report Anonymously</div>
                  <div className="text-muted text-sm">Your identity will not be shown to staff.</div>
                </div>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, anonymous: !form.anonymous })}
                  className={`w-11 h-6 rounded-full relative transition ${form.anonymous ? 'bg-brand-600' : 'bg-border'}`}
                >
                  <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition ${form.anonymous ? 'left-5' : 'left-0.5'}`} />
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div>
              <AIAssessmentCard assessment={assessment} loading={assessing} />
              {!assessing && assessment && (
                <button onClick={runAssessment} className="mt-3 text-brand-400 text-sm hover:underline">
                  Re-run assessment
                </button>
              )}
            </div>
          )}

          {step === 3 && assessment && (
            <div className="space-y-4 text-sm">
              <h3 className="font-semibold text-base mb-2">Review your report</h3>
              {[
                ['Title', form.title],
                ['Description', form.description],
                ['Predicted Category', assessment.category],
                ['Building', form.building],
                ['Room / Area', form.room],
                ['Preferred Language', LANGUAGES.find((l) => l.code === form.language)?.label],
                ['Anonymous', form.anonymous ? 'Yes' : 'No'],
                ['Photos Attached', form.images.length],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between border-b border-border pb-2">
                  <span className="text-muted">{k}</span>
                  <span className="font-medium text-right max-w-[60%]">{v}</span>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-between mt-6">
            <button
              onClick={back}
              disabled={step === 0}
              className="flex items-center gap-2 border border-border hover:bg-bg-soft disabled:opacity-40 px-4 py-2.5 rounded-xl font-medium"
            >
              <ArrowLeft size={16} /> Back
            </button>
            {step < STEPS.length - 1 ? (
              <button
                onClick={next}
                disabled={step === 2 && assessing}
                className="flex items-center gap-2 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white px-4 py-2.5 rounded-xl font-medium"
              >
                Continue <ArrowRight size={16} />
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={!assessment}
                className="flex items-center gap-2 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white px-4 py-2.5 rounded-xl font-medium"
              >
                Submit Report <ArrowRight size={16} />
              </button>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-bg-card border border-border rounded-2xl p-5 text-center">
            <div className="w-10 h-10 rounded-full bg-brand-500/15 text-brand-400 flex items-center justify-center mx-auto mb-2">
              <Sparkles size={18} />
            </div>
            <h3 className="font-semibold mb-1">AI Damage Assessment</h3>
            <p className="text-muted text-sm">Fill in the title and description to see a simulated AI assessment of your report.</p>
          </div>
          <div className="bg-bg-card border border-border rounded-2xl p-5">
            <h3 className="font-semibold mb-2">Tips for a good report</h3>
            <ul className="text-muted text-sm space-y-1.5 list-disc list-inside">
              <li>Take a clear, well-lit photo of the damage.</li>
              <li>Include the exact building and room.</li>
              <li>Describe safety risks if any are present.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
