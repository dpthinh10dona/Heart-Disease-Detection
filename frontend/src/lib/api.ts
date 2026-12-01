import {
  HeartDiseasePayload,
  PredictionResult,
  RiskLevel,
} from "@/types/heart";

const DEFAULT_LOCAL_API_URL = "http://127.0.0.1:7860";

export function getApiBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL?.trim();
  const base = configured && configured.length > 0 ? configured : DEFAULT_LOCAL_API_URL;
  return base.replace(/\/+$/, "");
}

export class ApiClientError extends Error {
  status?: number;
  isTimeout?: boolean;
  isNetworkError?: boolean;

  constructor(
    message: string,
    options?: { status?: number; isTimeout?: boolean; isNetworkError?: boolean }
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = options?.status;
    this.isTimeout = options?.isTimeout;
    this.isNetworkError = options?.isNetworkError;
  }
}

function classifyRisk(probabilityPercent: number, prediction: 0 | 1): {
  riskLevel: RiskLevel;
  riskLabel: string;
  summary: string;
} {
  if (probabilityPercent >= 65 || (prediction === 1 && probabilityPercent >= 50)) {
    return {
      riskLevel: "high",
      riskLabel: "Nguy cơ cao",
      summary:
        "Các chỉ số lâm sàng cho thấy xác suất bất thường tim mạch ở mức cao. Khuyến nghị trao đổi trực tiếp với bác sĩ chuyên khoa tim mạch để được thăm khám chuyên sâu.",
    };
  }

  if (probabilityPercent >= 35) {
    return {
      riskLevel: "moderate",
      riskLabel: "Nguy cơ trung bình",
      summary:
        "Một số chỉ số nằm ở ngưỡng cần theo dõi. Nên kiểm tra lại huyết áp, mỡ máu định kỳ và tham vấn bác sĩ nếu xuất hiện triệu chứng đau ngực hoặc khó thở.",
    };
  }

  return {
    riskLevel: "low",
    riskLabel: "Nguy cơ thấp",
    summary:
      "Tổ hợp chỉ số hiện tại tương đồng với nhóm ít có dấu hiệu bệnh mạch vành trong dữ liệu huấn luyện. Vẫn nên duy trì khám sức khỏe định kỳ.",
  };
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
    throw new ApiClientError("Phản hồi dự đoán từ Backend không đúng định dạng.");
  }

  const probabilityPercent = Number((probability * 100).toFixed(1));

  const classified = classifyRisk(probabilityPercent, prediction);

  return {
    probability: probabilityPercent,
    prediction,
    riskLevel: classified.riskLevel,
    riskLabel: classified.riskLabel,
    summary: classified.summary,
    raw: data,
  };
}

export interface PredictOptions {
  /** Thời gian chờ tối đa (ms), mặc định 45s để xử lý cold start trên Hugging Face Spaces */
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
    timeoutMs = 45000,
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
      let detailMessage = `Máy chủ trả về mã lỗi ${response.status}.`;
      try {
        const errorBody = (await response.json()) as Record<string, unknown>;
        if (typeof errorBody.detail === "string") {
          detailMessage = errorBody.detail;
        } else if (Array.isArray(errorBody.detail) && errorBody.detail.length > 0) {
          detailMessage = "Dữ liệu gửi lên chưa đúng định dạng yêu cầu của Backend.";
        } else if (typeof errorBody.message === "string") {
          detailMessage = errorBody.message;
        }
      } catch {
        // Ignore JSON parse failure on non-JSON error responses
      }
      throw new ApiClientError(detailMessage, { status: response.status });
    }

    const data = (await response.json()) as Record<string, unknown>;
    return normalizePredictionResponse(data);
  } catch (error) {
    if (error instanceof ApiClientError) {
      throw error;
    }

    if (error instanceof DOMException && error.name === "AbortError") {
      if (timedOut) {
        throw new ApiClientError(
          "Quá thời gian chờ phản hồi từ máy chủ (45 giây). Nếu Backend trên Hugging Face Spaces vừa khởi động lại, vui lòng thử bấm Dự đoán thêm một lần nữa.",
          { isTimeout: true }
        );
      }
      throw new ApiClientError("Yêu cầu dự đoán đã bị hủy.");
    }

    throw new ApiClientError(
      `Không thể kết nối tới Backend (${apiBaseUrl}). Vui lòng kiểm tra biến môi trường NEXT_PUBLIC_API_URL, cấu hình CORS trên FastAPI hoặc trạng thái hoạt động của Space.`,
      { isNetworkError: true }
    );
  } finally {
    clearTimeout(coldStartTimer);
    clearTimeout(timeoutTimer);
    signal?.removeEventListener("abort", onAbortFromCaller);
  }
}
