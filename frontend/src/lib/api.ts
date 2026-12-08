import {
  HeartDiseasePayload,
  PredictionResult,
  RiskLevel,
} from "@/types/heart";

const DEFAULT_LOCAL_API_URL = "http://127.0.0.1:7860";

function getApiBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL?.trim();
  const base = configured && configured.length > 0 ? configured : DEFAULT_LOCAL_API_URL;
  return base.replace(/\/+$/, "");
}

export type PredictionError = "invalidResponse" | "unavailable" | "timeout" | "cancelled";

export class ApiClientError extends Error {
  constructor(public readonly code: PredictionError) {
    super(code);
    this.name = "ApiClientError";
  }
}

function classifyRisk(probabilityPercent: number, prediction: 0 | 1): RiskLevel {
  if (probabilityPercent >= 65 || (prediction === 1 && probabilityPercent >= 50)) {
    return "high";
  }
  return probabilityPercent >= 35 ? "moderate" : "low";
}

function normalizePredictionResponse(data: Record<string, unknown>): PredictionResult {
  const { probability, prediction } = data;
  if (
    typeof probability !== "number" ||
    !Number.isFinite(probability) ||
    probability < 0 ||
    probability > 1 ||
    (prediction !== 0 && prediction !== 1)
  ) {
    throw new ApiClientError("invalidResponse");
  }

  const probabilityPercent = Number((probability * 100).toFixed(1));

  return {
    probability: probabilityPercent,
    prediction,
    riskLevel: classifyRisk(probabilityPercent, prediction),
    raw: data,
  };
}

export interface PredictOptions {
  /** Thời gian chờ tối đa (ms), mặc định 120s để xử lý cold start trên Render Free */
  timeoutMs?: number;
  /** Ngưỡng (ms) để kích hoạt thông báo cold start, mặc định 3.8s */
  coldStartThresholdMs?: number;
  onColdStartNotice?: () => void;
  signal?: AbortSignal;
}

export async function predictHeartDisease(
  payload: HeartDiseasePayload,
  options: PredictOptions = {}
): Promise<PredictionResult> {
  const {
    timeoutMs = 120000,
    coldStartThresholdMs = 3800,
    onColdStartNotice,
    signal,
  } = options;

  const apiBaseUrl = getApiBaseUrl();
  const endpoint = `${apiBaseUrl}/predict`;

  const controller = new AbortController();
  let timedOut = false;

  const onAbortFromCaller = () => controller.abort();
  if (signal) {
    if (signal.aborted) {
      controller.abort();
    } else {
      signal.addEventListener("abort", onAbortFromCaller, { once: true });
    }
  }

  const coldStartTimer = setTimeout(() => {
    onColdStartNotice?.();
  }, coldStartThresholdMs);

  const timeoutTimer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new ApiClientError("unavailable");
    }

    const data = (await response.json()) as Record<string, unknown>;
    return normalizePredictionResponse(data);
  } catch (error) {
    if (error instanceof ApiClientError) {
      throw error;
    }

    if (controller.signal.aborted) {
      throw new ApiClientError(timedOut ? "timeout" : "cancelled");
    }

    throw new ApiClientError("unavailable");
  } finally {
    clearTimeout(coldStartTimer);
    clearTimeout(timeoutTimer);
    signal?.removeEventListener("abort", onAbortFromCaller);
  }
}
