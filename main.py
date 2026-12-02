"""FastAPI service for the trained heart-disease risk pipeline."""

from __future__ import annotations

import os
import logging
import sys
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any, Literal

import joblib
import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, Field
from sklearn.base import BaseEstimator, TransformerMixin
from sklearn.feature_selection import mutual_info_classif


RAW_FEATURES = [
    "age", "sex", "cp", "trestbps", "chol", "fbs", "restecg", "thalach",
    "exang", "oldpeak", "slope", "ca", "thal",
]
DEFAULT_THRESHOLD = float(os.getenv("PREDICTION_THRESHOLD", "0.5"))
logger = logging.getLogger("uvicorn.error")
APP_DIR = Path(__file__).resolve().parent


class ClinicalHeartFeatureEngineer(BaseEstimator, TransformerMixin):
    """Feature transformer retained so the serialized production pipeline loads.

    The trained pipeline references this class as ``__main__.ClinicalHeartFeatureEngineer``.
    Its fitted caps are stored inside the joblib artifact; this implementation recreates
    the transformations used to produce the 17 columns expected by the next pipeline step.
    """

    def fit(self, X: pd.DataFrame, y: Any = None) -> "ClinicalHeartFeatureEngineer":
        return self

    def transform(self, X: pd.DataFrame) -> pd.DataFrame:
        frame = X.copy()
        frame["chol"] = frame["chol"].clip(upper=float(self.chol_cap_))
        frame["trestbps"] = frame["trestbps"].clip(upper=float(self.bps_cap_))

        age = frame["age"].replace(0, np.nan)
        thalach = frame["thalach"].replace(0, np.nan)
        frame["bps_per_age"] = frame["trestbps"] / age
        frame["chol_per_age"] = frame["chol"] / age
        frame["heart_rate_ratio"] = frame["thalach"] / age
        frame["oldpeak_thalach_ratio"] = frame["oldpeak"] / thalach
        return frame


# The fitted SelectKBest stores this training-time callable by reference. Its
# transform step uses the saved feature mask, so inference does not call it.
def mi_score_func(X: Any, y: Any) -> np.ndarray:
    return mutual_info_classif(X, y, random_state=42)


# The artifact was saved from a training script, where these names belonged to
# __main__. Register both before joblib unpickles the pipeline.
setattr(sys.modules["__main__"], "ClinicalHeartFeatureEngineer", ClinicalHeartFeatureEngineer)
setattr(sys.modules["__main__"], "mi_score_func", mi_score_func)


class HeartDiseaseInput(BaseModel):
    """The 13 Cleveland-dataset measurements consumed by the trained pipeline."""

    model_config = ConfigDict(extra="forbid")

    age: int = Field(..., ge=1, le=120, examples=[63])
    sex: Literal[0, 1] = Field(..., examples=[1])
    cp: int = Field(..., ge=1, le=4, examples=[1])
    trestbps: float = Field(..., gt=0, le=300, examples=[145])
    chol: float = Field(..., gt=0, le=700, examples=[233])
    fbs: Literal[0, 1] = Field(..., examples=[1])
    restecg: int = Field(..., ge=0, le=2, examples=[2])
    thalach: float = Field(..., gt=0, le=250, examples=[150])
    exang: Literal[0, 1] = Field(..., examples=[0])
    oldpeak: float = Field(..., ge=0, le=10, examples=[2.3])
    slope: int = Field(..., ge=1, le=3, examples=[3])
    ca: int = Field(..., ge=0, le=4, examples=[0])
    thal: int = Field(..., ge=3, le=7, examples=[6])


def configured_origins() -> list[str]:
    value = os.getenv("ALLOWED_ORIGINS", "*").strip()
    return [origin.strip() for origin in value.split(",") if origin.strip()] or ["*"]


def model_path() -> Path:
    """Prefer the deploy name; retain local compatibility with the supplied artifact."""
    configured = os.getenv("MODEL_PATH")
    candidates = [Path(configured)] if configured else [
        APP_DIR / "heart_disease_pipeline.joblib",
        APP_DIR / "heart_disease_production_pipeline.joblib",
    ]
    for candidate in candidates:
        if candidate.is_file():
            return candidate
    raise FileNotFoundError(f"No model file found at: {', '.join(map(str, candidates))}")


def load_model() -> Any:
    return joblib.load(model_path())


@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        app.state.model = load_model()
        app.state.model_error = None
    except Exception as exc:  # Keep /health available for deployment diagnostics.
        app.state.model = None
        app.state.model_error = str(exc)
        logger.exception("Failed to load heart disease model")
    yield


app = FastAPI(
    title="Heart Disease Risk Prediction API",
    version="1.0.0",
    description="REST API serving the trained heart-disease prediction pipeline.",
    lifespan=lifespan,
)
origins = configured_origins()
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=origins != ["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health(request: Request) -> dict[str, str]:
    if request.app.state.model is None:
        raise HTTPException(status_code=503, detail="Model is unavailable. Check server logs and MODEL_PATH.")
    return {"status": "ok", "model": "loaded"}


@app.post("/predict")
def predict(payload: HeartDiseaseInput, request: Request) -> dict[str, Any]:
    model = request.app.state.model
    if model is None:
        raise HTTPException(status_code=503, detail="Model is unavailable. Try again later.")

    try:
        values = payload.model_dump()
        frame = pd.DataFrame([values], columns=RAW_FEATURES).astype({
            "age": "int64", "sex": "int64", "cp": "int64", "trestbps": "float64",
            "chol": "float64", "fbs": "int64", "restecg": "int64", "thalach": "float64",
            "exang": "int64", "oldpeak": "float64", "slope": "int64", "ca": "int64", "thal": "int64",
        })
        if not hasattr(model, "predict_proba"):
            raise RuntimeError("Loaded model does not support probability predictions.")
        probability = float(model.predict_proba(frame)[0][1])
        prediction = int(probability >= DEFAULT_THRESHOLD)
    except (ValueError, TypeError, KeyError) as exc:
        raise HTTPException(status_code=422, detail=f"Invalid prediction data: {exc}") from exc
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail="Prediction failed. Check server logs.") from exc

    risk_level = "High risk" if prediction else "Low risk"
    return {"prediction": prediction, "probability": round(probability, 4), "risk_level": risk_level}
