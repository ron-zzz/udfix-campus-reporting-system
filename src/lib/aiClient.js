// Client for the real /api/analyze-report endpoint (server.js), which calls Google's
// Gemini API using the pattern from AnshiPandey/CivicAI. Falls back to the local
// simulateAssessment() mock whenever the API is unreachable or not configured, so the
// app still works out of the box without a Gemini API key.

import { simulateAssessment } from './mockData';

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// `imageFiles` is an array of File objects (see FileUploader). Safe to pass an empty array.
export async function getAIAssessment({ title, description, category, zone, floor, severity }, imageFiles = []) {
  try {
    const images = await Promise.all(
      imageFiles.filter((f) => f instanceof File).map(fileToBase64)
    );

    const res = await fetch('/api/analyze-report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, description, category, zone, floor, severity, images }),
    });

    if (!res.ok) throw new Error('AI service unavailable');
    const data = await res.json();
    if (data.error) throw new Error(data.error);

    return {
      category: data.category,
      department: data.department,
      severity: data.severity,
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
    return { ...simulateAssessment({ title, description, category, zone, floor, severity }), source: 'simulated', fallbackReason: err.message };
  }
}
