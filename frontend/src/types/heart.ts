export type BinaryFlag = 0 | 1;
export type ChestPainType = 1 | 2 | 3 | 4;
export type RestEcgType = 0 | 1 | 2;
export type SlopeType = 1 | 2 | 3;
export type CaCount = 0 | 1 | 2 | 3;
export type ThalType = 3 | 6 | 7;

export interface HeartDiseasePayload {
  age: number;
  sex: BinaryFlag;
  cp: ChestPainType;
  trestbps: number;
  chol: number;
  fbs: BinaryFlag;
  restecg: RestEcgType;
  thalach: number;
  exang: BinaryFlag;
  oldpeak: number;
  slope: SlopeType;
  ca: CaCount;
  thal: ThalType;
}

export interface HeartDiseaseFormState {
  age: string;
  sex: string;
  cp: string;
  trestbps: string;
  chol: string;
  fbs: string;
  restecg: string;
  thalach: string;
  exang: string;
  oldpeak: string;
  slope: string;
  ca: string;
  thal: string;
}

export type RiskLevel = "low" | "moderate" | "high";

export interface PredictionResult {
  /** Xác suất mắc bệnh (0 - 100%) */
  probability: number;
  /** Nhãn phân loại nhị phân (0: Không có dấu hiệu, 1: Có nguy cơ) */
  prediction: 0 | 1;
  /** Mức độ nguy cơ được chuẩn hóa */
  riskLevel: RiskLevel;
  /** Nhãn tiếng Việt hiển thị */
  riskLabel: string;
  /** Diễn giải ngắn gọn mang tính tham khảo */
  summary: string;
  /** Dữ liệu gốc trả về từ FastAPI (nếu cần đối chiếu) */
  raw?: Record<string, unknown>;
}

export const DEFAULT_FORM_STATE: HeartDiseaseFormState = {
  age: "54",
  sex: "1",
  cp: "3",
  trestbps: "130",
  chol: "246",
  fbs: "0",
  restecg: "0",
  thalach: "150",
  exang: "0",
  oldpeak: "1.0",
  slope: "2",
  ca: "0",
  thal: "3",
};

export const EMPTY_FORM_STATE: HeartDiseaseFormState = {
  age: "",
  sex: "",
  cp: "",
  trestbps: "",
  chol: "",
  fbs: "",
  restecg: "",
  thalach: "",
  exang: "",
  oldpeak: "",
  slope: "",
  ca: "",
  thal: "",
};

export interface NumericRangeRule {
  min: number;
  max: number;
  step: string;
  unit: string;
  label: string;
}

export const NUMERIC_RULES: Record<
  "age" | "trestbps" | "chol" | "thalach" | "oldpeak",
  NumericRangeRule
> = {
  age: {
    min: 18,
    max: 110,
    step: "1",
    unit: "tuổi",
    label: "Tuổi",
  },
  trestbps: {
    min: 70,
    max: 240,
    step: "1",
    unit: "mmHg",
    label: "Huyết áp lúc nghỉ",
  },
  chol: {
    min: 100,
    max: 600,
    step: "1",
    unit: "mg/dL",
    label: "Cholesterol huyết thanh",
  },
  thalach: {
    min: 60,
    max: 230,
    step: "1",
    unit: "bpm",
    label: "Nhịp tim tối đa",
  },
  oldpeak: {
    min: 0,
    max: 7,
    step: "0.1",
    unit: "mm",
    label: "Độ chênh xuống ST (oldpeak)",
  },
};

export const SELECT_OPTIONS = {
  sex: [
    { value: "1", label: "Nam" },
    { value: "0", label: "Nữ" },
  ],
  cp: [
    { value: "1", label: "1 — Đau thắt ngực điển hình" },
    { value: "2", label: "2 — Đau thắt ngực không điển hình" },
    { value: "3", label: "3 — Đau ngực không do tim" },
    { value: "4", label: "4 — Không có triệu chứng" },
  ],
  fbs: [
    { value: "0", label: "Không (≤ 120 mg/dL)" },
    { value: "1", label: "Có (> 120 mg/dL)" },
  ],
  restecg: [
    { value: "0", label: "0 — Bình thường" },
    { value: "1", label: "1 — Bất thường sóng ST-T" },
    { value: "2", label: "2 — Dày thất trái (tiêu chuẩn Estes)" },
  ],
  exang: [
    { value: "0", label: "Không" },
    { value: "1", label: "Có đau thắt ngực khi gắng sức" },
  ],
  slope: [
    { value: "1", label: "1 — Dốc lên (Upsloping)" },
    { value: "2", label: "2 — Phẳng (Flat)" },
    { value: "3", label: "3 — Dốc xuống (Downsloping)" },
  ],
  ca: [
    { value: "0", label: "0 mạch máu" },
    { value: "1", label: "1 mạch máu" },
    { value: "2", label: "2 mạch máu" },
    { value: "3", label: "3 mạch máu" },
  ],
  thal: [
    { value: "3", label: "3 — Bình thường" },
    { value: "6", label: "6 — Khiếm khuyết cố định" },
    { value: "7", label: "7 — Khiếm khuyết có thể đảo ngược" },
  ],
} as const;
