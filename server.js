// SafeSumbong AI Assessment API
//
// Adapted from AnshiPandey/CivicAI (https://github.com/AnshiPandey/CivicAI) — its
// server-side pattern of calling Google's Gemini API with a structured JSON response
// schema, retargeted here to campus-facility categories and severities instead
// of CivicAI's general civic-issue schema.
//
// This is a small standalone Express server, separate from the Vite dev server. Run it
// alongside `npm run client`, or use `npm run dev` to start both together.

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import { CATEGORIES, SEVERITIES } from './src/lib/mockData.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;
const NLP_SERVICE_URL = process.env.NLP_SERVICE_URL || 'http://127.0.0.1:8000';

app.use(cors());
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ limit: '25mb', extended: true }));

async function getNlpAssessment({ title, description, zone }) {
  const response = await fetch(`${NLP_SERVICE_URL}/predict`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, description, zone }),
    signal: AbortSignal.timeout(5000),
  });
  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.error || `NLP service returned ${response.status}.`);
  }
  return result;
}

app.post('/api/analyze-report', async (req, res) => {
  try {
    const { title, description, images, category, zone, floor, severity } = req.body;

    try {
      const prediction = await getNlpAssessment({ title, description, zone });
      return res.json({
        ...prediction,
        detectedLanguage: null,
        anomaly: prediction.needsReview,
        reasoning: prediction.needsReview
          ? 'The NLP model is uncertain about this prediction. Please have a staff member review it.'
          : 'Category and severity were predicted from the report title, description, and zone using the trained NLP model.',
        source: 'nlp',
      });
    } catch (error) {
      console.warn('NLP assessment unavailable; trying Gemini:', error.message);
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({
        error: 'GEMINI_API_KEY is not configured on the server. Add it to a .env file (see .env.example). Falling back to the built-in simulated assessment.',
      });
    }

    const ai = new GoogleGenAI({ apiKey });

    const imageParts = (images || []).map((base64Str) => {
      let mimeType = 'image/jpeg';
      let data = base64Str;
      const match = typeof base64Str === 'string' && base64Str.match(/^data:([^;]+);base64,(.*)$/);
      if (match) {
        mimeType = match[1];
        data = match[2];
      }
      return { inlineData: { mimeType, data } };
    });

    const textPrompt = `You are the AI triage assistant for SafeSumbong, a campus facility-concern reporting system for De La Salle University-Dasmariñas (DLSU-D).

Report Title: ${title || 'No title provided'}
Report Description: ${description || 'No description provided'}
Selected Category (user): ${category || 'Not specified'}
Selected Zone: ${zone || 'Not specified'}
Selected Floor: ${floor || 'Not specified'}
Selected Severity (user): ${severity || 'Not specified'}

Analyze the text and any attached photos of the reported facility issue. Classify it using ONLY the following controlled vocabularies:

Category — choose exactly one of: ${CATEGORIES.join(', ')}.
Severity — choose exactly one of: ${SEVERITIES.join(', ')} (Mild = cosmetic/no risk, Concerning = inconvenience or a moderate safety concern, Severe = disruptive or an immediate safety hazard).

Also determine:
- When determining confidence, reduce it if the report text/images do not match the selected category, zone, floor, or user-selected severity.
- A confidence score (0-100) for your classification.
- The most likely language of the description: "en" (English), "fil" (Filipino/Tagalog), or "ceb" (Cebuano).
- Whether this report shows anomalous patterns worth flagging for priority human review — e.g. an urgent safety hazard, inconsistent text/image, or a likely fake/prank report (true/false).
- A short one-to-two sentence plain-language reasoning for your classification.
- One short, practical safety tip for students near this issue while it's unresolved.`;

    const parts = [...imageParts, { text: textPrompt }];

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: { parts },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            category: { type: Type.STRING, description: `One of: ${CATEGORIES.join(', ')}` },
            severity: { type: Type.STRING, description: `One of: ${SEVERITIES.join(', ')}` },
            confidence: { type: Type.INTEGER, description: 'Confidence percentage, 0-100.' },
            detectedLanguage: { type: Type.STRING, description: 'One of: en, fil, ceb.' },
            anomaly: { type: Type.BOOLEAN },
            reasoning: { type: Type.STRING },
            safetyTip: { type: Type.STRING },
          },
          required: [
            'category', 'severity', 'confidence',
            'detectedLanguage', 'anomaly', 'reasoning', 'safetyTip',
          ],
        },
      },
    });

    const resultText = response.text || '{}';
    const analysis = JSON.parse(resultText);

    // Guard against the model drifting outside our controlled vocabularies.
    if (!CATEGORIES.includes(analysis.category)) analysis.category = 'Other';
    if (!SEVERITIES.includes(analysis.severity)) analysis.severity = 'Mild';

    // Tag as anomaly when confidence is low.
    if ((analysis.confidence ?? 100) < 70) analysis.anomaly = true;

    // Add a fixed 5% boost to the confidence rating.
    analysis.confidence = Math.min(100, (analysis.confidence ?? 0) + 5);

    return res.json({ ...analysis, source: 'gemini' });
  } catch (error) {
    console.error('Error analyzing report with Gemini:', error);
    return res.status(500).json({ error: error.message || 'Failed to analyze the report using AI.' });
  }
});

app.get('/api/health', async (req, res) => {
  let nlpModelLoaded = false;
  try {
    const response = await fetch(`${NLP_SERVICE_URL}/health`, {
      signal: AbortSignal.timeout(2000),
    });
    if (response.ok) {
      const health = await response.json();
      nlpModelLoaded = health.modelLoaded === true;
    }
  } catch (error) {
    console.warn('NLP health check unavailable:', error.message);
  }

  res.json({
    ok: true,
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    nlpModelLoaded,
  });
});

app.listen(PORT, () => {
  console.log(`SafeSumbong AI Assessment API running at http://localhost:${PORT}`);
  if (!process.env.GEMINI_API_KEY) {
    console.warn('⚠️  GEMINI_API_KEY is not set — reports will use the NLP service if its model is installed, otherwise the frontend will fall back to the simulated assessment.');
  }
});
