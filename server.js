// SafeSumbong AI Assessment API
//
// Text classification (category + severity) comes only from the trained NLP model
// served by ml-service/app.py, which applies the temperature calibration and review
// thresholds saved by mock_model_calibrated.ipynb. When photos are attached and GEMINI_API_KEY is set,
// Gemini looks at the photos alone (never the report text) and predicts a severity.
// That photo prediction is supporting evidence only: an agreeing photo can raise the
// confidence score, but a report without photos can still reach 100%.
//
// The Gemini call uses the structured-JSON response pattern from AnshiPandey/CivicAI
// (https://github.com/AnshiPandey/CivicAI), narrowed here to photo severity only.
//
// This is a small standalone Express server, separate from the Vite dev server. Run it
// alongside `npm run client`, or use `npm run dev` to start both together. On Vercel it
// runs as a serverless function instead (api/index.js imports the app; see vercel.json).

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import { SEVERITIES, normalizeSeverity } from './src/lib/mockData.js';
import { twoFactorRouter } from './server/twoFactor.js';
import { createLimiter, defaultNlpTimeoutMs } from './server/rateLimit.js';
import { requireUser } from './server/supabaseAdmin.js';
import { codeSignInRouter } from './server/codeSignIn.js';
import { accountsRouter } from './server/accounts.js';

dotenv.config();
// .env.local has VITE_SUPABASE_URL, which the account features (server/) also need.
// Values already set (from .env or the host, e.g. Vercel) are not overridden.
dotenv.config({ path: '.env.local' });

const app = express();
// Behind Vercel/Render's proxy: req.ip (used by the sign-in rate limits) is the real client.
app.set('trust proxy', 1);
const PORT = process.env.PORT || 3001;
const NLP_SERVICE_URL = process.env.NLP_SERVICE_URL || 'http://127.0.0.1:8000';
// Shared secret the hosted NLP service checks (NLP_API_KEY there too). Unset locally.
const NLP_API_KEY = process.env.NLP_API_KEY || '';
// A hosted NLP service that was asleep (Render's free tier) can take 30-60 s to answer,
// so deployments raise this; the local service answers well within the default.
const NLP_TIMEOUT_MS = defaultNlpTimeoutMs(NLP_SERVICE_URL, process.env.NLP_TIMEOUT_MS);
const GEMINI_TIMEOUT_MS = 20_000;
// Photo limits for /api/analyze-report (the browser sends at most a few ~1024 px JPEGs).
const MAX_IMAGES = 5;
const MAX_IMAGE_CHARS = 2_000_000;
const MAX_IMAGES_TOTAL_CHARS = 4_000_000;
// shortcut: in-memory, per-instance on Vercel; move to Supabase/Redis if abused
const analyzeLimiter = createLimiter(15, 10 * 60 * 1000); // per user

// Review thresholds come from the trained model (see mock_model_calibrated.ipynb).
// This is only used if the NLP service does not send one.
const FALLBACK_THRESHOLD = 0.7;
// An agreeing photo closes at most this share of the gap between the text
// severity confidence and 100%, scaled by how confident the photo prediction is.
const PHOTO_SUPPORT_WEIGHT = 0.3;
// Where Gemini thinks each photo came from. Anything other than an on-site camera photo
// (or "can't tell") flags the report for review and gives no confidence boost.
const PHOTO_SOURCES = [
  'camera_photo',
  'screenshot',
  'photo_of_screen',
  'stock_or_web_image',
  'edited_or_generated',
  'unclear',
];
const TRUSTED_PHOTO_SOURCES = ['camera_photo', 'unclear'];

app.use(cors());
// Photos for the AI check are resized in the browser to at most 1024 px JPEG and capped at
// about 4 MB in total (see prepareAnalysisImage and aiClient.js), which also keeps requests
// under Vercel's 4.5 MB body limit.
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

async function getNlpAssessment({ title, description, zone }) {
  const response = await fetch(`${NLP_SERVICE_URL}/predict`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(NLP_API_KEY ? { 'X-NLP-Key': NLP_API_KEY } : {}),
    },
    body: JSON.stringify({ title, description, zone }),
    signal: AbortSignal.timeout(NLP_TIMEOUT_MS),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw Object.assign(new Error(result.error || `NLP service returned ${response.status}.`), { status: response.status });
  }
  for (const target of ['category', 'severity']) {
    const prediction = result[target];
    if (!prediction || typeof prediction.label !== 'string' || !Number.isFinite(prediction.confidence)) {
      throw new Error(`NLP service returned an unexpected ${target} result. Restart ml-service/app.py.`);
    }
  }
  return result;
}

function withTimeout(promise, ms) {
  let timer;
  const timeout = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Gemini timed out.')), ms); });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

function toImagePart(base64Str) {
  let mimeType = 'image/jpeg';
  let data = base64Str;
  const match = typeof base64Str === 'string' && base64Str.match(/^data:([^;]+);base64,(.*)$/);
  if (match) {
    mimeType = match[1];
    data = match[2];
  }
  return { inlineData: { mimeType, data } };
}

// Keeps one valid { index, source } per photo from Gemini's reply, sorted by photo number.
function readPhotoSources(entries, photoCount) {
  const byIndex = new Map();
  for (const entry of Array.isArray(entries) ? entries : []) {
    const index = Number(entry?.index);
    if (!Number.isInteger(index) || index < 1 || index > photoCount || byIndex.has(index)) continue;
    if (!PHOTO_SOURCES.includes(entry?.source)) continue;
    byIndex.set(index, { index, source: entry.source });
  }
  return [...byIndex.values()].sort((a, b) => a.index - b.index);
}

// Predicts severity from the attached photos only. Returns null when there is nothing
// to analyze, no API key, or Gemini fails — the photo check is optional.
async function analyzePhotoSeverity(images) {
  const photos = (Array.isArray(images) ? images : []).filter((image) => typeof image === 'string' && image);
  const apiKey = process.env.GEMINI_API_KEY;
  if (!photos.length || !apiKey) return null;

  try {
    const ai = new GoogleGenAI({ apiKey });
    const prompt = `You are checking photo evidence for a campus facility-issue report at De La Salle University-Dasmariñas (DLSU-D).

Look ONLY at the attached photo(s). Judge the severity of the facility issue that is visible, using exactly one of:
- Mild: cosmetic damage or no risk to people.
- Concerning: an inconvenience or a moderate safety concern.
- Severe: disruptive, or an immediate safety hazard.

Also report:
- confidence: how sure you are of that severity, 0-100.
- showsFacilityIssue: false if the photos do not show a campus facility issue at all.
- observation: one short sentence describing what the photos show.
- photos: one entry per photo. The photos are numbered 1 to ${photos.length} in the order they were attached. For each, give its index and where it most likely came from (source), using exactly one of:
  - camera_photo: an original photo taken on site with a phone or camera.
  - screenshot: a capture of a phone or computer screen (status bar, app interface, chat bubbles, browser UI).
  - photo_of_screen: a photo of a monitor, phone, TV, or printed picture instead of the real scene.
  - stock_or_web_image: a professional, stock, watermarked, or downloaded image.
  - edited_or_generated: visibly edited, composited, or AI-generated.
  - unclear: you cannot tell.
  Only choose something other than camera_photo or unclear when you can see evidence for it.`;

    // Time-boxed so slow photo trouble never delays the text prediction (Promise.all below).
    const response = await withTimeout(ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: { parts: [...photos.map(toImagePart), { text: prompt }] },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            severity: { type: Type.STRING, description: `One of: ${SEVERITIES.join(', ')}` },
            confidence: { type: Type.INTEGER, description: 'Confidence percentage, 0-100.' },
            showsFacilityIssue: { type: Type.BOOLEAN },
            observation: { type: Type.STRING },
            photos: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  index: { type: Type.INTEGER, description: `Photo number, 1 to ${photos.length}.` },
                  source: { type: Type.STRING, description: `One of: ${PHOTO_SOURCES.join(', ')}` },
                },
                required: ['index', 'source'],
              },
            },
          },
          required: ['severity', 'confidence', 'showsFacilityIssue', 'observation', 'photos'],
        },
      },
    }), GEMINI_TIMEOUT_MS);

    const result = JSON.parse(response.text || '{}');
    if (!SEVERITIES.includes(result.severity)) {
      throw new Error(`Gemini returned an unsupported severity: ${result.severity}`);
    }
    const confidence = Math.max(0, Math.min(100, Math.round(Number(result.confidence) || 0)));
    return {
      severity: result.severity,
      confidence,
      showsFacilityIssue: result.showsFacilityIssue !== false,
      observation: typeof result.observation === 'string' ? result.observation : '',
      sources: readPhotoSources(result.photos, photos.length),
    };
  } catch (error) {
    console.warn('Photo severity check unavailable:', error.message);
    return null;
  }
}

// Probabilities are compared unrounded (as in the notebook's analyze()) and only
// turned into whole percents for display. Flooring means a score shown as 74% is
// never really below a 74% threshold. The tiny epsilon absorbs float error (0.29 * 100).
const toPercent = (probability) => Math.floor(probability * 100 + 1e-9);
const thresholdPercent = (threshold) => Math.round(threshold * 100);

function readThreshold(prediction) {
  return Number.isFinite(prediction.threshold) ? prediction.threshold : FALLBACK_THRESHOLD;
}

function runnerUpPercent(prediction) {
  const runnerUp = prediction.runnerUp;
  if (!runnerUp || typeof runnerUp.label !== 'string' || !Number.isFinite(runnerUp.confidence)) return null;
  return { label: runnerUp.label, confidence: toPercent(runnerUp.confidence) };
}

// Combines the calibrated NLP predictions with the optional photo check and decides
// whether the report needs staff review. Each classifier is compared with its own
// threshold. The photo only predicts severity, so it can only support severity.
function buildAssessment(nlp, photo, reporterSeverity) {
  const category = nlp.category;
  const severity = nlp.severity;
  const categoryThreshold = readThreshold(category);
  const severityThreshold = readThreshold(severity);

  const textSeverity = severity.confidence;
  let severityProbability = textSeverity;
  let photoCheck = 'not_analyzed';
  const suspiciousPhotos = (photo?.sources || []).filter(
    (entry) => !TRUSTED_PHOTO_SOURCES.includes(entry.source),
  );

  if (suspiciousPhotos.length) {
    // A screenshot or stock image that happens to agree must not raise the confidence.
    photoCheck = 'suspicious';
  } else if (photo && !photo.showsFacilityIssue) {
    photoCheck = 'no_issue_visible';
  } else if (photo && photo.severity === severity.label) {
    const boost = (1 - textSeverity) * PHOTO_SUPPORT_WEIGHT * (photo.confidence / 100);
    severityProbability = Math.min(1, textSeverity + boost);
    photoCheck = 'supports';
  } else if (photo) {
    photoCheck = 'differs';
  }

  const categoryConfidence = toPercent(category.confidence);
  const severityConfidence = toPercent(severityProbability);
  const textSeverityConfidence = toPercent(textSeverity);

  const reviewReasons = [];
  if (category.confidence < categoryThreshold) {
    reviewReasons.push({
      code: 'low_category_confidence',
      confidence: categoryConfidence,
      threshold: thresholdPercent(categoryThreshold),
      alwaysReview: categoryThreshold > 1,
    });
  }
  if (severityProbability < severityThreshold) {
    reviewReasons.push({
      code: 'low_severity_confidence',
      confidence: severityConfidence,
      threshold: thresholdPercent(severityThreshold),
      alwaysReview: severityThreshold > 1,
    });
  }
  if (reporterSeverity && reporterSeverity !== severity.label) {
    reviewReasons.push({ code: 'severity_mismatch', reporterSeverity, modelSeverity: severity.label });
  }
  if (photoCheck === 'differs') {
    reviewReasons.push({ code: 'photo_mismatch', photoSeverity: photo.severity, modelSeverity: severity.label });
  }
  if (suspiciousPhotos.length) {
    reviewReasons.push({ code: 'photo_authenticity', photos: suspiciousPhotos });
  }

  const reasoning = reviewReasons.length
    ? 'The NLP model predicted the category and severity from the report text, but the result needs a staff member to review it.'
    : 'Category and severity were predicted from the report title, description, and zone using the trained NLP model.';

  return {
    category: category.label,
    severity: severity.label,
    // Saved as reports.ai_confidence: the severity confidence, including any photo support.
    confidence: severityConfidence,
    categoryConfidence,
    severityConfidence,
    textSeverityConfidence,
    categoryThreshold: thresholdPercent(categoryThreshold),
    severityThreshold: thresholdPercent(severityThreshold),
    categoryRunnerUp: runnerUpPercent(category),
    severityRunnerUp: runnerUpPercent(severity),
    calibrated: nlp.calibrated === true,
    photo: photo
      ? {
        severity: photo.severity,
        confidence: photo.confidence,
        observation: photo.observation,
        boost: severityConfidence - textSeverityConfidence,
        sources: photo.sources,
      }
      : null,
    photoCheck,
    reporterSeverity: reporterSeverity || null,
    reviewReasons,
    needsReview: reviewReasons.length > 0,
    reasoning,
    detectedLanguage: null,
    source: 'nlp',
  };
}

app.post('/api/analyze-report', requireUser, async (req, res) => {
  const { title, description, images, zone, severity } = req.body || {};
  if (images !== undefined && (!Array.isArray(images) || images.length > MAX_IMAGES
    || images.some((image) => typeof image !== 'string' || image.length > MAX_IMAGE_CHARS)
    || images.reduce((sum, image) => sum + image.length, 0) > MAX_IMAGES_TOTAL_CHARS)) {
    return res.status(400).json({ error: 'Too many or too large photos for the AI check.' });
  }
  const limit = analyzeLimiter.take(req.authUser.id);
  if (!limit.ok) {
    res.set('Retry-After', String(limit.retryAfterSeconds));
    return res.status(429).json({ error: 'Too many AI checks. Wait a moment and try again.' });
  }
  const reporterSeverity = typeof severity === 'string' && severity.trim()
    ? normalizeSeverity(severity.trim())
    : null;

  const [nlpResult, photo] = await Promise.all([
    getNlpAssessment({ title, description, zone }).then(
      (prediction) => ({ prediction }),
      (error) => ({ error }),
    ),
    analyzePhotoSeverity(images),
  ]);

  if (nlpResult.error) {
    if (nlpResult.error.status === 400) return res.status(400).json({ error: nlpResult.error.message });
    if (nlpResult.error.status === 401) {
      console.error('NLP service rejected NLP_API_KEY (401): the key on this server does not match the one on the NLP service.');
    } else {
      console.warn('NLP assessment unavailable:', nlpResult.error.message);
    }
    return res.status(503).json({ error: `The NLP model is unavailable: ${nlpResult.error.message}` });
  }

  return res.json(buildAssessment(nlpResult.prediction, photo, reporterSeverity));
});

app.get('/api/health', async (req, res) => {
  let nlpModelLoaded = false;
  let nlpCalibrated = false;
  try {
    const response = await fetch(`${NLP_SERVICE_URL}/health`, {
      signal: AbortSignal.timeout(2000),
    });
    if (response.ok) {
      const health = await response.json();
      nlpModelLoaded = health.modelLoaded === true;
      nlpCalibrated = health.calibrated === true;
    }
  } catch (error) {
    console.warn('NLP health check unavailable:', error.message);
  }

  res.json({
    ok: true,
    nlpModelLoaded,
    nlpCalibrated,
    photoAnalysisConfigured: Boolean(process.env.GEMINI_API_KEY),
  });
});

// Second sign-in step (email codes), signing in with an emailed code instead of the
// password, and the admin Accounts page. See server/.
app.use('/api/2fa', twoFactorRouter);
app.use('/api/sign-in-code', codeSignInRouter);
app.use('/api/admin/accounts', accountsRouter);

// Errors from the routes above come back as JSON the app can show.
// eslint-disable-next-line no-unused-vars
app.use((error, req, res, next) => {
  console.error(`${req.method} ${req.path} failed:`, error);
  res.status(500).json({ error: 'Something went wrong on the server. Try again.' });
});

// Vercel calls the exported app for each request; everywhere else this starts a server.
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`SafeSumbong AI Assessment API running at http://localhost:${PORT}`);
    if (!process.env.GEMINI_API_KEY) {
      console.warn('GEMINI_API_KEY is not set — photos will not be analyzed. Text classification still uses the NLP model.');
    }
  });
}

export default app;
