import logging
import os
from pathlib import Path

import joblib
from flask import Flask, jsonify, request

app = Flask(__name__)
logging.basicConfig(level=logging.INFO)

MODEL_PATH = Path(os.environ.get(
    "NLP_MODEL_PATH",
    Path(__file__).parent / "models" / "sumbong_nlp_model.joblib",
))
PORT = int(os.environ.get("NLP_PORT", "8000"))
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
SEVERITIES = ["Mild", "Concerning", "Severe"]


def load_model():
    if not MODEL_PATH.is_file():
        app.logger.warning(
            "NLP model file not found at %s; predictions are unavailable.",
            MODEL_PATH,
        )
        return None

    artifact = joblib.load(MODEL_PATH)
    if not isinstance(artifact, dict):
        raise ValueError("The model artifact must be a dictionary.")

    for key in ("category_model", "severity_model"):
        if key not in artifact or not hasattr(artifact[key], "predict_proba"):
            raise ValueError(
                f"The model artifact must contain a {key} with predict_proba()."
            )

    return artifact


model_artifact = load_model()


def make_model_input(title, description, zone):
    return (
        f"Title: {title} "
        f"Description: {description} "
        f"Zone: {zone or 'Unknown'}"
    )


def prediction_and_confidence(model, text, allowed_labels, field):
    prediction = model.predict([text])[0]
    if prediction not in allowed_labels:
        raise ValueError(f"The model returned an unsupported {field}: {prediction!r}.")

    probabilities = model.predict_proba([text])[0]
    class_probabilities = dict(zip(model.classes_, probabilities))
    if prediction not in class_probabilities:
        raise ValueError(f"The model did not provide a score for its {field} prediction.")
    confidence = float(class_probabilities[prediction])
    return prediction, round(confidence * 100)


@app.get("/health")
def health():
    return jsonify({
        "ok": True,
        "modelLoaded": model_artifact is not None,
    })


@app.post("/predict")
def predict():
    if model_artifact is None:
        return jsonify({"error": "The NLP model artifact is not installed."}), 503

    body = request.get_json(silent=True)
    if not isinstance(body, dict):
        return jsonify({"error": "Expected a JSON object."}), 400

    fields = {}
    for name in ("title", "description", "zone"):
        value = body.get(name, "")
        if not isinstance(value, str):
            return jsonify({"error": f"{name} must be a string."}), 400
        fields[name] = value.strip()

    if not fields["title"] and not fields["description"]:
        return jsonify({"error": "Provide a title or description."}), 400
    if len(fields["title"]) > 200 or len(fields["description"]) > 10000:
        return jsonify({"error": "The title or description exceeds the allowed length."}), 400
    if len(fields["zone"]) > 200:
        return jsonify({"error": "The zone exceeds the allowed length."}), 400

    try:
        text = make_model_input(
            fields["title"],
            fields["description"],
            fields["zone"],
        )
        category, category_confidence = prediction_and_confidence(
            model_artifact["category_model"],
            text,
            CATEGORIES,
            "category",
        )
        severity, severity_confidence = prediction_and_confidence(
            model_artifact["severity_model"],
            text,
            SEVERITIES,
            "severity",
        )
    except (ValueError, KeyError) as error:
        app.logger.exception("NLP model prediction failed.")
        return jsonify({"error": str(error)}), 500

    confidence = min(category_confidence, severity_confidence)
    return jsonify({
        "category": category,
        "severity": severity,
        "categoryConfidence": category_confidence,
        "severityConfidence": severity_confidence,
        "confidence": confidence,
        "needsReview": confidence < 70,
    })


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=PORT)
