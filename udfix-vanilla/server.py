"""
UD-Fix AI Assessment API (Python / Flask)

This is a direct, line-for-line port of the original Node/Express server (server.js) to
Python. The AI assessment logic — the prompt sent to Gemini, the controlled vocabularies,
the JSON response schema, and the fallback behavior — is UNCHANGED. Only the language and
web framework changed, per request (frontend rewritten in plain HTML/CSS/JS; backend is
optional and, if used, in Python).

Run alongside the static front end (any static file server, e.g. `python -m http.server`
from the project root, or your favorite one), or put both behind the same reverse proxy.

Setup:
    pip install -r requirements.txt
    cp .env.example .env        # then add your GEMINI_API_KEY
    python server.py

The front end calls POST /api/analyze-report — see js/aiClient.js.
"""

import os
import re
import json

from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from dotenv import load_dotenv

load_dotenv()

# static_folder='.' + static_url_path='' lets this single Flask process also serve
# index.html, css/, and js/ directly — so `python server.py` alone runs the whole
# app (front end + AI API) on one port, like `npm run dev` would have.
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
app = Flask(__name__, static_folder=BASE_DIR, static_url_path="")
CORS(app)

PORT = int(os.environ.get("PORT", 3001))


@app.get("/")
def index():
    return send_from_directory(BASE_DIR, "index.html")

# Controlled vocabularies — identical to js/data.js (mockData.js in the original app).
CATEGORIES = [
    "Facility Damage",
    "Electrical Issue",
    "Plumbing Issue",
    "Sanitation Concern",
    "Classroom Equipment",
    "IT Equipment",
    "Internet or Network",
    "Air Conditioning or Ventilation",
    "Safety Concern",
    "Accessibility Concern",
    "Other",
]

DEPARTMENTS = [
    "Physical Plant Office",
    "Campus Maintenance",
    "Plumbing Department",
    "Electrical Department",
    "Sanitation Services",
    "IT Services",
    "Safety & Security",
]

SEVERITIES = ["Minor", "Moderate", "Major", "Critical"]

DATA_URL_RE = re.compile(r"^data:([^;]+);base64,(.*)$", re.DOTALL)


@app.post("/api/analyze-report")
def analyze_report():
    body = request.get_json(silent=True) or {}
    title = body.get("title")
    description = body.get("description")
    images = body.get("images") or []

    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        return jsonify({
            "error": (
                "GEMINI_API_KEY is not configured on the server. Add it to a .env file "
                "(see .env.example). Falling back to the built-in simulated assessment."
            )
        }), 500

    try:
        from google import genai
        from google.genai import types

        client = genai.Client(api_key=api_key)

        image_parts = []
        for base64_str in images:
            mime_type = "image/jpeg"
            data = base64_str
            if isinstance(base64_str, str):
                match = DATA_URL_RE.match(base64_str)
                if match:
                    mime_type, data = match.group(1), match.group(2)
            image_parts.append(types.Part.from_bytes(data=data, mime_type=mime_type))

        text_prompt = f"""You are the AI triage assistant for UD-Fix, a campus facility-concern reporting system.

Report Title: {title or 'No title provided'}
Report Description: {description or 'No description provided'}

Analyze the text and any attached photos of the reported facility issue. Classify it using ONLY the following controlled vocabularies:

Category — choose exactly one of: {', '.join(CATEGORIES)}.
Department — choose exactly one of: {', '.join(DEPARTMENTS)}.
Severity — choose exactly one of: {', '.join(SEVERITIES)} (Minor = cosmetic/no risk, Moderate = inconvenience, Major = disruptive or a moderate safety risk, Critical = immediate safety hazard).

Also determine:
- A confidence score (0-100) for your classification.
- The most likely language of the description: "en" (English), "fil" (Filipino/Tagalog), or "ceb" (Cebuano).
- Whether this looks like it could be a duplicate of another already-known facility issue (true/false), based only on how generic/common the described issue is.
- Whether this report shows anomalous patterns worth flagging for priority human review — e.g. an urgent safety hazard, inconsistent text/image, or a likely fake/prank report (true/false).
- A short one-to-two sentence plain-language reasoning for your classification.
- One short, practical safety tip for students near this issue while it's unresolved."""

        parts = image_parts + [types.Part.from_text(text=text_prompt)]

        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=types.Content(parts=parts),
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema={
                    "type": "OBJECT",
                    "properties": {
                        "category": {"type": "STRING", "description": f"One of: {', '.join(CATEGORIES)}"},
                        "department": {"type": "STRING", "description": f"One of: {', '.join(DEPARTMENTS)}"},
                        "severity": {"type": "STRING", "description": f"One of: {', '.join(SEVERITIES)}"},
                        "confidence": {"type": "INTEGER", "description": "Confidence percentage, 0-100."},
                        "detectedLanguage": {"type": "STRING", "description": "One of: en, fil, ceb."},
                        "possibleDuplicate": {"type": "BOOLEAN"},
                        "anomaly": {"type": "BOOLEAN"},
                        "reasoning": {"type": "STRING"},
                        "safetyTip": {"type": "STRING"},
                    },
                    "required": [
                        "category", "department", "severity", "confidence",
                        "detectedLanguage", "possibleDuplicate", "anomaly",
                        "reasoning", "safetyTip",
                    ],
                },
            ),
        )

        result_text = response.text or "{}"
        analysis = json.loads(result_text)

        # Guard against the model drifting outside our controlled vocabularies.
        if analysis.get("category") not in CATEGORIES:
            analysis["category"] = "Other"
        if analysis.get("department") not in DEPARTMENTS:
            analysis["department"] = "Campus Maintenance"
        if analysis.get("severity") not in SEVERITIES:
            analysis["severity"] = "Minor"

        analysis["source"] = "gemini"
        return jsonify(analysis)

    except Exception as error:  # noqa: BLE001 — mirrors the original's broad catch
        app.logger.exception("Error analyzing report with Gemini")
        return jsonify({"error": str(error) or "Failed to analyze the report using AI."}), 500


@app.get("/api/health")
def health():
    return jsonify({"ok": True, "geminiConfigured": bool(os.environ.get("GEMINI_API_KEY"))})


if __name__ == "__main__":
    if not os.environ.get("GEMINI_API_KEY"):
        print("\u26a0\ufe0f  GEMINI_API_KEY is not set — /api/analyze-report will return an "
              "error and the frontend will fall back to the simulated assessment.")
    print(f"UD-Fix AI Assessment API running at http://localhost:{PORT}")
    app.run(port=PORT, debug=True)
