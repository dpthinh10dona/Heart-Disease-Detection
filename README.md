# Heart-Disease-Detection

Heart Disease Risk Prediction API (Render backend + Vercel frontend)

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

## Deploy backend to Render (Free)

1. Push this repository, including `heart_disease_production_pipeline.joblib`, to GitHub.
2. In Render, choose **New → Web Service**, connect the repository, and select the **Free** plan.
3. Use the repository root as Root Directory and choose **Python 3** (not Docker).
   Render can read `render.yaml`, or enter these settings manually:
   Build Command: `pip install -r requirements.txt`;
   Start Command: `uvicorn main:app --host 0.0.0.0 --port $PORT`;
   Health Check Path: `/health`. `.python-version` pins Python 3.11.
4. After deployment, verify `https://<your-service>.onrender.com/health`, then
   open `/docs` on the same domain and test `POST /predict`.
5. In the Vercel frontend project, set `NEXT_PUBLIC_API_URL` to
   `https://<your-service>.onrender.com` (without `/predict`) and redeploy.
   Once you know the frontend domain, set `ALLOWED_ORIGINS` on Render to
   `https://<your-project>.vercel.app` and redeploy the backend.

Render Free services can sleep after 15 minutes of inactivity; the first request
afterwards may take about a minute. The model file is committed with the code and
does not need persistent storage. `Dockerfile` remains available for local Docker use.

> This API is a technical risk-estimation tool, not medical advice or a diagnostic device.
