FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY main.py .
# The supplied artifact is normalized to the deploy-time name expected by the API.
COPY heart_disease_production_pipeline.joblib ./heart_disease_pipeline.joblib

EXPOSE 7860

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "7860"]
