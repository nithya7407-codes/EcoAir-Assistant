import { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Info,
  Loader2,
  MapPin,
  RefreshCw,
} from "lucide-react";
import type { AqiCategoryId, CategoryExplanation } from "../types";
import { AQI_CATEGORIES, getCategoryById } from "../utils/aqiScale";

interface AirQualitySectionProps {
  locationLabel: string;
  selectedCategoryId: AqiCategoryId;
  onSelectCategory: (id: AqiCategoryId) => void;
  explanation: CategoryExplanation | null;
  isExplaining: boolean;
  explanationError: string | null;
  onRequestExplanation: () => void;
}

export function AirQualitySection({
  locationLabel,
  selectedCategoryId,
  onSelectCategory,
  explanation,
  isExplaining,
  explanationError,
  onRequestExplanation,
}: AirQualitySectionProps) {
  const [showDetails, setShowDetails] = useState(false);
  const activeCategory = getCategoryById(selectedCategoryId);

  const handleToggleDetails = () => {
    const next = !showDetails;
    setShowDetails(next);
    if (next && !explanation && !isExplaining) {
      onRequestExplanation();
    }
  };

  return (
    <section
      id="air-quality"
      aria-labelledby="aqi-section-heading"
      className="scroll-mt-24 space-y-5"
    >
      {/* Section Heading */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wide text-sky-800">
            DEMO DATA · MANUAL SELECTION
          </p>
          <h2
            id="aqi-section-heading"
            className="mt-1 text-xl sm:text-2xl font-bold tracking-tight text-slate-900"
          >
            Air Quality Condition
          </h2>
        </div>

        <div className="inline-flex items-center gap-1.5 text-sm text-slate-600">
          <MapPin className="h-4 w-4 text-teal-700 shrink-0" />
          <span className="font-medium text-slate-800">
            {locationLabel || "No city or locality entered yet"}
          </span>
        </div>
      </div>

      {/* Required Transparent Prototype Notice */}
      <div
        role="status"
        className="flex items-start gap-3 rounded-xl border border-sky-200 bg-sky-50/75 px-4 py-3.5 text-sm text-sky-950"
      >
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" />
        <p className="leading-relaxed">
          Live air-quality monitoring is currently unavailable in this prototype. You can select an air-quality category manually to explore relevant recommendations.
        </p>
      </div>

      {/* Main Single-Elevation Air Quality Category Card */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        {/* Top semantic category strip */}
        <div
          className={`h-1.5 w-full transition-colors ${activeCategory.barClass}`}
          aria-hidden="true"
        />

        <div className="p-6 sm:p-8 divide-y divide-slate-100">
          {/* Manual Category Selector */}
          <div className="pb-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3.5">
              <h3 className="text-sm font-semibold text-slate-900">
                Select an air-quality category to explore
              </h3>
              <span className="text-xs text-slate-500">
                DEMO DATA · Illustrative CPCB reference ranges (not live sensor readings)
              </span>
            </div>

            <div
              role="radiogroup"
              aria-label="Select air-quality category"
              className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6"
            >
              {AQI_CATEGORIES.map((cat) => {
                const isSelected = cat.id === selectedCategoryId;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => onSelectCategory(cat.id)}
                    className={`rounded-xl border px-3.5 py-3 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                      isSelected
                        ? `${cat.activeBgClass} ${cat.activeBorderClass} ring-1 ring-slate-900/10`
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`h-2.5 w-2.5 rounded-sm shrink-0 ${cat.barClass}`}
                        aria-hidden="true"
                      />
                      <span
                        className={`text-sm font-bold truncate ${
                          isSelected ? cat.textClass : "text-slate-900"
                        }`}
                      >
                        {cat.label}
                      </span>
                    </div>
                    <p className="mt-1.5 font-mono text-xs text-slate-500 tabular-nums">
                      Ref. {cat.illustrativeRange}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Category Summary & Plain-Language Explanation */}
          <div className="pt-6 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5">
              <p className="text-xs font-medium text-slate-500">
                Selected category · Manual selection
              </p>
              <div className="mt-2 flex items-center gap-3">
                <span
                  className={`h-4 w-4 rounded-sm shrink-0 ${activeCategory.barClass}`}
                  aria-hidden="true"
                />
                <span
                  className={`text-2xl sm:text-3xl font-extrabold tracking-tight ${activeCategory.textClass}`}
                >
                  {activeCategory.label}
                </span>
              </div>
              <p className="mt-2 text-xs text-slate-500">
                Illustrative CPCB band:{" "}
                <span className="font-mono font-medium text-slate-700 tabular-nums">
                  {activeCategory.illustrativeRange}
                </span>{" "}
                · Demo reference only
              </p>
              <p className="mt-3 text-xs text-slate-600 leading-relaxed">
                <span className="font-semibold text-slate-800">Ventilation note: </span>
                {activeCategory.ventilationHint}
              </p>
            </div>

            <div className="lg:col-span-7 flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  What this category means in simple language
                </h3>
                {isExplaining && !explanation ? (
                  <div className="mt-3 space-y-2 animate-pulse">
                    <div className="h-4 w-full rounded bg-slate-100" />
                    <div className="h-4 w-5/6 rounded bg-slate-100" />
                  </div>
                ) : (
                  <p className="mt-2 text-base leading-relaxed text-slate-700">
                    {explanation?.shortSummary || activeCategory.shortDescription}
                  </p>
                )}
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleToggleDetails}
                  aria-expanded={showDetails}
                  className="inline-flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50/60 px-4 py-2 text-sm font-semibold text-teal-900 hover:bg-teal-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <HelpCircle className="h-4 w-4 text-teal-700" />
                  What does this mean for families?
                  {showDetails ? (
                    <ChevronUp className="h-4 w-4 text-teal-700" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-teal-700" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Expandable Gemini Plain-Language Breakdown */}
          {showDetails && (
            <div className="pt-6 mt-6 space-y-5">
              {isExplaining ? (
                <div className="flex items-center gap-2.5 text-sm text-slate-600">
                  <Loader2 className="h-4 w-4 animate-spin text-teal-700" />
                  Preparing a plain-language guide for{" "}
                  <span className="font-semibold text-slate-900">
                    {activeCategory.label}
                  </span>
                  {locationLabel ? ` in ${locationLabel}` : ""}...
                </div>
              ) : explanationError ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-sm text-amber-950">
                  <span>{explanationError}</span>
                  <button
                    type="button"
                    onClick={onRequestExplanation}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-amber-300 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-50 cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Retry
                  </button>
                </div>
              ) : explanation ? (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900">
                      Everyday outdoor impact
                    </h4>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                      {explanation.everydayImpact}
                    </p>
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900">
                      Outdoor walks, play & exercise
                    </h4>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                      {explanation.outdoorActivityNote}
                    </p>
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900">
                      Children, older adults & sensitive groups
                    </h4>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                      {explanation.sensitiveGroupsNote}
                    </p>
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900">
                      Indoor ventilation guidance
                    </h4>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                      {explanation.indoorVentilationNote}
                    </p>
                  </div>
                </div>
              ) : null}

              <p className="text-xs text-slate-500">
                This explanation describes the manually selected "{activeCategory.label}" reference category for general awareness and is not a live measurement or medical advice.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
