import React, { useState } from 'react';
import { ArrowRight, ArrowLeft, CheckCircle2 } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import FileUploader from '../components/FileUploader.jsx';
import AIAssessmentCard from '../components/AIAssessmentCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useReports } from '../context/ReportsContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { CATEGORIES, LANGUAGES, SEVERITIES, normalizeSeverity } from '../lib/mockData';
import { getAIAssessment } from '../lib/aiClient';
import { useLanguage, translateOption } from '../context/LanguageContext.jsx';

const STEP_KEYS = ['stepDetails', 'stepLocationOptions', 'stepAIPreview', 'stepReviewSubmit'];
const ZONES = ['Hallway', 'Front Stair', 'Back Stair', 'Restroom', 'Classrooms', 'Faculty Rooms', 'Help Desk Room', 'Admin Rooms'];
const FLOORS = ['1st floor', '2nd floor'];

const buildInitialForm = () => ({
  title: '',
  description: '',
  category: CATEGORIES[0],
  // No preset: the reporter must choose, because the AI compares its severity
  // with this choice and flags disagreements for staff review.
  severity: '',
  building: 'ICT Building',
  zone: '',
  floor: '',
  room: '',
  language: 'en',
  anonymous: false,
  images: [],
});

export default function SubmitReport({ embedded = false }) {
  const { user } = useAuth();
  const { addReport, checkDuplicate } = useReports();
  const { addToast } = useToast();
  const { t } = useLanguage();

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
      if (!form.title.trim()) errs.title = t('titleRequired');
      if (!form.description.trim()) errs.description = t('descriptionRequired');
    }
    if (step === 1) {
      if (!form.zone) errs.zone = t('zoneRequired');
      if (!form.severity) errs.severity = t('severityRequired');
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const runAssessment = async () => {
    setAssessing(true);
    setAssessment(null);
    let result;
    try {
      const imageFiles = form.images.map((item) => item.file).filter(Boolean);
      // Never throws: returns { unavailable: true } when the NLP model can't be reached,
      // and the duplicate check below still runs so the reporter can continue.
      result = await getAIAssessment({ title: form.title, description: form.description, zone: form.zone, severity: form.severity }, imageFiles);
      const possibleDuplicate = await checkDuplicate({
        title: form.title,
        description: form.description,
        building: form.building,
        zone: form.zone,
        floor: form.floor,
        room: form.room,
      });
      setAssessment({ ...result, possibleDuplicate });
    } catch (error) {
      setAssessment(result
        ? { ...result, possibleDuplicate: null, duplicateCheckError: true }
        : { unavailable: true });
      addToast(t('duplicateCheckFailed').replace('{error}', error.message), 'error');
    } finally {
      setAssessing(false);
    }
  };

  const next = async () => {
    if (!validateStep()) return;
    const nextStep = Math.min(step + 1, STEP_KEYS.length - 1);
    setStep(nextStep);
    if (nextStep === 2) {
      await runAssessment();
    }
  };

  const back = () => setStep((current) => Math.max(current - 1, 0));

  const handleSubmit = async () => {
    if (isSubmitting) return;
    const finalCategory = assessment?.category || form.category;
    const finalSeverity = normalizeSeverity(assessment?.severity || form.severity || 'Concerning');
    setIsSubmitting(true);
    try {
      const isDuplicate = await checkDuplicate({
        title: form.title,
        description: form.description,
        building: form.building,
        zone: form.zone,
        floor: form.floor,
        room: form.room,
      });
      const result = await addReport({
        title: form.title.trim(),
        description: form.description.trim(),
        category: finalCategory,
        building: form.building,
        zone: form.zone,
        floor: form.floor?.trim() || '',
        room: form.room.trim(),
        locationDetails: form.locationDetails?.trim() || '',
        severity: finalSeverity,
        anonymous: form.anonymous,
        language: form.language,
        reporter: form.anonymous ? 'Anonymous' : user?.name || 'Student',
        aiConfidence: assessment?.confidence ?? null,
        isDuplicate,
        needsReview: Boolean(assessment?.needsReview),
        aiAssessment: assessment && !assessment.unavailable ? assessment : null,
      }, form.images.map((item) => item.file).filter(Boolean));

      if (!result.report) throw new Error('The report was saved, but it could not be loaded. Refresh the page to check it.');
      setSubmitted(result.report);
      form.images.forEach((image) => URL.revokeObjectURL(image.url));
      setForm(buildInitialForm());
      setStep(0);
      setErrors({});
      setAssessment(null);
      if (result.imageUploadErrors.length) {
        addToast(`Report ${result.report.id} was saved, but ${result.imageUploadErrors.length} evidence image(s) could not be uploaded: ${result.imageUploadErrors[0]}`, 'warning');
      } else {
        addToast(t('reportSubmitToast').replace('{id}', result.report.id), 'success');
      }
    } catch (error) {
      addToast(`Could not submit report: ${error.message}`, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="max-w-2xl mx-auto text-center py-10">
        <div className="w-16 h-16 rounded-full bg-brand-500/15 text-brand-400 flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 size={32} />
        </div>
        <h1 className="text-2xl font-bold mb-3">{t('reportSubmitted')}</h1>
        <p className="text-muted mb-1">{t('reportId')}: {submitted.id}</p>
        <button
          onClick={() => {
            setSubmitted(null);
            setStep(0);
            setForm(buildInitialForm());
          }}
          className="bg-brand-600 hover:bg-brand-500 text-white px-5 py-2.5 rounded-xl font-medium mt-6"
        >
          {t('submitAnotherReport')}
        </button>
      </div>
    );
  }

  return (
    <div className={`${embedded ? 'bg-bg-card border border-border rounded-2xl p-4 sm:p-6' : ''}`}>
      {!embedded && (
        <PageHeader title={t('submitAReport')} subtitle={t('submitReportDescription')} />
      )}

      <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-1">
        {STEP_KEYS.map((key, index) => (
          <React.Fragment key={key}>
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm whitespace-nowrap ${index === step ? 'bg-brand-600 text-white' : index < step ? 'bg-brand-500/15 text-brand-400' : 'bg-bg-soft text-muted'}`}>
              <span className="w-5 h-5 rounded-full bg-black/20 flex items-center justify-center text-xs">{index + 1}</span>
              {t(key)}
            </div>
            {index < STEP_KEYS.length - 1 && <div className="w-6 h-px bg-border shrink-0" />}
          </React.Fragment>
        ))}
      </div>

      <div className="w-full">
        {step === 0 && (
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">{t('concernTitle')}</label>
              <input
                value={form.title}
                onChange={(event) => setForm({ ...form, title: event.target.value })}
                placeholder={t('concernTitlePlaceholder')}
                className="w-full mt-1 bg-bg-soft border border-border rounded-xl px-3 py-2.5 text-sm outline-none focus:border-brand-500"
              />
              {errors.title && <p className="text-red-400 text-xs mt-1">{errors.title}</p>}
            </div>

            <div>
              <label className="text-sm font-medium">{t('description')}</label>
              <textarea
                rows={5}
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
                placeholder={t('reportDescriptionPlaceholder')}
                className="w-full mt-1 bg-bg-soft border border-border rounded-xl px-3 py-2.5 text-sm outline-none focus:border-brand-500"
              />
              {errors.description && <p className="text-red-400 text-xs mt-1">{errors.description}</p>}
            </div>

            <div>
              <label className="text-sm font-medium">{t('category')}</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-1">
                {CATEGORIES.map((category) => (
                  <button
                    type="button"
                    key={category}
                    onClick={() => setForm({ ...form, category })}
                    className={`text-sm px-3 py-2 rounded-xl border text-left ${form.category === category ? 'border-brand-500 bg-brand-500/10 text-brand-400' : 'border-border text-muted hover:bg-bg-soft'}`}
                  >
                    {translateOption(category, t)}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-sm font-medium">{t('photoUpload')}</label>
              <div className="mt-1">
                <FileUploader files={form.images} onChange={(images) => setForm({ ...form, images })} />
              </div>
              <p className="text-muted text-xs mt-2">{t('acceptedFormats')}</p>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="text-sm font-medium">{t('zone')}</label>
                <select
                  value={form.zone}
                  onChange={(event) => setForm({
                    ...form,
                    zone: event.target.value,
                    room: event.target.value === 'Restroom' ? '' : form.room,
                  })}
                  className="w-full mt-1 bg-bg-soft border border-border rounded-xl px-3 py-2.5 text-sm outline-none focus:border-brand-500"
                >
                  <option value="">{t('selectZone')}</option>
                  {ZONES.map((zone) => <option key={zone} value={zone}>{translateOption(zone, t)}</option>)}
                </select>
                {errors.zone && <p className="text-red-400 text-xs mt-1">{errors.zone}</p>}
              </div>

              <div>
                <label className="text-sm font-medium">{t('floor')}</label>
                <select
                  value={form.floor || ''}
                  onChange={(event) => setForm({ ...form, floor: event.target.value })}
                  className="w-full mt-1 bg-bg-soft border border-border rounded-xl px-3 py-2.5 text-sm outline-none focus:border-brand-500"
                >
                  <option value="">{t('selectFloor') || 'Select a floor'}</option>
                  {FLOORS.map((floor) => <option key={floor} value={floor}>{floor}</option>)}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium">{t('severity')}</label>
                <select
                  value={form.severity}
                  onChange={(event) => setForm({ ...form, severity: event.target.value })}
                  className="w-full mt-1 bg-bg-soft border border-brand-500/40 rounded-xl px-3 py-2.5 text-sm font-semibold outline-none focus:border-brand-500 ring-1 ring-brand-500/20"
                >
                  <option value="">{t('selectSeverity')}</option>
                  {SEVERITIES.map((severity) => {
                    const color = severity === 'Severe' ? '#ef4444' : severity === 'Concerning' ? '#f59e0b' : '#22c55e';
                    return (
                      <option key={severity} value={severity} style={{ color, fontWeight: 600 }}>
                        {translateOption(severity, t)}
                      </option>
                    );
                  })}
                </select>
                {errors.severity && <p className="text-red-400 text-xs mt-1">{errors.severity}</p>}
              </div>
            </div>

            <div>
              <label className="text-sm font-medium">{t('roomNumberOrArea')}</label>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={form.room}
                onChange={(event) => setForm({ ...form, room: event.target.value.replace(/\D/g, '') })}
                placeholder={t('roomNumberOrAreaPlaceholder')}
                disabled={form.zone === 'Restroom' || !/room/i.test(form.zone)}
                className="w-full mt-1 bg-bg-soft border border-border rounded-xl px-3 py-2.5 text-sm outline-none focus:border-brand-500 disabled:opacity-40 disabled:cursor-not-allowed"
              />
            </div>

            <div>
              <label className="text-sm font-medium">{t('additionalLocationDetails')}</label>
              <textarea
                rows={3}
                value={form.locationDetails || ''}
                onChange={(event) => setForm({ ...form, locationDetails: event.target.value })}
                placeholder={t('locationDetailsPlaceholder')}
                className="w-full mt-1 bg-bg-soft border border-border rounded-xl px-3 py-2.5 text-sm outline-none focus:border-brand-500"
              />
            </div>

            <div className="flex items-center justify-between bg-bg-soft border border-border rounded-xl p-4">
              <div>
                <div className="font-medium">{t('reportAnonymously')}</div>
                <div className="text-muted text-sm">{t('anonymityDescription')}</div>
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
                {t('unavailablePreview')}
              </div>
            )}
            {!assessing && assessment && assessment.unavailable && (
              <div className="mt-4 bg-bg-soft border border-dashed border-border rounded-2xl p-5 text-sm text-muted">
                {t('unavailableSuggestions')}
              </div>
            )}
            {!assessing && assessment && !assessment.unavailable && (
              <button onClick={runAssessment} className="mt-3 text-brand-400 text-sm hover:underline">
                {t('rerunSuggestion')}
              </button>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4 text-sm">
            <h3 className="font-semibold text-base mb-2">{t('reviewSubmit')}</h3>
            {[
              [t('concernTitleLabel'), form.title],
              [t('description'), form.description],
              [t('category'), translateOption(assessment?.category || form.category, t)],
              [t('uploadedPhoto'), form.images.length ? `${form.images.length} ${t('attached')}` : t('none')],
              [t('zone'), translateOption(form.zone, t)],
              [t('severity'), translateOption(form.severity, t)],
              [t('floor'), form.floor || t('notSpecified')],
              [t('roomNumberOrArea'), form.room || t('notSpecified')],
              [t('additionalLocationDetails'), form.locationDetails || t('none')],
              [t('anonymousReporting'), form.anonymous ? t('yes') : t('no')],
              [t('aiSuggestion'), assessment && !assessment.unavailable ? t('accepted') : t('notAvailable')],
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
            <ArrowLeft size={16} /> {t('back')}
          </button>

          {step < STEP_KEYS.length - 1 ? (
            <button
              type="button"
              onClick={next}
              disabled={(step === 1 && (!form.zone || !form.floor || !form.severity)) || (step === 2 && (assessing || assessment?.possibleDuplicate == null))}
              className="flex items-center gap-2 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white px-4 py-2.5 rounded-xl font-medium"
            >
              {t('continue')} <ArrowRight size={16} />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="flex items-center gap-2 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white px-4 py-2.5 rounded-xl font-medium"
            >
              {isSubmitting ? t('submitting') : t('submitReport')} <ArrowRight size={16} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
