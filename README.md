---
title: Heart Disease Risk API
emoji: ❤️
colorFrom: red
colorTo: red
sdk: docker
app_port: 7860
pinned: false
---

# Heart-Disease-Detection

Heart Disease Risk Prediction API

FastAPI service for the trained heart-disease pipeline. It exposes interactive
OpenAPI documentation at `/docs`, a health probe at `/health`, and `POST /predict`.

## Run locally

```bash
python -m venv .venv
# Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 7860
```

Visit `http://localhost:7860/docs`. To restrict browser callers, set a comma-separated
allow-list before starting the server, for example:

```bash
ALLOWED_ORIGINS="https://your-frontend.example,https://another.example"
```

The default is `*` for initial testing. `PREDICTION_THRESHOLD` defaults to `0.5`.

## Test the API

```bash
curl -X POST http://localhost:7860/predict \
  -H "Content-Type: application/json" \
  -d '{"age":63,"sex":1,"cp":1,"trestbps":145,"chol":233,"fbs":1,"restecg":2,"thalach":150,"exang":0,"oldpeak":2.3,"slope":3,"ca":0,"thal":6}'
```

Example response:

```json
{"prediction": 0, "probability": 0.1234, "risk_level": "Low risk"}
```

The 13 required input columns are: `age`, `sex`, `cp`, `trestbps`, `chol`, `fbs`,
`restecg`, `thalach`, `exang`, `oldpeak`, `slope`, `ca`, and `thal`.

## Deploy to Hugging Face Spaces

1. Create a new Space and choose **Docker** as its SDK.
2. Upload/push `main.py`, `requirements.txt`, `Dockerfile`, `README.md`, and the model artifact.
   This repository's Dockerfile maps its supplied `heart_disease_production_pipeline.joblib`
   to `heart_disease_pipeline.joblib` inside the image.
3. Wait for the Space build to finish, then open `https://<user>-<space>.hf.space/docs`.
4. Call `https://<user>-<space>.hf.space/health` first, then invoke `/predict` from `/docs`
   or from your frontend.

> This API is a technical risk-estimation tool, not medical advice or a diagnostic device.
