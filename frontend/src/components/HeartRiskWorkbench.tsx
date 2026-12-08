"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { ApiClientError, predictHeartDisease, type PredictionError } from "@/lib/api";
import { FORM_COPY, type Language } from "@/lib/translations";
import {
  BinaryFlag,
  CaCount,
  ChestPainType,
  DEFAULT_FORM_STATE,
  EMPTY_FORM_STATE,
  HeartDiseaseFormState,
  HeartDiseasePayload,
  NUMERIC_RULES,
  PredictionResult,
  RestEcgType,
  SELECT_OPTIONS,
  SlopeType,
  ThalType,
} from "@/types/heart";
import { PredictionPanel } from "@/components/PredictionPanel";

type FormErrors = Partial<Record<keyof HeartDiseaseFormState, "requiredNumber" | "requiredSelect" | "invalidNumber" | "range">>;

function validateAndParseForm(
  form: HeartDiseaseFormState
): { payload: HeartDiseasePayload | null; errors: FormErrors } {
  const errors: FormErrors = {};

  (Object.keys(NUMERIC_RULES) as Array<keyof typeof NUMERIC_RULES>).forEach((key) => {
    const rule = NUMERIC_RULES[key];
    const raw = form[key].trim();
    if (raw === "") {
      errors[key] = "requiredNumber";
      return;
    }
    const num = Number(raw);
    if (Number.isNaN(num)) {
      errors[key] = "invalidNumber";
      return;
    }
    if (num < rule.min || num > rule.max) {
      errors[key] = "range";
    }
  });

  (Object.keys(SELECT_OPTIONS) as Array<keyof typeof SELECT_OPTIONS>).forEach((key) => {
    if (form[key].trim() === "") {
      errors[key] = "requiredSelect";
    }
  });

  if (Object.keys(errors).length > 0) {
    return { payload: null, errors };
  }

  return {
    payload: {
      age: Number(form.age),
      sex: Number(form.sex) as BinaryFlag,
      cp: Number(form.cp) as ChestPainType,
      trestbps: Number(form.trestbps),
      chol: Number(form.chol),
      fbs: Number(form.fbs) as BinaryFlag,
      restecg: Number(form.restecg) as RestEcgType,
      thalach: Number(form.thalach),
      exang: Number(form.exang) as BinaryFlag,
      oldpeak: Number(form.oldpeak),
      slope: Number(form.slope) as SlopeType,
      ca: Number(form.ca) as CaCount,
      thal: Number(form.thal) as ThalType,
    },
    errors: {},
  };
}

export function HeartRiskWorkbench() {
  const [language, setLanguage] = useState<Language>("vi");
  const copy = FORM_COPY[language];

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = copy.pageTitle;
  }, [language, copy.pageTitle]);

  const [form, setForm] = useState<HeartDiseaseFormState>(DEFAULT_FORM_STATE);
  const [errors, setErrors] = useState<FormErrors>({});
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [apiError, setApiError] = useState<PredictionError | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isColdStart, setIsColdStart] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);

  function updateField(field: keyof HeartDiseaseFormState, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  }

  async function executePrediction() {
    const { payload, errors: validationErrors } = validateAndParseForm(form);
    if (!payload) {
      setErrors(validationErrors);
      setApiError(null);
      return;
    }

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setErrors({});
    setApiError(null);
    setIsLoading(true);
    setIsColdStart(false);

    try {
      const prediction = await predictHeartDisease(payload, {
        signal: controller.signal,
        onColdStartNotice: () => setIsColdStart(true),
      });
      setResult(prediction);
    } catch (err) {
      setApiError(err instanceof ApiClientError ? err.code : "unavailable");
    } finally {
      setIsLoading(false);
      setIsColdStart(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void executePrediction();
  }

  function handleClear() {
    abortControllerRef.current?.abort();
    setForm(EMPTY_FORM_STATE);
    setErrors({});
    setResult(null);
    setApiError(null);
    setIsLoading(false);
    setIsColdStart(false);
  }

  function handleFillDefaults() {
    abortControllerRef.current?.abort();
    setForm(DEFAULT_FORM_STATE);
    setErrors({});
    setApiError(null);
  }

  function fieldError(field: keyof HeartDiseaseFormState) {
    const error = errors[field];
    if (error === "range") {
      const { min, max, unit } = NUMERIC_RULES[field as keyof typeof NUMERIC_RULES];
      return `${copy.range}: ${min} – ${max} ${field === "age" ? copy.ageUnit : unit}.`;
    }
    return error && copy[error];
  }

  const inputBaseClass =
    "w-full rounded-md border bg-white px-3.5 py-2.5 text-sm text-[#18181B] placeholder:text-[#A1A1AA] transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9F1239]/30 focus-visible:border-[#9F1239]";

  return (
    <div className="min-h-screen flex flex-col">
      {/* MASTHEAD */}
      <header className="border-b border-black/10 bg-[#F9F8F6]">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {/* Minimalist ECG Pulse SVG */}
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className="text-[#9F1239] shrink-0"
            >
              <path
                d="M2 12H6.5L9 5L13.5 19L16.5 10L18.5 12H22"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="text-sm font-semibold tracking-[-0.01em] text-[#18181B]">
              VitaLab
            </span>
          </div>

          <div role="group" aria-label={copy.language} className="inline-flex rounded-md border border-black/15 bg-white p-0.5">
            {(["vi", "en"] as const).map((option) => (
              <button
                key={option}
                type="button"
                lang={option}
                aria-pressed={language === option}
                onClick={() => setLanguage(option)}
                className={`rounded px-3 py-1.5 text-xs font-medium cursor-pointer focus-visible:outline-2 focus-visible:outline-[#9F1239] ${
                  language === option ? "bg-[#9F1239] text-white" : "text-[#52525B] hover:bg-[#F2EFE9]"
                }`}
              >
                {option === "vi" ? "Tiếng Việt" : "English"}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1 mx-auto w-full max-w-6xl px-5 sm:px-8 py-10 sm:py-14">
        {/* Editorial Header */}
        <section className="max-w-[65ch] mb-10 sm:mb-12">
          <p className="font-mono text-xs uppercase tracking-[0.12em] text-[#9F1239]">
            {copy.eyebrow}
          </p>
          <h1 className="mt-2 font-serif text-3xl sm:text-5xl font-medium tracking-[-0.03em] leading-[1.12] text-[#18181B]">
            {copy.title}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#52525B]">
            {copy.intro}
          </p>
        </section>

        {/* Asymmetric 12-Col Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* LEFT: CLINICAL INTAKE FORM */}
          <form
            onSubmit={handleSubmit}
            noValidate
            className="lg:col-span-7 divide-y divide-black/10 border-t border-black/10"
          >
            {/* SECTION 01: THÔNG TIN NỀN & SINH HIỆU */}
            <fieldset className="py-7 space-y-5">
              <div className="flex items-baseline justify-between gap-4">
                <legend className="text-base font-semibold tracking-[-0.01em] text-[#18181B]">
                  {copy.background}
                </legend>
                <span className="font-mono text-[11px] text-[#71717A]">5 {copy.count}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* age */}
                <div>
                  <div className="flex items-baseline justify-between gap-2 mb-1.5">
                    <label
                      htmlFor="age"
                      className="text-sm font-medium text-[#18181B]"
                    >
                      {copy.age}
                    </label>
                    <span className="font-mono text-[11px] text-[#71717A]">
                      {NUMERIC_RULES.age.min}–{NUMERIC_RULES.age.max} {copy.ageUnit}
                    </span>
                  </div>
                  <input
                    id="age"
                    name="age"
                    type="number"
                    min={NUMERIC_RULES.age.min}
                    max={NUMERIC_RULES.age.max}
                    step={NUMERIC_RULES.age.step}
                    value={form.age}
                    onChange={(e) => updateField("age", e.target.value)}
                    placeholder={`${copy.example}: 54`}
                    className={`${inputBaseClass} ${
                      errors.age ? "border-[#9F1239]" : "border-black/15"
                    }`}
                  />
                  {errors.age && (
                    <p className="mt-1.5 text-xs text-[#9F1239]">{fieldError("age")}</p>
                  )}
                </div>

                {/* sex */}
                <div>
                  <div className="flex items-baseline justify-between gap-2 mb-1.5">
                    <label
                      htmlFor="sex"
                      className="text-sm font-medium text-[#18181B]"
                    >
                      {copy.sex}
                    </label>
                    <span className="font-mono text-[11px] text-[#71717A]">0 / 1</span>
                  </div>
                  <select
                    id="sex"
                    name="sex"
                    value={form.sex}
                    onChange={(e) => updateField("sex", e.target.value)}
                    className={`${inputBaseClass} ${
                      errors.sex ? "border-[#9F1239]" : "border-black/15"
                    }`}
                  >
                    <option value="">-- {copy.sexPlaceholder} --</option>
                    {SELECT_OPTIONS.sex.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label[language]}
                      </option>
                    ))}
                  </select>
                  {errors.sex && (
                    <p className="mt-1.5 text-xs text-[#9F1239]">{fieldError("sex")}</p>
                  )}
                </div>

                {/* trestbps */}
                <div>
                  <div className="flex items-baseline justify-between gap-2 mb-1.5">
                    <label
                      htmlFor="trestbps"
                      className="text-sm font-medium text-[#18181B]"
                    >
                      {copy.trestbps}
                    </label>
                    <span className="font-mono text-[11px] text-[#71717A]">
                      {NUMERIC_RULES.trestbps.min}–{NUMERIC_RULES.trestbps.max} mmHg
                    </span>
                  </div>
                  <input
                    id="trestbps"
                    name="trestbps"
                    type="number"
                    min={NUMERIC_RULES.trestbps.min}
                    max={NUMERIC_RULES.trestbps.max}
                    step={NUMERIC_RULES.trestbps.step}
                    value={form.trestbps}
                    onChange={(e) => updateField("trestbps", e.target.value)}
                    placeholder={`${copy.example}: 130`}
                    className={`${inputBaseClass} ${
                      errors.trestbps ? "border-[#9F1239]" : "border-black/15"
                    }`}
                  />
                  {errors.trestbps && (
                    <p className="mt-1.5 text-xs text-[#9F1239]">{fieldError("trestbps")}</p>
                  )}
                </div>

                {/* chol */}
                <div>
                  <div className="flex items-baseline justify-between gap-2 mb-1.5">
                    <label
                      htmlFor="chol"
                      className="text-sm font-medium text-[#18181B]"
                    >
                      {copy.chol}
                    </label>
                    <span className="font-mono text-[11px] text-[#71717A]">
                      {NUMERIC_RULES.chol.min}–{NUMERIC_RULES.chol.max} mg/dL
                    </span>
                  </div>
                  <input
                    id="chol"
                    name="chol"
                    type="number"
                    min={NUMERIC_RULES.chol.min}
                    max={NUMERIC_RULES.chol.max}
                    step={NUMERIC_RULES.chol.step}
                    value={form.chol}
                    onChange={(e) => updateField("chol", e.target.value)}
                    placeholder={`${copy.example}: 246`}
                    className={`${inputBaseClass} ${
                      errors.chol ? "border-[#9F1239]" : "border-black/15"
                    }`}
                  />
                  {errors.chol && (
                    <p className="mt-1.5 text-xs text-[#9F1239]">{fieldError("chol")}</p>
                  )}
                </div>

                {/* fbs */}
                <div className="sm:col-span-2">
                  <div className="flex items-baseline justify-between gap-2 mb-1.5">
                    <label
                      htmlFor="fbs"
                      className="text-sm font-medium text-[#18181B]"
                    >
                      {copy.fbs}
                    </label>
                    <span className="font-mono text-[11px] text-[#71717A]">fbs</span>
                  </div>
                  <select
                    id="fbs"
                    name="fbs"
                    value={form.fbs}
                    onChange={(e) => updateField("fbs", e.target.value)}
                    className={`${inputBaseClass} ${
                      errors.fbs ? "border-[#9F1239]" : "border-black/15"
                    }`}
                  >
                    <option value="">-- {copy.fbsPlaceholder} --</option>
                    {SELECT_OPTIONS.fbs.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label[language]}
                      </option>
                    ))}
                  </select>
                  {errors.fbs && (
                    <p className="mt-1.5 text-xs text-[#9F1239]">{fieldError("fbs")}</p>
                  )}
                </div>
              </div>
            </fieldset>

            {/* SECTION 02: TRIỆU CHỨNG & ĐIỆN TÂM ĐỒ */}
            <fieldset className="py-7 space-y-5">
              <div className="flex items-baseline justify-between gap-4">
                <legend className="text-base font-semibold tracking-[-0.01em] text-[#18181B]">
                  {copy.symptoms}
                </legend>
                <span className="font-mono text-[11px] text-[#71717A]">4 {copy.count}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* cp */}
                <div className="sm:col-span-2">
                  <div className="flex items-baseline justify-between gap-2 mb-1.5">
                    <label
                      htmlFor="cp"
                      className="text-sm font-medium text-[#18181B]"
                    >
                      {copy.cp}
                    </label>
                    <span className="font-mono text-[11px] text-[#71717A]">cp (1–4)</span>
                  </div>
                  <select
                    id="cp"
                    name="cp"
                    value={form.cp}
                    onChange={(e) => updateField("cp", e.target.value)}
                    className={`${inputBaseClass} ${
                      errors.cp ? "border-[#9F1239]" : "border-black/15"
                    }`}
                  >
                    <option value="">-- {copy.cpPlaceholder} --</option>
                    {SELECT_OPTIONS.cp.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label[language]}
                      </option>
                    ))}
                  </select>
                  {errors.cp && (
                    <p className="mt-1.5 text-xs text-[#9F1239]">{fieldError("cp")}</p>
                  )}
                </div>

                {/* restecg */}
                <div className="sm:col-span-2">
                  <div className="flex items-baseline justify-between gap-2 mb-1.5">
                    <label
                      htmlFor="restecg"
                      className="text-sm font-medium text-[#18181B]"
                    >
                      {copy.restecg}
                    </label>
                    <span className="font-mono text-[11px] text-[#71717A]">
                      restecg (0–2)
                    </span>
                  </div>
                  <select
                    id="restecg"
                    name="restecg"
                    value={form.restecg}
                    onChange={(e) => updateField("restecg", e.target.value)}
                    className={`${inputBaseClass} ${
                      errors.restecg ? "border-[#9F1239]" : "border-black/15"
                    }`}
                  >
                    <option value="">-- {copy.restecgPlaceholder} --</option>
                    {SELECT_OPTIONS.restecg.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label[language]}
                      </option>
                    ))}
                  </select>
                  {errors.restecg && (
                    <p className="mt-1.5 text-xs text-[#9F1239]">{fieldError("restecg")}</p>
                  )}
                </div>

                {/* thalach */}
                <div>
                  <div className="flex items-baseline justify-between gap-2 mb-1.5">
                    <label
                      htmlFor="thalach"
                      className="text-sm font-medium text-[#18181B]"
                    >
                      {copy.thalach}
                    </label>
                    <span className="font-mono text-[11px] text-[#71717A]">
                      {NUMERIC_RULES.thalach.min}–{NUMERIC_RULES.thalach.max} bpm
                    </span>
                  </div>
                  <input
                    id="thalach"
                    name="thalach"
                    type="number"
                    min={NUMERIC_RULES.thalach.min}
                    max={NUMERIC_RULES.thalach.max}
                    step={NUMERIC_RULES.thalach.step}
                    value={form.thalach}
                    onChange={(e) => updateField("thalach", e.target.value)}
                    placeholder={`${copy.example}: 150`}
                    className={`${inputBaseClass} ${
                      errors.thalach ? "border-[#9F1239]" : "border-black/15"
                    }`}
                  />
                  {errors.thalach && (
                    <p className="mt-1.5 text-xs text-[#9F1239]">{fieldError("thalach")}</p>
                  )}
                </div>

                {/* exang */}
                <div>
                  <div className="flex items-baseline justify-between gap-2 mb-1.5">
                    <label
                      htmlFor="exang"
                      className="text-sm font-medium text-[#18181B]"
                    >
                      {copy.exang}
                    </label>
                    <span className="font-mono text-[11px] text-[#71717A]">exang</span>
                  </div>
                  <select
                    id="exang"
                    name="exang"
                    value={form.exang}
                    onChange={(e) => updateField("exang", e.target.value)}
                    className={`${inputBaseClass} ${
                      errors.exang ? "border-[#9F1239]" : "border-black/15"
                    }`}
                  >
                    <option value="">-- {copy.exangPlaceholder} --</option>
                    {SELECT_OPTIONS.exang.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label[language]}
                      </option>
                    ))}
                  </select>
                  {errors.exang && (
                    <p className="mt-1.5 text-xs text-[#9F1239]">{fieldError("exang")}</p>
                  )}
                </div>
              </div>
            </fieldset>

            {/* SECTION 03: NGHIỆM PHÁP GẮNG SỨC & MẠCH VÀNH */}
            <fieldset className="py-7 space-y-5">
              <div className="flex items-baseline justify-between gap-4">
                <legend className="text-base font-semibold tracking-[-0.01em] text-[#18181B]">
                  {copy.exercise}
                </legend>
                <span className="font-mono text-[11px] text-[#71717A]">4 {copy.count}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* oldpeak */}
                <div>
                  <div className="flex items-baseline justify-between gap-2 mb-1.5">
                    <label
                      htmlFor="oldpeak"
                      className="text-sm font-medium text-[#18181B]"
                    >
                      {copy.oldpeak}
                    </label>
                    <span className="font-mono text-[11px] text-[#71717A]">
                      {NUMERIC_RULES.oldpeak.min}–{NUMERIC_RULES.oldpeak.max} mm
                    </span>
                  </div>
                  <input
                    id="oldpeak"
                    name="oldpeak"
                    type="number"
                    min={NUMERIC_RULES.oldpeak.min}
                    max={NUMERIC_RULES.oldpeak.max}
                    step={NUMERIC_RULES.oldpeak.step}
                    value={form.oldpeak}
                    onChange={(e) => updateField("oldpeak", e.target.value)}
                    placeholder={`${copy.example}: 1.0`}
                    className={`${inputBaseClass} ${
                      errors.oldpeak ? "border-[#9F1239]" : "border-black/15"
                    }`}
                  />
                  {errors.oldpeak && (
                    <p className="mt-1.5 text-xs text-[#9F1239]">{fieldError("oldpeak")}</p>
                  )}
                </div>

                {/* slope */}
                <div>
                  <div className="flex items-baseline justify-between gap-2 mb-1.5">
                    <label
                      htmlFor="slope"
                      className="text-sm font-medium text-[#18181B]"
                    >
                      {copy.slope}
                    </label>
                    <span className="font-mono text-[11px] text-[#71717A]">
                      slope (1–3)
                    </span>
                  </div>
                  <select
                    id="slope"
                    name="slope"
                    value={form.slope}
                    onChange={(e) => updateField("slope", e.target.value)}
                    className={`${inputBaseClass} ${
                      errors.slope ? "border-[#9F1239]" : "border-black/15"
                    }`}
                  >
                    <option value="">-- {copy.slopePlaceholder} --</option>
                    {SELECT_OPTIONS.slope.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label[language]}
                      </option>
                    ))}
                  </select>
                  {errors.slope && (
                    <p className="mt-1.5 text-xs text-[#9F1239]">{fieldError("slope")}</p>
                  )}
                </div>

                {/* ca */}
                <div>
                  <div className="flex items-baseline justify-between gap-2 mb-1.5">
                    <label
                      htmlFor="ca"
                      className="text-sm font-medium text-[#18181B]"
                    >
                      {copy.ca}
                    </label>
                    <span className="font-mono text-[11px] text-[#71717A]">ca (0–3)</span>
                  </div>
                  <select
                    id="ca"
                    name="ca"
                    value={form.ca}
                    onChange={(e) => updateField("ca", e.target.value)}
                    className={`${inputBaseClass} ${
                      errors.ca ? "border-[#9F1239]" : "border-black/15"
                    }`}
                  >
                    <option value="">-- {copy.caPlaceholder} --</option>
                    {SELECT_OPTIONS.ca.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label[language]}
                      </option>
                    ))}
                  </select>
                  {errors.ca && (
                    <p className="mt-1.5 text-xs text-[#9F1239]">{fieldError("ca")}</p>
                  )}
                </div>

                {/* thal */}
                <div>
                  <div className="flex items-baseline justify-between gap-2 mb-1.5">
                    <label
                      htmlFor="thal"
                      className="text-sm font-medium text-[#18181B]"
                    >
                      {copy.thal}
                    </label>
                    <span className="font-mono text-[11px] text-[#71717A]">
                      thal (3 / 6 / 7)
                    </span>
                  </div>
                  <select
                    id="thal"
                    name="thal"
                    value={form.thal}
                    onChange={(e) => updateField("thal", e.target.value)}
                    className={`${inputBaseClass} ${
                      errors.thal ? "border-[#9F1239]" : "border-black/15"
                    }`}
                  >
                    <option value="">-- {copy.thalPlaceholder} --</option>
                    {SELECT_OPTIONS.thal.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label[language]}
                      </option>
                    ))}
                  </select>
                  {errors.thal && (
                    <p className="mt-1.5 text-xs text-[#9F1239]">{fieldError("thal")}</p>
                  )}
                </div>
              </div>
            </fieldset>

            {/* FORM ACTIONS */}
            <div className="pt-7 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="inline-flex items-center justify-center rounded-md bg-[#9F1239] px-6 py-3 text-sm font-semibold text-white transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-[#881337] active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239] cursor-pointer"
                >
                  {isLoading ? copy.submitting : copy.predict}
                </button>

                <button
                  type="button"
                  onClick={handleClear}
                  disabled={isLoading}
                  className="inline-flex items-center justify-center rounded-md border border-black/15 bg-white px-5 py-3 text-sm font-medium text-[#18181B] transition-colors duration-150 hover:bg-[#F2EFE9] active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#18181B] cursor-pointer"
                >
                  {copy.clear}
                </button>
              </div>

              <button
                type="button"
                onClick={handleFillDefaults}
                disabled={isLoading}
                className="text-xs font-medium text-[#52525B] underline underline-offset-4 hover:text-[#18181B] disabled:opacity-50 cursor-pointer"
              >
                {copy.reset}
              </button>
            </div>
          </form>

          {/* RIGHT: STICKY DIAGNOSTIC RESULT PANEL */}
          <div className="lg:col-span-5">
            <PredictionPanel
              result={result}
              isLoading={isLoading}
              isColdStart={isColdStart}
              error={apiError}
              language={language}
              onRetry={() => void executePrediction()}
            />
          </div>
        </div>
      </main>

      {/* FOOTER */}
      <footer className="border-t border-black/10 bg-[#F9F8F6] mt-16">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#71717A]">
          <p>
            {copy.source}
          </p>
        </div>
      </footer>
    </div>
  );
}
