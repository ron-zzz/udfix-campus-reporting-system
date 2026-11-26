import React, { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, ArrowLeft, Check, CheckCircle2, RotateCw, Eye, ListChecks, FilePlus2, Info, History, Pencil, X } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import FileUploader from '../components/FileUploader.jsx';
import AIAssessmentCard from '../components/AIAssessmentCard.jsx';
import SeverityBadge from '../components/SeverityBadge.jsx';
import Switch from '../components/Switch.jsx';
import Collapse from '../components/Collapse.jsx';
import { Field } from '../components/Field.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useReports } from '../context/ReportsContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { CATEGORIES, SEVERITY_COLOR, normalizeSeverity } from '../lib/mockData';
import { categoryIcon } from '../lib/categoryIcons';
import { getAIAssessment, warmUpAIService } from '../lib/aiClient';
import { useLanguage, translateOption } from '../context/LanguageContext.jsx';
import { reportsPathFor } from '../lib/roles';
import { loadSession, saveSession, removeSession } from '../lib/storage';
import { base, fast } from '../lib/transitions';

const STEP_VARIANTS = {
  enter: (direction) => ({ opacity: 0, x: direction * 16 }),
  center: { opacity: 1, x: 0 },
  exit: (direction) => ({ opacity: 0, x: direction * -16 }),
};

const STEP_KEYS = ['stepDetails', 'stepLocationOptions', 'stepAIPreview', 'stepReviewSubmit'];
const ZONES = ['Hallway', 'Front Stair', 'Back Stair', 'Restroom', 'Classrooms', 'Faculty Rooms', 'Help Desk Room', 'Admin Rooms'];
const FLOORS = ['1st floor', '2nd floor'];
// Zones with numbered rooms. Everywhere else the "additional details" box describes the exact spot.
const ROOM_ZONES = ['Classrooms', 'Faculty Rooms', 'Help Desk Room', 'Admin Rooms'];
const SEVERITY_CHOICES = ['Mild', 'Concerning', 'Severe'];
const SEVERITY_HINTS = { Mild: 'severityMildHint', Concerning: 'severityConcerningHint', Severe: 'severitySevereHint' };
const SEVERITY_SELECTED = {
  Mild: 'border-[color:var(--chart-mild)] bg-info/10',
  Concerning: 'border-[color:var(--chart-concerning)] bg-warning/10',
  Severe: 'border-[color:var(--chart-severe)] bg-danger/10',
};

const buildInitialForm = () => ({
  title: '',
  description: '',
  category: CATEGORIES[0],
  // No preset: the reporter must choose, because the AI compares its severity
  // with this choice and flags disagreements for staff review.
  severity: '',
  building: 'ICTC Building',
  zone: '',
  floor: '',
  room: '',
  locationDetails: '',
  language: 'en',
  anonymous: false,
  images: [],
});

// Unfinished reports are kept per account in sessionStorage (cleared when the tab closes).
// Photos can't be stored there, so only their count is kept to remind the reporter.
const draftKeyFor = (userId) => (userId ? `report-draft:${userId}` : null);

function readDraft(key) {
  const draft = key ? loadSession(key, null) : null;
  return draft && typeof draft.form === 'object' && draft.form !== null ? draft : null;
}

// Adds the reused-photo result to an assessment. A reused photo counts as a possible
// duplicate and, when the AI assessment is available, flags the report for staff review.
function withPhotoReuse(assessment, reusedPhotos) {
  const reused = Array.isArray(reusedPhotos) ? reusedPhotos : [];
  const next = {
    ...assessment,
    reusedPhotos: reused,
    possibleDuplicate: assessment.possibleDuplicate == null
      ? assessment.possibleDuplicate
      : Boolean(assessment.possibleDuplicate || reused.length),
  };
  if (assessment.unavailable) return next;

  const reviewReasons = (assessment.reviewReasons || []).filter((reason) => reason.code !== 'photo_reused');
  if (reused.length) reviewReasons.push({ code: 'photo_reused', photos: reused });
  return { ...next, reviewReasons, needsReview: reviewReasons.length > 0 };
}

export default function SubmitReport() {
  const { user } = useAuth();
  const { addReport, checkDuplicate, checkPhotoReuse } = useReports();
  const { addToast } = useToast();
  const { t } = useLanguage();
  const photoLabelId = useId();
  const anonymousLabelId = useId();
  const anonymousHintId = useId();
  const severityErrorId = useId();
  const formRef = useRef(null);
  const stepHeadingRef = useRef(null);

  const draftKey = draftKeyFor(user?.id);
  const [initialDraft] = useState(() => readDraft(draftKey));
  // The AI and review steps need a fresh assessment, so a draft reopens on the details or location step.
  const [step, setStep] = useState(() => Math.min(Number(initialDraft?.step) || 0, 1));
  const [direction, setDirection] = useState(1);
  const [form, setForm] = useState(() => (
    initialDraft ? { ...buildInitialForm(), ...initialDraft.form, images: [] } : buildInitialForm()
  ));
  const [restoredDraft, setRestoredDraft] = useState(() => (
    initialDraft ? { photoCount: Number(initialDraft.photoCount) || 0 } : null
  ));
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(null);
  const [assessment, setAssessment] = useState(null);
  const [assessing, setAssessing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const update = (changes) => setForm((current) => ({ ...current, ...changes }));
  const roomEnabled = ROOM_ZONES.includes(form.zone);

  const hasContent = Boolean(
    form.title.trim() || form.description.trim() || form.images.length || form.locationDetails.trim()
    || form.zone || form.floor || form.severity,
  );

  // Closing the tab clears the draft, so still warn before the tab closes.
  useEffect(() => {
    if (!hasContent || submitted) return undefined;
    const warn = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [hasContent, submitted]);

  // Save the draft on every change, so leaving for another page loses nothing.
  useEffect(() => {
    if (!draftKey || submitted) return;
    if (!hasContent) {
      removeSession(draftKey);
      return;
    }
    const { images, ...fields } = form;
    saveSession(draftKey, {
      form: fields,
      step: Math.min(step, 1),
      photoCount: images.length || restoredDraft?.photoCount || 0,
    });
  }, [draftKey, form, step, submitted, hasContent, restoredDraft]);

  // Free photo previews when leaving the page.
  const imagesRef = useRef(form.images);
  imagesRef.current = form.images;
  useEffect(() => () => imagesRef.current.forEach((image) => URL.revokeObjectURL(image.url)), []);

  // Start waking the AI service now, so it's ready by the AI Preview step.
  useEffect(() => { warmUpAIService(); }, []);

  // Move focus to the new step's heading so keyboard and screen-reader users know where they are.
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    stepHeadingRef.current?.focus();
  }, [step]);

  const validateStep = () => {
    const nextErrors = {};
    if (step === 0) {
      if (!form.title.trim()) nextErrors.title = t('titleRequired');
      if (!form.description.trim()) nextErrors.description = t('descriptionRequired');
    }
    if (step === 1) {
      if (!form.zone) nextErrors.zone = t('zoneRequired');
      if (!form.floor) nextErrors.floor = t('floorRequired');
      if (!form.severity) nextErrors.severity = t('severityRequired');
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      requestAnimationFrame(() => formRef.current?.querySelector('[aria-invalid="true"], [data-invalid="true"]')?.focus());
      return false;
    }
    return true;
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
      const [possibleDuplicate, reusedPhotos] = await Promise.all([
        checkDuplicate({
          title: form.title,
          description: form.description,
          building: form.building,
          zone: form.zone,
          floor: form.floor,
          room: form.room,
        }),
        // Optional: a failed photo lookup must not stop the reporter from continuing.
        checkPhotoReuse(imageFiles).catch((error) => {
          console.error('Reused-photo check unavailable:', error);
          return [];
        }),
      ]);
      setAssessment(withPhotoReuse({ ...result, possibleDuplicate }, reusedPhotos));
    } catch (error) {
      setAssessment(result
        ? { ...result, possibleDuplicate: null, duplicateCheckError: true }
        : { unavailable: true, possibleDuplicate: null, duplicateCheckError: true });
      addToast(t('duplicateCheckFailed').replace('{error}', error.message), 'error');
    } finally {
      setAssessing(false);
    }
  };

  const next = async () => {
    if (!validateStep()) return;
    const nextStep = Math.min(step + 1, STEP_KEYS.length - 1);
    setDirection(1);
    setStep(nextStep);
    if (nextStep === 2) await runAssessment();
  };

  const back = () => {
    setErrors({});
    setDirection(-1);
    setStep((current) => Math.max(current - 1, 0));
  };

  // The AI's category and severity are what get saved when the assessment is available.
  const aiAvailable = Boolean(assessment && !assessment.unavailable);
  const finalCategory = (aiAvailable && assessment.category) || form.category;
  const finalSeverity = normalizeSeverity((aiAvailable && assessment.severity) || form.severity || 'Concerning');
  const categoryChanged = aiAvailable && Boolean(assessment.category) && assessment.category !== form.category;
  const severityChanged = aiAvailable && Boolean(assessment.severity) && form.severity !== '' && finalSeverity !== normalizeSeverity(form.severity);

  const reset = () => {
    if (draftKey) removeSession(draftKey);
    setRestoredDraft(null);
    setSubmitted(null);
    setDirection(-1);
    setStep(0);
    setErrors({});
    setAssessment(null);
    setForm(buildInitialForm());
  };

  const startOver = () => {
    form.images.forEach((image) => URL.revokeObjectURL(image.url));
    reset();
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const imageFiles = form.images.map((item) => item.file).filter(Boolean);
      // Re-checked at submit time, in case another report was filed since the AI preview.
      const [textDuplicate, reusedPhotos] = await Promise.all([
        checkDuplicate({
          title: form.title,
          description: form.description,
          building: form.building,
          zone: form.zone,
          floor: form.floor,
          room: form.room,
        }),
        checkPhotoReuse(imageFiles).catch((error) => {
          console.error('Reused-photo check unavailable:', error);
          return assessment?.reusedPhotos || [];
        }),
      ]);
      const finalAssessment = aiAvailable
        ? withPhotoReuse({ ...assessment, possibleDuplicate: textDuplicate }, reusedPhotos)
        : null;
      const isDuplicate = Boolean(textDuplicate || reusedPhotos.length);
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
        reporter: form.anonymous ? 'Anonymous' : user?.name || 'Reporter',
        aiConfidence: assessment?.confidence ?? null,
        isDuplicate,
        needsReview: Boolean(finalAssessment?.needsReview),
        aiAssessment: finalAssessment,
      }, imageFiles);

      if (!result.report) throw new Error(t('reportSavedNotLoaded'));
      if (draftKey) removeSession(draftKey);
      setRestoredDraft(null);
      form.images.forEach((image) => URL.revokeObjectURL(image.url));
      setForm(buildInitialForm());
      setStep(0);
      setErrors({});
      setAssessment(null);
      setSubmitted(result.report);
      if (result.imageUploadErrors.length) {
        addToast(t('reportSavedImagesFailed', {
          id: result.report.id,
          count: result.imageUploadErrors.length,
          error: result.imageUploadErrors[0],
        }), 'warning');
      } else {
        addToast(t('reportSubmitToast').replace('{id}', result.report.id), 'success');
      }
    } catch (error) {
      addToast(t('submitFailed', { error: error.message }), 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={base}
        className="card max-w-3xl p-8 text-center"
      >
        <motion.span
          aria-hidden="true"
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', bounce: 0.3, visualDuration: 0.4, delay: 0.1 }}
          className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-brand-500/15 text-accent"
        >
          <CheckCircle2 size={32} />
        </motion.span>
        <h1 className="mb-2 font-display text-3xl font-semibold tracking-tight">{t('reportSubmitted')}</h1>
        <p className="text-muted">
          {t('reportId')}: <span className="report-no font-semibold text-ink">{submitted.id}</span>
        </p>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted">{t('reportSubmittedNext')}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to={`/reports/${submitted.id}`} className="btn btn-primary">
            <Eye size={16} aria-hidden="true" /> {t('viewReport')}
          </Link>
          <Link to={reportsPathFor(user?.role)} className="btn btn-secondary">
            <ListChecks size={16} aria-hidden="true" /> {t('trackMyReports')}
          </Link>
          <button type="button" onClick={reset} className="btn btn-ghost">
            <FilePlus2 size={16} aria-hidden="true" /> {t('submitAnotherReport')}
          </button>
        </div>
      </motion.div>
    );
  }

  const duplicateMissing = Boolean(assessment) && assessment.possibleDuplicate == null;
  const needsRetry = !assessment || assessment.unavailable || duplicateMissing;

  // Grouped by the step each answer came from, so "Edit" can jump straight back to it.
  const reviewGroups = [
    {
      step: 0,
      rows: [
        [t('concernTitleLabel'), form.title],
        [t('description'), <span className="whitespace-pre-line">{form.description}</span>],
        [t('category'), translateOption(finalCategory, t), categoryChanged ? t('aiSuggestedYouChose', { value: translateOption(form.category, t) }) : null],
        [t('uploadedPhoto'), form.images.length ? `${form.images.length} ${t('attached')}` : t('none')],
      ],
    },
    {
      step: 1,
      rows: [
        [t('zone'), translateOption(form.zone, t)],
        [t('floor'), form.floor ? translateOption(form.floor, t) : t('notSpecified')],
        [t('roomNumberOrArea'), form.room || t('notSpecified')],
        [t('additionalLocationDetails'), form.locationDetails || t('none')],
        [t('severity'), <SeverityBadge severity={finalSeverity} />, severityChanged ? t('aiSuggestedYouChose', { value: translateOption(form.severity, t) }) : null],
        [t('anonymousReporting'), form.anonymous ? t('yes') : t('no')],
      ],
    },
    {
      step: null,
      rows: [[t('aiAssessmentRow'), aiAvailable ? t('aiApplied') : t('notAvailable')]],
    },
  ];

  const editStep = (target) => {
    setErrors({});
    setDirection(-1);
    setStep(target);
  };

  return (
    <div className="max-w-3xl">
      <PageHeader title={t('submitAReport')} subtitle={t('submitReportDescription')} />

      <Collapse
        open={Boolean(restoredDraft)}
        role="status"
        className="mb-4 flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-info/30 bg-info/10 p-4 text-sm"
      >
        <div className="flex min-w-0 items-start gap-2">
          <History size={16} className="mt-0.5 shrink-0 text-info" aria-hidden="true" />
          <div>
            <p className="font-semibold text-info">{t('draftRestored')}</p>
            <p className="text-ink">{t('draftRestoredBody')}</p>
            {restoredDraft?.photoCount > 0 && form.images.length === 0 && (
              <p className="mt-1 text-ink">{t('draftReattachPhotos', { count: restoredDraft.photoCount })}</p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button type="button" onClick={startOver} className="btn btn-sm btn-secondary">{t('startOver')}</button>
          <button type="button" onClick={() => setRestoredDraft(null)} aria-label={t('close')} className="icon-btn h-8 w-8">
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      </Collapse>

      <div ref={formRef} className="card p-4 sm:p-6">
        {/* Phones: a short "Step 2 of 4" with a progress bar instead of pills that scroll
            sideways. The step's name is the heading just below. Screen readers hear both from it. */}
        <div aria-hidden="true" className="mb-4 sm:hidden">
          <p className="mb-2 text-xs font-medium text-muted">{t('stepOf', { current: step + 1, total: STEP_KEYS.length })}</p>
          <div className="grid grid-cols-4 gap-1.5">
            {STEP_KEYS.map((key, index) => (
              <span key={key} className={`h-1.5 rounded-full transition-colors ${index <= step ? 'bg-brand-600' : 'bg-border'}`} />
            ))}
          </div>
        </div>
        <ol aria-label={t('reportSteps')} className="mb-6 hidden items-center gap-2 overflow-x-auto pb-1 sm:flex">
          {STEP_KEYS.map((key, index) => (
            <li key={key} className="flex shrink-0 items-center gap-2" aria-current={index === step ? 'step' : undefined}>
              <span
                className={`flex items-center gap-2 whitespace-nowrap rounded-full px-3 py-1.5 text-sm transition-colors ${
                  index === step ? 'bg-brand-600 text-white' : index < step ? 'bg-brand-500/15 text-accent' : 'bg-bg-soft text-muted'
                }`}
              >
                <span aria-hidden="true" className={`flex h-5 w-5 items-center justify-center rounded-full text-xs transition-colors ${index === step ? 'bg-white/20' : 'bg-ink/10'}`}>
                  {index < step ? <Check size={12} /> : index + 1}
                </span>
                {t(key)}
              </span>
              {index < STEP_KEYS.length - 1 && <span aria-hidden="true" className="h-px w-6 shrink-0 bg-border" />}
            </li>
          ))}
        </ol>

        <h2 ref={stepHeadingRef} tabIndex={-1} className="mb-4 text-lg font-semibold focus:outline-none">
          <span className="sr-only">{t('stepOf', { current: step + 1, total: STEP_KEYS.length })}: </span>
          {t(STEP_KEYS[step])}
        </h2>

        <AnimatePresence mode="wait" initial={false} custom={direction}>
          <motion.div
            key={step}
            custom={direction}
            variants={STEP_VARIANTS}
            initial="enter"
            animate="center"
            exit="exit"
            transition={fast}
          >
            {step === 0 && (
              <div className="space-y-5">
                <Field label={t('concernTitle')} required error={errors.title}>
                  {(props) => (
                    <input
                      {...props}
                      value={form.title}
                      maxLength={150}
                      onChange={(event) => update({ title: event.target.value })}
                      placeholder={t('concernTitlePlaceholder')}
                      className="input"
                    />
                  )}
                </Field>

                <Field label={t('description')} required error={errors.description} hint={t('descriptionHint')}>
                  {(props) => (
                    <textarea
                      {...props}
                      rows={5}
                      value={form.description}
                      onChange={(event) => update({ description: event.target.value })}
                      placeholder={t('reportDescriptionPlaceholder')}
                      className="input"
                    />
                  )}
                </Field>

                <fieldset>
                  <legend className="field-label">{t('category')}</legend>
                  <p className="field-hint">{t('categoryHint')}</p>
                  <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {CATEGORIES.map((category) => {
                      const selected = form.category === category;
                      const Icon = categoryIcon(category);
                      return (
                        <button
                          type="button"
                          key={category}
                          aria-pressed={selected}
                          onClick={() => update({ category })}
                          className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm transition ${
                            selected ? 'border-brand-500 bg-brand-500/10 font-medium text-accent' : 'border-control text-muted hover:bg-bg-soft hover:text-ink'
                          }`}
                        >
                          <Icon size={16} aria-hidden="true" className="shrink-0" />
                          <span className="min-w-0">{translateOption(category, t)}</span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                <div role="group" aria-labelledby={photoLabelId}>
                  <p id={photoLabelId} className="field-label">
                    {t('photoUpload')} <span className="font-normal text-muted">({t('optional')})</span>
                  </p>
                  <div className="mt-1">
                    <FileUploader files={form.images} onChange={(images) => update({ images })} />
                  </div>
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label={t('zone')} required error={errors.zone}>
                    {(props) => (
                      <select
                        {...props}
                        value={form.zone}
                        onChange={(event) => {
                          const zone = event.target.value;
                          update({ zone, room: ROOM_ZONES.includes(zone) ? form.room : '' });
                        }}
                        className="input"
                      >
                        <option value="">{t('selectZone')}</option>
                        {ZONES.map((zone) => <option key={zone} value={zone}>{translateOption(zone, t)}</option>)}
                      </select>
                    )}
                  </Field>

                  <Field label={t('floor')} required error={errors.floor}>
                    {(props) => (
                      <select {...props} value={form.floor} onChange={(event) => update({ floor: event.target.value })} className="input">
                        <option value="">{t('selectFloor')}</option>
                        {FLOORS.map((floor) => <option key={floor} value={floor}>{translateOption(floor, t)}</option>)}
                      </select>
                    )}
                  </Field>
                </div>

                <fieldset aria-describedby={errors.severity ? severityErrorId : undefined}>
                  <legend className="field-label">
                    {t('severity')}<span className="text-danger" aria-hidden="true"> *</span>
                  </legend>
                  <p className="field-hint">{t('severityHint')}</p>
                  <div className="mt-2 grid gap-2 sm:grid-cols-3">
                    {SEVERITY_CHOICES.map((severity, index) => {
                      const selected = form.severity === severity;
                      return (
                        <button
                          type="button"
                          key={severity}
                          aria-pressed={selected}
                          data-invalid={errors.severity && index === 0 ? 'true' : undefined}
                          onClick={() => update({ severity })}
                          className={`rounded-xl border p-3 text-left transition ${
                            selected ? SEVERITY_SELECTED[severity] : errors.severity ? 'border-danger/50 hover:bg-bg-soft' : 'border-control hover:bg-bg-soft'
                          }`}
                        >
                          <span className={`flex items-center gap-2 text-sm font-semibold ${SEVERITY_COLOR[severity].text}`}>
                            <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${SEVERITY_COLOR[severity].dot}`} />
                            {translateOption(severity, t)}
                          </span>
                          <span className="mt-1 block text-xs text-muted">{t(SEVERITY_HINTS[severity])}</span>
                        </button>
                      );
                    })}
                  </div>
                  {errors.severity && <p id={severityErrorId} className="field-error">{errors.severity}</p>}
                </fieldset>

                <Field label={t('roomNumberOrArea')} hint={roomEnabled ? t('roomNumberHint') : t('roomNumberDisabledHint')}>
                  {(props) => (
                    <input
                      {...props}
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={form.room}
                      onChange={(event) => update({ room: event.target.value.replace(/\D/g, '') })}
                      placeholder={t('roomNumberOrAreaPlaceholder')}
                      disabled={!roomEnabled}
                      className="input"
                    />
                  )}
                </Field>

                <Field label={<>{t('additionalLocationDetails')} <span className="font-normal text-muted">({t('optional')})</span></>}>
                  {(props) => (
                    <textarea
                      {...props}
                      rows={3}
                      value={form.locationDetails}
                      onChange={(event) => update({ locationDetails: event.target.value })}
                      placeholder={t('locationDetailsPlaceholder')}
                      className="input"
                    />
                  )}
                </Field>

                <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-bg-soft p-4">
                  <div>
                    <div id={anonymousLabelId} className="font-medium">{t('reportAnonymously')}</div>
                    <div id={anonymousHintId} className="text-sm text-muted">{t('anonymityDescription')}</div>
                  </div>
                  <Switch
                    checked={form.anonymous}
                    onChange={(anonymous) => update({ anonymous })}
                    labelledBy={anonymousLabelId}
                    describedBy={anonymousHintId}
                  />
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-3">
                <AIAssessmentCard assessment={assessment} loading={assessing} />
                {!assessing && !assessment && <p className="text-sm text-muted">{t('unavailablePreview')}</p>}
                {!assessing && (
                  <div className="flex flex-wrap items-center gap-3">
                    <button type="button" onClick={runAssessment} className="btn btn-secondary btn-sm">
                      <RotateCw size={14} aria-hidden="true" /> {needsRetry ? t('tryAgain') : t('rerunSuggestion')}
                    </button>
                    {duplicateMissing && <p className="text-sm text-warning">{t('duplicateCheckUnavailable')}</p>}
                  </div>
                )}
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4 text-sm">
                {(categoryChanged || severityChanged) && (
                  <p className="flex items-start gap-2 rounded-xl border border-info/30 bg-info/10 p-3 text-info">
                    <Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" /> {t('aiOverrideNote')}
                  </p>
                )}
                {reviewGroups.map((group) => (
                  <div key={group.step ?? 'ai'}>
                    {group.step !== null && (
                      <div className="flex items-center justify-between gap-3 border-b border-border pb-2">
                        <h3 className="font-semibold text-ink">{t(STEP_KEYS[group.step])}</h3>
                        <button type="button" onClick={() => editStep(group.step)} className="btn btn-sm btn-ghost text-accent">
                          <Pencil size={14} aria-hidden="true" /> {t('edit')}
                          <span className="sr-only">: {t(STEP_KEYS[group.step])}</span>
                        </button>
                      </div>
                    )}
                    <dl className="divide-y divide-border">
                      {group.rows.map(([label, value, note]) => (
                        <div key={label} className="flex flex-col gap-1 py-2.5 sm:flex-row sm:justify-between sm:gap-4">
                          <dt className="text-muted">{label}</dt>
                          <dd className="break-words font-medium sm:max-w-[60%] sm:text-right">
                            {value}
                            {note && <span className="mt-0.5 block text-xs font-normal text-muted">{note}</span>}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* On phones the forward button fills the rest of the row: an easy thumb target. */}
        <div className="mt-6 flex justify-between gap-3">
          <button type="button" onClick={back} disabled={step === 0 || isSubmitting} className="btn btn-secondary">
            <ArrowLeft size={16} aria-hidden="true" /> {t('back')}
          </button>

          {step < STEP_KEYS.length - 1 ? (
            <button
              type="button"
              onClick={next}
              disabled={step === 2 && (assessing || assessment?.possibleDuplicate == null)}
              className="btn btn-primary flex-1 sm:flex-none"
            >
              {t('continue')} <ArrowRight size={16} aria-hidden="true" />
            </button>
          ) : (
            <button type="button" onClick={handleSubmit} disabled={isSubmitting} className="btn btn-primary flex-1 sm:flex-none">
              {isSubmitting ? t('submitting') : t('submitReport')} <ArrowRight size={16} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
