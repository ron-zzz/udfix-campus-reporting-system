// Client for the /api/analyze-report endpoint (server.js). Category and severity come
// from the trained NLP model; attached photos are optionally checked by Gemini as
// supporting evidence. If the API or the NLP model is unavailable, this returns
// { unavailable: true } and the report keeps the reporter's own category and severity.

import { normalizeSeverity } from './mockData';
import { prepareAnalysisImage } from './imageProcessing';

// Vercel rejects request bodies over 4.5 MB. If the photos still add up to more than this
// after shrinking, they're left out: the text is still classified, and the photo check
// shows as not analyzed.
const MAX_IMAGE_PAYLOAD_CHARS = 4_000_000;

async function prepareImages(imageFiles) {
  const images = await Promise.all(imageFiles.filter((f) => f instanceof File).map(prepareAnalysisImage));
  const total = images.reduce((sum, image) => sum + image.length, 0);
  if (total > MAX_IMAGE_PAYLOAD_CHARS) {
    console.warn(`Photos skipped for the AI check: ${total} characters is over the request size limit.`);
    return [];
  }
  return images;
}

// Pings the API so a hosted NLP service that went to sleep (Render's free tier) starts
// waking up while the reporter fills in the form. Errors don't matter here.
export function warmUpAIService() {
  fetch('/api/health').catch(() => {});
}

// `imageFiles` is an array of File objects (see FileUploader). Safe to pass an empty array.
export async function getAIAssessment({ title, description, zone, severity }, imageFiles = []) {
  try {
    const images = await prepareImages(imageFiles);

    const res = await fetch('/api/analyze-report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, description, zone, severity, images }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.error) throw new Error(data.error || 'AI service unavailable');

    return {
      category: data.category,
      severity: normalizeSeverity(data.severity),
      confidence: data.confidence,
      categoryConfidence: data.categoryConfidence,
      severityConfidence: data.severityConfidence,
      textSeverityConfidence: data.textSeverityConfidence,
      categoryThreshold: data.categoryThreshold,
      severityThreshold: data.severityThreshold,
      categoryRunnerUp: data.categoryRunnerUp || null,
      severityRunnerUp: data.severityRunnerUp || null,
      calibrated: data.calibrated === true,
      photo: data.photo || null,
      photoCheck: data.photoCheck || 'not_analyzed',
      reporterSeverity: data.reporterSeverity || null,
      reviewReasons: Array.isArray(data.reviewReasons) ? data.reviewReasons : [],
      needsReview: Boolean(data.needsReview),
      detectedLanguage: data.detectedLanguage,
      reasoning: data.reasoning,
      source: data.source || 'nlp',
    };
  } catch (err) {
    // API server not running, NLP model missing, or offline.
    return { unavailable: true, reason: err.message };
  }
}
