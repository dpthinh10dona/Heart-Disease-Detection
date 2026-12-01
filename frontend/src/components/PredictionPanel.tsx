"use client";

import { PredictionResult, RiskLevel } from "@/types/heart";

interface PredictionPanelProps {
  result: PredictionResult | null;
  isLoading: boolean;
  isColdStart: boolean;
  error: string | null;
  apiBaseUrl: string;
  onRetry?: () => void;
}

const RISK_STYLES: Record<
  RiskLevel,
  {
    badgeBg: string;
    badgeText: string;
    badgeBorder: string;
    dotColor: string;
    accentColor: string;
  }
> = {
  low: {
    badgeBg: "bg-[#ECFDF5]",
    badgeText: "text-[#166534]",
    badgeBorder: "border-[#166534]/20",
    dotColor: "bg-[#15803D]",
    accentColor: "#15803D",
  },
  moderate: {
    badgeBg: "bg-[#FFFBEB]",
    badgeText: "text-[#92400E]",
    badgeBorder: "border-[#92400E]/20",
    dotColor: "bg-[#B45309]",
    accentColor: "#B45309",
  },
  high: {
    badgeBg: "bg-[#FFF1F2]",
    badgeText: "text-[#9F1239]",
    badgeBorder: "border-[#9F1239]/25",
    dotColor: "bg-[#9F1239]",
    accentColor: "#9F1239",
  },
};

export function PredictionPanel({
  result,
  isLoading,
  isColdStart,
  error,
  apiBaseUrl,
  onRetry,
}: PredictionPanelProps) {
  return (
    <aside
      aria-label="Kết quả phân tích nguy cơ"
      className="bg-white border border-black/10 rounded-lg p-6 sm:p-8 lg:sticky lg:top-8"
    >
      <div className="flex items-center justify-between gap-4 pb-4 border-b border-black/10">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#71717A]">
            Báo cáo phân tích
          </p>
          <h2 className="mt-1 text-lg font-semibold tracking-[-0.01em] text-[#18181B]">
            Đánh giá xác suất
          </h2>
        </div>
        <span className="font-mono text-[11px] px-2.5 py-1 rounded border border-black/10 bg-[#F9F8F6] text-[#52525B]">
          POST /predict
        </span>
      </div>

      {/* LOADING STATE */}
      {isLoading && (
        <div className="py-8 space-y-6" role="status" aria-live="polite">
          <div className="space-y-3">
            <div className="skeleton-line h-3 w-28 rounded" />
            <div className="skeleton-line h-12 w-36 rounded" />
          </div>

          <div className="space-y-2.5">
            <div className="skeleton-line h-2 w-full rounded-full" />
            <div className="flex justify-between">
              <div className="skeleton-line h-2.5 w-10 rounded" />
              <div className="skeleton-line h-2.5 w-10 rounded" />
              <div className="skeleton-line h-2.5 w-10 rounded" />
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <div className="skeleton-line h-3.5 w-full rounded" />
            <div className="skeleton-line h-3.5 w-5/6 rounded" />
            <div className="skeleton-line h-3.5 w-2/3 rounded" />
          </div>

          {isColdStart ? (
            <div className="mt-4 rounded-md border border-[#B45309]/25 bg-[#FFFBEB] p-4 text-xs leading-relaxed text-[#78350F]">
              <p className="font-semibold text-[#92400E]">
                Máy chủ đang khởi động lại (Cold Start)
              </p>
              <p className="mt-1">
                Backend trên Hugging Face Spaces có thể đang thức giấc từ trạng thái ngủ.
                Vui lòng giữ nguyên trang trong khoảng 15–30 giây để hệ thống nạp mô hình.
              </p>
            </div>
          ) : (
            <p className="text-xs text-[#71717A]">
              Đang gửi 13 chỉ số lâm sàng tới mô hình để tính toán xác suất...
            </p>
          )}
        </div>
      )}

      {/* ERROR STATE */}
      {!isLoading && error && (
        <div
          className="my-6 rounded-md border border-[#9F1239]/25 bg-[#FFF1F2]/70 p-5 space-y-3 animate-panel-reveal"
          role="alert"
        >
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#9F1239]">
            Lỗi kết nối API
          </p>
          <p className="text-sm leading-relaxed text-[#18181B]">{error}</p>
          <div className="pt-1 flex flex-wrap items-center gap-3">
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="px-3.5 py-2 text-xs font-medium rounded border border-[#9F1239]/30 bg-white text-[#9F1239] hover:bg-[#9F1239] hover:text-white transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239] cursor-pointer"
              >
                Thử gửi lại
              </button>
            )}
            <span className="font-mono text-[11px] text-[#71717A] break-all">
              Endpoint: {apiBaseUrl}/predict
            </span>
          </div>
        </div>
      )}

      {/* RESULT STATE */}
      {!isLoading && !error && result && (
        <div className="py-6 space-y-6 animate-panel-reveal">
          {/* Primary Metric + Risk Badge */}
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-medium text-[#52525B]">
                Xác suất ước tính mắc bệnh tim
              </span>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="font-serif text-5xl sm:text-6xl font-medium tracking-[-0.03em] tabular-nums text-[#18181B]">
                  {result.probability.toFixed(1)}
                </span>
                <span className="font-mono text-lg text-[#52525B]">%</span>
              </div>
            </div>

            <span
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-semibold ${
                RISK_STYLES[result.riskLevel].badgeBg
              } ${RISK_STYLES[result.riskLevel].badgeText} ${
                RISK_STYLES[result.riskLevel].badgeBorder
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${RISK_STYLES[result.riskLevel].dotColor}`}
                aria-hidden="true"
              />
              {result.riskLabel}
            </span>
          </div>

          {/* Probability Spectrum Bar */}
          <div className="space-y-2">
            <div className="relative h-2.5 w-full rounded-full bg-[#F2EFE9] overflow-visible border border-black/5">
              <div
                className="h-full rounded-full transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                style={{
                  width: `${Math.max(4, Math.min(100, result.probability))}%`,
                  backgroundColor: RISK_STYLES[result.riskLevel].accentColor,
                }}
              />
              <div
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-4 w-4 rounded-full bg-white border-2 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                style={{
                  left: `${Math.max(2, Math.min(98, result.probability))}%`,
                  borderColor: RISK_STYLES[result.riskLevel].accentColor,
                }}
                aria-hidden="true"
              />
            </div>
            <div className="flex justify-between font-mono text-[11px] text-[#71717A] tabular-nums">
              <span>0% (Thấp)</span>
              <span>35%</span>
              <span>65%</span>
              <span>100% (Cao)</span>
            </div>
          </div>

          {/* Binary Output & Interpretation */}
          <div className="pt-4 border-t border-black/10 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#71717A]">Phân loại nhị phân (ngưỡng 50%)</span>
              <span className="font-mono font-medium text-[#18181B]">
                {result.prediction === 1 ? "1 — Có dấu hiệu nguy cơ" : "0 — Ít dấu hiệu nguy cơ"}
              </span>
            </div>
            <p className="text-sm leading-relaxed text-[#52525B]">{result.summary}</p>
          </div>
        </div>
      )}

      {/* IDLE STATE */}
      {!isLoading && !error && !result && (
        <div className="py-8 space-y-5">
          <p className="text-sm leading-relaxed text-[#52525B]">
            Biểu mẫu bên cạnh đã được điền sẵn bộ chỉ số tham khảo. Bạn có thể điều chỉnh
            các thông số lâm sàng của bệnh nhân và nhấn{" "}
            <span className="font-semibold text-[#18181B]">Dự đoán</span> để nhận kết quả
            từ mô hình.
          </p>

          <dl className="divide-y divide-black/10 border-y border-black/10 text-xs">
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-[#71717A]">Tập dữ liệu chuẩn</dt>
              <dd className="font-mono text-[#18181B]">UCI Cleveland (13 đặc trưng)</dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-[#71717A]">Đầu ra mô hình</dt>
              <dd className="font-mono text-[#18181B]">Xác suất (%) &amp; Mức nguy cơ</dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-[#71717A]">Trạng thái kết nối</dt>
              <dd className="font-mono text-[#52525B] truncate max-w-[200px]" title={apiBaseUrl}>
                {apiBaseUrl}
              </dd>
            </div>
          </dl>
        </div>
      )}

      {/* CLINICAL DISCLAIMER */}
      <div className="mt-2 pt-4 border-t border-black/10">
        <p className="text-[12px] leading-relaxed text-[#71717A]">
          <strong className="font-semibold text-[#52525B]">Lưu ý y khoa:</strong> Kết quả
          này được tạo ra từ mô hình học máy nhằm mục đích nghiên cứu và tham khảo thông
          tin, không có giá trị thay thế chẩn đoán, chỉ định điều trị hay tư vấn trực tiếp
          từ bác sĩ chuyên khoa.
        </p>
      </div>
    </aside>
  );
}
