import hmac
import logging
import math
import os
from pathlib import Path

import joblib
import numpy as np
import sklearn
from flask import Flask, jsonify, request
from scipy.special import softmax

app = Flask(__name__)
logging.basicConfig(level=logging.INFO)

MODEL_PATH = Path(os.environ.get(
    "NLP_MODEL_PATH",
    Path(__file__).parent / "models" / "sumbong_nlp_model.joblib",
))
PORT = int(os.environ.get("NLP_PORT", "8000"))
# When hosted publicly (Render), set the same NLP_API_KEY here and on the API server so
# only the API can call /predict. Unset for local development: no check.
API_KEY = os.environ.get("NLP_API_KEY", "")
# Render sets RENDER=true. Public deployment without a key would leave /predict open.
if os.environ.get("RENDER") and not API_KEY:
    raise RuntimeError("NLP_API_KEY must be set when running on Render.")
app.config["MAX_CONTENT_LENGTH"] = 64 * 1024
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
TARGETS = {"category": CATEGORIES, "severity": SEVERITIES}

# Matches INPUT_TEMPLATE in mock_model_calibrated.ipynb. Artifacts exported by that
# notebook carry their own copy in metadata["input_template"], which takes priority.
DEFAULT_INPUT_TEMPLATE = "Title: {title} Description: {description} Zone: {zone}"
# Only used for artifacts saved before calibration was added to training.
DEFAULT_TEMPERATURE = 1.0
DEFAULT_THRESHOLD = 0.70
# The notebook saves 1.01 ("NO_AUTO") when no threshold passed validation:
# every prediction is then sent to staff review.
MAX_THRESHOLD = 1.01


def read_calibration_value(artifact, key, default, is_valid, description):
    if key not in artifact:
        app.logger.warning(
            "Model artifact has no %s; using %s. Scores are not calibrated.", key, default,
        )
        return default, False
    value = float(artifact[key])
    if not math.isfinite(value) or not is_valid(value):
        raise ValueError(f"{key} must be {description}, got {value!r}.")
    return value, True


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

    metadata = artifact.get("metadata")
    if not isinstance(metadata, dict):
        metadata = {}

    trained_with = metadata.get("sklearn_version")
    if trained_with and trained_with != sklearn.__version__:
        app.logger.warning(
            "The model was trained with scikit-learn %s but %s is installed. "
            "Predictions may differ; install the same version used for training.",
            trained_with, sklearn.__version__,
        )

    input_template = metadata.get("input_template") or DEFAULT_INPUT_TEMPLATE
    try:
        input_template.format(title="", description="", zone="")
    except (KeyError, IndexError, ValueError) as error:
        raise ValueError(f"The artifact's input_template is invalid: {error}") from error

    classifiers = {}
    calibrated = True
    for target, labels in TARGETS.items():
        model = artifact.get(f"{target}_model")
        if model is None or not hasattr(model, "predict_proba"):
            raise ValueError(
                f"The model artifact must contain a {target}_model with predict_proba()."
            )
        if len(model.classes_) < 2:
            raise ValueError(f"The {target}_model must have at least two classes.")

        temperature, has_temperature = read_calibration_value(
            artifact, f"{target}_temperature", DEFAULT_TEMPERATURE,
            lambda value: value > 0, "a positive number",
        )
        threshold, has_threshold = read_calibration_value(
            artifact, f"{target}_threshold", DEFAULT_THRESHOLD,
            lambda value: 0 < value <= MAX_THRESHOLD, f"between 0 and {MAX_THRESHOLD}",
        )
        calibrated = calibrated and has_temperature and has_threshold
        classifiers[target] = {
            "model": model,
            "labels": labels,
            "temperature": temperature,
            "threshold": threshold,
        }
        app.logger.info(
            "Loaded %s model: temperature %.3f, review threshold %.2f.",
            target, temperature, threshold,
        )

    return {
        "classifiers": classifiers,
        "input_template": input_template,
        "calibrated": calibrated,
    }


model_bundle = load_model()


def make_model_input(title, description, zone):
    return model_bundle["input_template"].format(
        title=title,
        description=description,
        zone=zone or "Unknown",
    )


# Same as apply_temperature() in mock_model_calibrated.ipynb: rescale the model's
# probabilities by the temperature fitted on the calibration split.
def apply_temperature(probs, temperature):
    return softmax(np.log(np.clip(probs, 1e-12, 1.0)) / temperature, axis=1)


# Mirrors one target of analyze() in mock_model_calibrated.ipynb.
def calibrated_prediction(classifier, text, field):
    model = classifier["model"]
    probs = apply_temperature(model.predict_proba([text]), classifier["temperature"])[0]
    order = np.argsort(probs)[::-1]

    label = str(model.classes_[order[0]])
    if label not in classifier["labels"]:
        raise ValueError(f"The model returned an unsupported {field}: {label!r}.")

    confidence = float(probs[order[0]])
    threshold = classifier["threshold"]
    return {
        "label": label,
        "confidence": confidence,
        "threshold": threshold,
        "belowThreshold": confidence < threshold,
        "runnerUp": {
            "label": str(model.classes_[order[1]]),
            "confidence": float(probs[order[1]]),
        },
    }


@app.get("/health")
def health():
    return jsonify({
        "ok": True,
        "modelLoaded": model_bundle is not None,
        "calibrated": bool(model_bundle and model_bundle["calibrated"]),
    })


@app.post("/predict")
def predict():
    if API_KEY and not hmac.compare_digest(
        request.headers.get("X-NLP-Key", "").encode(), API_KEY.encode()
    ):
        return jsonify({"error": "Missing or invalid X-NLP-Key header."}), 401

    if model_bundle is None:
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
        text = make_model_input(fields["title"], fields["description"], fields["zone"])
        result = {
            target: calibrated_prediction(classifier, text, target)
            for target, classifier in model_bundle["classifiers"].items()
        }
    except (ValueError, KeyError) as error:
        app.logger.exception("NLP model prediction failed.")
        return jsonify({"error": "The NLP model could not process this report."}), 500

    # Confidences and thresholds are unrounded probabilities (0-1). server.js decides
    # whether the report needs staff review, after adding the optional photo check.
    result["calibrated"] = model_bundle["calibrated"]
    return jsonify(result)


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=PORT)
