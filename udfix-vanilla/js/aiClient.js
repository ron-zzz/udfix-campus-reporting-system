// Client for the /api/analyze-report endpoint (server.py), which calls Google's
// Gemini API. Falls back to the local simulateAssessment() mock whenever the API is
// unreachable or not configured, so the app still works out of the box without a key.
// This mirrors the behavior of the original project's aiClient.js exactly — only the
// transport (fetch) and the language it's written in stayed the same; nothing about
// the AI assessment logic itself was changed.

import { normalizeSeverity, simulateAssessment } from './data.js';

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// `imageFiles` is an array of File objects. Safe to pass an empty array.
export async function getAIAssessment({ title, description }, imageFiles = []) {
  try {
    const images = await Promise.all(
      imageFiles.filter((f) => f instanceof File).map(fileToBase64)
    );

    const res = await fetch('/api/analyze-report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, description, images }),
    });

    if (!res.ok) throw new Error('AI service unavailable');
    const data = await res.json();
    if (data.error) throw new Error(data.error);

    return {
      category: data.category,
      severity: normalizeSeverity(data.severity),
      confidence: data.confidence,
      detectedLanguage: data.detectedLanguage,
      possibleDuplicate: data.possibleDuplicate,
      anomaly: data.anomaly,
      reasoning: data.reasoning,
      safetyTip: data.safetyTip,
      source: 'gemini',
    };
  } catch (err) {
    // No key configured, server not running, offline, or a Gemini error — degrade gracefully.
    return { ...simulateAssessment({ title, description }), source: 'simulated', fallbackReason: err.message };
  }
}
