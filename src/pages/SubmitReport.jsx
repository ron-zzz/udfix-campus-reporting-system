import React, { useState } from 'react';
import { ArrowRight, ArrowLeft, CheckCircle2 } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import FileUploader from '../components/FileUploader.jsx';
import AIAssessmentCard from '../components/AIAssessmentCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useReports } from '../context/ReportsContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { CATEGORIES, LANGUAGES } from '../lib/mockData';
import { getAIAssessment } from '../lib/aiClient';

const STEPS = ['Details', 'Location & Options', 'AI Preview', 'Review & Submit'];

const buildInitialForm = () => ({
  title: '',
  description: '',
  category: CATEGORIES[0],
  building: 'ICT Building',
  room: '',
  language: 'en',
  anonymous: false,
  images: [],
});

export default function SubmitReport({ embedded = false }) {
  const { user } = useAuth();
  const { addReport } = useReports();
  const { addToast } = useToast();

  const [step, setStep] = useState(0);
  const [form, setForm] = useState(buildInitialForm);
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(null);
  const [assessment, setAssessment] = useState(null);
  const [assessing, setAssessing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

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
    try {
      const imageFiles = form.images.map((item) => item.file).filter(Boolean);
      const result = await getAIAssessment({ title: form.title, description: form.description }, imageFiles);
      setAssessment(result || { unavailable: true });
    } catch (error) {
      setAssessment({ unavailable: true });
    } finally {
      setAssessing(false);
    }
  };

  const next = async () => {
    if (!validateStep()) return;
    const nextStep = Math.min(step + 1, STEPS.length - 1);
    setStep(nextStep);
    if (nextStep === 2) {
      await runAssessment();
    }
  };

  const back = () => setStep((current) => Math.max(current - 1, 0));

  const handleSubmit = () => {
    if (isSubmitting) return;
    const finalCategory = assessment?.category || form.category;
    const finalSeverity = assessment?.severity || 'Moderate';
    const finalDepartment = assessment?.department || 'Physical Plant Office';

    setIsSubmitting(true);
    const report = addReport({
      title: form.title.trim(),
      description: form.description.trim(),
      category: finalCategory,
      building: 'ICT Building',
      room: form.room.trim(),
      severity: finalSeverity,
      department: finalDepartment,
      anonymous: form.anonymous,
      language: form.language,
      reporter: form.anonymous ? 'Anonymous' : user?.name || 'Student',
      aiConfidence: assessment?.confidence ?? null,
      isDuplicate: assessment?.possibleDuplicate ?? false,
      isAnomaly: assessment?.anomaly ?? false,
      images: form.images.length,
    });

    setSubmitted(report);
    setForm(buildInitialForm());
    setStep(0);
    setErrors({});
    setAssessment(null);
    setIsSubmitting(false);
    addToast(`Report ${report.id} submitted successfully.`, 'success');
  };

  if (submitted) {
    return (
      <div className="max-w-2xl mx-auto text-center py-10">
        <div className="w-16 h-16 rounded-full bg-brand-500/15 text-brand-400 flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 size={32} />
        </div>
        <h1 className="text-2xl font-bold mb-3">Your report was submitted successfully.</h1>
        <p className="text-muted mb-1">Report ID: {submitted.id}</p>
        <button
          onClick={() => {
            setSubmitted(null);
            setStep(0);
            setForm(buildInitialForm());
          }}
          className="bg-brand-600 hover:bg-brand-500 text-white px-5 py-2.5 rounded-xl font-medium mt-6"
        >
          Submit Another Report
        </button>
      </div>
    );
  }

  return (
    <div className={`${embedded ? 'bg-bg-card border border-border rounded-2xl p-4 sm:p-6' : ''}`}>
      {!embedded && (
        <PageHeader title="Submit a Report" subtitle="Report damaged facilities, equipment problems, or unsafe conditions inside the ICT Building." />
      )}

      <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-1">
        {STEPS.map((item, index) => (
          <React.Fragment key={item}>
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm whitespace-nowrap ${index === step ? 'bg-brand-600 text-white' : index < step ? 'bg-brand-500/15 text-brand-400' : 'bg-bg-soft text-muted'}`}>
              <span className="w-5 h-5 rounded-full bg-black/20 flex items-center justify-center text-xs">{index + 1}</span>
              {item}
            </div>
            {index < STEPS.length - 1 && <div className="w-6 h-px bg-border shrink-0" />}
          </React.Fragment>
        ))}
      </div>

      <div className="w-full">
        {step === 0 && (
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Concern Title</label>
              <input
                value={form.title}
                onChange={(event) => setForm({ ...form, title: event.target.value })}
                placeholder="Example: Damaged ceiling inside the computer laboratory"
                className="w-full mt-1 bg-bg-soft border border-border rounded-xl px-3 py-2.5 text-sm outline-none focus:border-brand-500"
              />
              {errors.title && <p className="text-red-400 text-xs mt-1">{errors.title}</p>}
            </div>

            <div>
              <label className="text-sm font-medium">Description</label>
              <textarea
                rows={5}
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
                placeholder="Describe the issue, its condition, and when it was noticed."
                className="w-full mt-1 bg-bg-soft border border-border rounded-xl px-3 py-2.5 text-sm outline-none focus:border-brand-500"
              />
              {errors.description && <p className="text-red-400 text-xs mt-1">{errors.description}</p>}
            </div>

            <div>
              <label className="text-sm font-medium">Category</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-1">
                {CATEGORIES.map((category) => (
                  <button
                    type="button"
                    key={category}
                    onClick={() => setForm({ ...form, category })}
                    className={`text-sm px-3 py-2 rounded-xl border text-left ${form.category === category ? 'border-brand-500 bg-brand-500/10 text-brand-400' : 'border-border text-muted hover:bg-bg-soft'}`}
                  >
                    {category}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-sm font-medium">Photo Upload</label>
              <div className="mt-1">
                <FileUploader files={form.images} onChange={(images) => setForm({ ...form, images })} />
              </div>
              <p className="text-muted text-xs mt-2">Accepted formats: JPG, JPEG, PNG. Maximum file size: 5MB.</p>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium">Building</label>
                <input
                  value={form.building}
                  readOnly
                  className="w-full mt-1 bg-bg-soft border border-border rounded-xl px-3 py-2.5 text-sm text-muted outline-none"
                />
              </div>

              <div>
                <label className="text-sm font-medium">Floor</label>
                <input
                  value={form.floor || ''}
                  onChange={(event) => setForm({ ...form, floor: event.target.value })}
                  placeholder="e.g. 2nd Floor"
                  className="w-full mt-1 bg-bg-soft border border-border rounded-xl px-3 py-2.5 text-sm outline-none focus:border-brand-500"
                />
              </div>
            </div>

            <div>
              <label className="text-sm font-medium">Room or specific area</label>
              <input
                value={form.room}
                onChange={(event) => setForm({ ...form, room: event.target.value })}
                placeholder="Computer Laboratory, Classroom, Faculty Room, Hallway, Stairwell, Restroom, Lobby, Network or Server Room, Electrical Room, Other ICT Building Area"
                className="w-full mt-1 bg-bg-soft border border-border rounded-xl px-3 py-2.5 text-sm outline-none focus:border-brand-500"
              />
              {errors.room && <p className="text-red-400 text-xs mt-1">{errors.room}</p>}
            </div>

            <div>
              <label className="text-sm font-medium">Additional location details</label>
              <textarea
                rows={3}
                value={form.locationDetails || ''}
                onChange={(event) => setForm({ ...form, locationDetails: event.target.value })}
                placeholder="Provide any additional context for the exact location."
                className="w-full mt-1 bg-bg-soft border border-border rounded-xl px-3 py-2.5 text-sm outline-none focus:border-brand-500"
              />
            </div>

            <div className="flex items-center justify-between bg-bg-soft border border-border rounded-xl p-4">
              <div>
                <div className="font-medium">Report anonymously</div>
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
            {!assessing && !assessment && (
              <div className="mt-4 bg-bg-soft border border-dashed border-border rounded-2xl p-5 text-sm text-muted">
                AI preview is currently unavailable. You can continue to review the report and submit it manually for assessment.
              </div>
            )}
            {!assessing && assessment && assessment.unavailable && (
              <div className="mt-4 bg-bg-soft border border-dashed border-border rounded-2xl p-5 text-sm text-muted">
                AI suggestions are not available right now, but your report can still be submitted for review.
              </div>
            )}
            {!assessing && assessment && !assessment.unavailable && (
              <button onClick={runAssessment} className="mt-3 text-brand-400 text-sm hover:underline">
                Re-run AI suggestion
              </button>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4 text-sm">
            <h3 className="font-semibold text-base mb-2">Review & Submit</h3>
            {[
              ['Concern title', form.title],
              ['Description', form.description],
              ['Category', assessment?.category || form.category],
              ['Uploaded photo', form.images.length ? `${form.images.length} attached` : 'None'],
              ['Building', 'ICT Building'],
              ['Floor', form.floor || 'Not specified'],
              ['Room or area', form.room || 'Not specified'],
              ['Additional location details', form.locationDetails || 'None'],
              ['Anonymous reporting', form.anonymous ? 'Yes' : 'No'],
              ['AI suggestion', assessment && !assessment.unavailable ? 'Accepted' : 'Not available'],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between border-b border-border pb-2 gap-4">
                <span className="text-muted">{label}</span>
                <span className="font-medium text-right max-w-[60%] break-words">{value}</span>
              </div>
            ))}
          </div>
        )}

        <div className="flex justify-between mt-6 gap-3">
          <button
            type="button"
            onClick={back}
            disabled={step === 0 || isSubmitting}
            className="flex items-center gap-2 border border-border hover:bg-bg-soft disabled:opacity-40 px-4 py-2.5 rounded-xl font-medium"
          >
            <ArrowLeft size={16} /> Back
          </button>

          {step < STEPS.length - 1 ? (
            <button
              type="button"
              onClick={next}
              disabled={step === 2 && assessing}
              className="flex items-center gap-2 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white px-4 py-2.5 rounded-xl font-medium"
            >
              Continue <ArrowRight size={16} />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="flex items-center gap-2 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white px-4 py-2.5 rounded-xl font-medium"
            >
              {isSubmitting ? 'Submitting...' : 'Submit Report'} <ArrowRight size={16} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
