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
  },
  trestbps: {
    min: 70,
    max: 240,
    step: "1",
    unit: "mmHg",
  },
  chol: {
    min: 100,
    max: 600,
    step: "1",
    unit: "mg/dL",
  },
  thalach: {
    min: 60,
    max: 230,
    step: "1",
    unit: "bpm",
  },
  oldpeak: {
    min: 0,
    max: 7,
    step: "0.1",
    unit: "mm",
  },
};

export const SELECT_OPTIONS = {
  sex: [
    { value: "1", label: { vi: "Nam", en: "Male" } },
    { value: "0", label: { vi: "Nữ", en: "Female" } },
  ],
  cp: [
    { value: "1", label: { vi: "1 — Đau thắt ngực điển hình", en: "1 — Typical angina" } },
    { value: "2", label: { vi: "2 — Đau thắt ngực không điển hình", en: "2 — Atypical angina" } },
    { value: "3", label: { vi: "3 — Đau ngực không do tim", en: "3 — Non-cardiac chest pain" } },
    { value: "4", label: { vi: "4 — Không có triệu chứng", en: "4 — Asymptomatic" } },
  ],
  fbs: [
    { value: "0", label: { vi: "Không (≤ 120 mg/dL)", en: "No (≤ 120 mg/dL)" } },
    { value: "1", label: { vi: "Có (> 120 mg/dL)", en: "Yes (> 120 mg/dL)" } },
  ],
  restecg: [
    { value: "0", label: { vi: "0 — Bình thường", en: "0 — Normal" } },
    { value: "1", label: { vi: "1 — Bất thường sóng ST-T", en: "1 — ST-T wave abnormality" } },
    { value: "2", label: { vi: "2 — Dày thất trái (tiêu chuẩn Estes)", en: "2 — Left ventricular hypertrophy (Estes criteria)" } },
  ],
  exang: [
    { value: "0", label: { vi: "Không", en: "No" } },
    { value: "1", label: { vi: "Có đau thắt ngực khi gắng sức", en: "Yes" } },
  ],
  slope: [
    { value: "1", label: { vi: "1 — Dốc lên (Upsloping)", en: "1 — Upsloping" } },
    { value: "2", label: { vi: "2 — Phẳng (Flat)", en: "2 — Flat" } },
    { value: "3", label: { vi: "3 — Dốc xuống (Downsloping)", en: "3 — Downsloping" } },
  ],
  ca: [
    { value: "0", label: { vi: "0 mạch máu", en: "0 vessels" } },
    { value: "1", label: { vi: "1 mạch máu", en: "1 vessel" } },
    { value: "2", label: { vi: "2 mạch máu", en: "2 vessels" } },
    { value: "3", label: { vi: "3 mạch máu", en: "3 vessels" } },
  ],
  thal: [
    { value: "3", label: { vi: "3 — Bình thường", en: "3 — Normal" } },
    { value: "6", label: { vi: "6 — Khiếm khuyết cố định", en: "6 — Fixed defect" } },
    { value: "7", label: { vi: "7 — Khiếm khuyết có thể đảo ngược", en: "7 — Reversible defect" } },
  ],
} as const;
