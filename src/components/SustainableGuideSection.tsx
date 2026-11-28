import { useState } from "react";
import {
  AlertCircle,
  Bike,
  ChevronDown,
  ChevronUp,
  Home,
  Leaf,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  Sun,
} from "lucide-react";
import type {
  AqiCategoryId,
  LifestylePreferences,
  SuggestionItem,
  SustainableGuideData,
} from "../types";
import { getCategoryById } from "../utils/aqiScale";

interface SustainableGuideSectionProps {
  locationLabel: string;
  selectedCategoryId: AqiCategoryId;
  preferences: LifestylePreferences;
  onPreferencesChange: (next: LifestylePreferences) => void;
  guide: SustainableGuideData | null;
  isLoading: boolean;
  isLoadingMore: boolean;
  errorMessage: string | null;
  onGenerateGuide: (options?: { skipPreferences?: boolean; regenerate?: boolean }) => void;
  onLoadMore: () => void;
}

const COMMUTE_OPTIONS = [
  "Public bus",
  "Metro / local train",
  "Personal car",
  "Two-wheeler / scooter",
  "Auto-rickshaw / taxi",
  "Bicycle",
  "Walking",
  "Mostly stay at home",
];

const DISTANCE_OPTIONS = [
  "Under 5 km per day",
  "5 to 15 km per day",
  "15 to 30 km per day",
  "More than 30 km per day",
  "Minimal daily travel",
];

const WORK_MODE_OPTIONS = [
  "Travel regularly for work or study",
  "Work or study from home",
  "Hybrid (mix of home and travel)",
];

const HOME_TYPE_OPTIONS = [
  "Apartment / flat",
  "Independent house",
];

const TRANSIT_ACCESS_OPTIONS = [
  "Easy access to buses or metro nearby",
  "Limited public transport nearby",
  "No practical public transport nearby",
];

const ACTIVITY_OPTIONS = [
  "Daily outdoor walk or jogging",
  "Children's school run and outdoor play",
  "Mostly indoor desk work & home cooking",
  "Frequent local errands & market visits",
  "Outdoor cycling or evening sports",
];

const LANGUAGE_OPTIONS = [
  "English",
  "Hindi",
  "Tamil",
  "Bengali",
  "Marathi",
  "Telugu",
  "Kannada",
  "Gujarati",
  "Spanish",
  "French",
];

function getImpactLabelColor(impactType: string): string {
  const lower = impactType.toLowerCase();
  if (lower.includes("indoor")) return "text-sky-800";
  if (lower.includes("protect") || lower.includes("exposure")) return "text-amber-800";
  return "text-emerald-800";
}

function SuggestionCategoryCard({
  title,
  subtitle,
  icon,
  iconBgClass,
  items,
}: {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  iconBgClass: string;
  items: SuggestionItem[];
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white flex flex-col">
      <div className="p-6 border-b border-slate-100">
        <div className="flex items-start gap-3.5">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconBgClass}`}
          >
            {icon}
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-bold text-slate-900">{title}</h3>
            <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
          </div>
        </div>
      </div>

      <div className="divide-y divide-slate-100 flex-1">
        {items.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">
            No suggestions loaded in this category yet.
          </div>
        ) : (
          items.map((item, idx) => (
            <article key={`${item.title}-${idx}`} className="p-6 space-y-3">
              <div>
                <p
                  className={`text-xs font-semibold ${getImpactLabelColor(
                    item.impactType
                  )}`}
                >
                  {item.impactType}
                </p>
                <h4 className="mt-1 text-base font-semibold text-slate-900 leading-snug">
                  {item.title}
                </h4>
              </div>

              <p className="text-sm leading-relaxed text-slate-700">
                {item.whatToDo}
              </p>

              <dl className="space-y-2.5 pt-1 text-xs sm:text-sm leading-relaxed">
                <div>
                  <dt className="font-semibold text-slate-800 inline">
                    Why it is useful:{" "}
                  </dt>
                  <dd className="text-slate-600 inline">{item.whyRecommended}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-slate-800 inline">
                    How it helps:{" "}
                  </dt>
                  <dd className="text-slate-600 inline">{item.howItHelps}</dd>
                </div>
                <div className="rounded-xl bg-[#F4F9F9] px-3.5 py-2.5 text-slate-800">
                  <span className="font-semibold text-teal-900">
                    Practical action:{" "}
                  </span>
                  <span>{item.practicalStep}</span>
                </div>
              </dl>
            </article>
          ))
        )}
      </div>
    </div>
  );
}

export function SustainableGuideSection({
  locationLabel,
  selectedCategoryId,
  preferences,
  onPreferencesChange,
  guide,
  isLoading,
  isLoadingMore,
  errorMessage,
  onGenerateGuide,
  onLoadMore,
}: SustainableGuideSectionProps) {
  const [prefsOpen, setPrefsOpen] = useState(true);
  const selectedCategory = getCategoryById(selectedCategoryId);

  const activePrefsCount = [
    preferences.commuteMode,
    preferences.travelDistance,
    preferences.workMode,
    preferences.homeType,
    preferences.publicTransitAccess,
    preferences.dailyActivities,
    preferences.language !== "English" ? preferences.language : "",
  ].filter(Boolean).length;

  const updateField = (key: keyof LifestylePreferences, value: string) => {
    onPreferencesChange({
      ...preferences,
      [key]: value,
    });
  };

  return (
    <section
      id="daily-guide"
      aria-labelledby="guide-section-heading"
      className="scroll-mt-24 space-y-8"
    >
      {/* Clear Module 2 Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <h2
            id="guide-section-heading"
            className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900"
          >
            Your Sustainable Daily Guide
          </h2>
          <p className="mt-1.5 text-sm sm:text-base text-slate-600 leading-relaxed">
            AI-personalised routines, indoor air steps, and sustainable alternatives tailored to your city, selected air-quality condition, and everyday routine.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setPrefsOpen((v) => !v)}
          className="inline-flex items-center gap-2 self-start sm:self-auto rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <SlidersHorizontal className="h-4 w-4 text-teal-700" />
          Lifestyle Preferences
          {activePrefsCount > 0 && (
            <span className="font-mono text-xs text-teal-800">
              ({activePrefsCount})
            </span>
          )}
          {prefsOpen ? (
            <ChevronUp className="h-4 w-4 text-slate-400" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-400" />
          )}
        </button>
      </div>

      {/* Optional Lifestyle Preference Panel */}
      {prefsOpen && (
        <div
          id="preferences"
          className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 sm:p-7"
        >
          <div className="mb-5">
            <h3 className="text-base font-semibold text-slate-900">
              Personalise by lifestyle and daily activities (optional)
            </h3>
            <p className="mt-0.5 text-xs sm:text-sm text-slate-500">
              All fields are optional. Choose what applies to your household or skip directly to general suggestions for{" "}
              <span className="font-medium text-slate-700">
                {locationLabel || "your neighbourhood"}
              </span>{" "}
              under <span className="font-medium text-slate-700">{selectedCategory.label}</span> air conditions.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1.5">
                Daily transportation
              </span>
              <select
                value={preferences.commuteMode}
                onChange={(e) => updateField("commuteMode", e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              >
                <option value="">Not specified</option>
                {COMMUTE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1.5">
                Approximate daily travel distance
              </span>
              <select
                value={preferences.travelDistance}
                onChange={(e) => updateField("travelDistance", e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              >
                <option value="">Not specified</option>
                {DISTANCE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1.5">
                Work or study routine
              </span>
              <select
                value={preferences.workMode}
                onChange={(e) => updateField("workMode", e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              >
                <option value="">Not specified</option>
                {WORK_MODE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1.5">
                Home type
              </span>
              <select
                value={preferences.homeType}
                onChange={(e) => updateField("homeType", e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              >
                <option value="">Not specified</option>
                {HOME_TYPE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1.5">
                Public transport access
              </span>
              <select
                value={preferences.publicTransitAccess}
                onChange={(e) =>
                  updateField("publicTransitAccess", e.target.value)
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              >
                <option value="">Not specified</option>
                {TRANSIT_ACCESS_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1.5">
                Indoor & outdoor activities
              </span>
              <select
                value={preferences.dailyActivities}
                onChange={(e) => updateField("dailyActivities", e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              >
                <option value="">Not specified</option>
                {ACTIVITY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1.5">
                Preferred language
              </span>
              <select
                value={preferences.language}
                onChange={(e) => updateField("language", e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              >
                {LANGUAGE_OPTIONS.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={isLoading}
              onClick={() => onGenerateGuide({ skipPreferences: false })}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {isLoading ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  Generating Suggestions...
                </>
              ) : (
                <>
                  <Leaf className="h-4 w-4" />
                  Generate Suggestions
                </>
              )}
            </button>

            <button
              type="button"
              disabled={isLoading}
              onClick={() => {
                setPrefsOpen(false);
                onGenerateGuide({ skipPreferences: true });
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Skip Preferences & Generate
            </button>
          </div>
        </div>
      )}

      {/* Honest Context Banner */}
      {guide && !isLoading && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-teal-200 bg-teal-50/55 px-4 py-3 text-sm text-teal-950">
          <p className="leading-relaxed">
            <span className="font-semibold">
              Manual selection ({selectedCategory.label}
              {locationLabel ? ` · ${locationLabel}` : ""}):{" "}
            </span>
            <span>{guide.contextNote}</span>
          </p>
          <button
            type="button"
            disabled={isLoading || isLoadingMore}
            onClick={() => onGenerateGuide({ regenerate: true })}
            className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-lg border border-teal-300 bg-white px-3 py-1.5 text-xs font-semibold text-teal-900 hover:bg-teal-50 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Regenerate
          </button>
        </div>
      )}

      {/* Error State */}
      {errorMessage && !isLoading && (
        <div
          role="alert"
          className="rounded-2xl border border-amber-200 bg-white p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
            <p className="text-sm text-slate-700">{errorMessage}</p>
          </div>
          <button
            type="button"
            onClick={() => onGenerateGuide({ skipPreferences: false })}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw className="h-4 w-4" />
            Retry
          </button>
        </div>
      )}

      {/* Loading Skeleton for 3 Independent Cards */}
      {isLoading && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {[0, 1, 2].map((col) => (
            <div
              key={col}
              className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5 animate-pulse"
            >
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-slate-100" />
                <div className="space-y-2 flex-1">
                  <div className="h-4 w-44 rounded bg-slate-100" />
                  <div className="h-3 w-28 rounded bg-slate-100" />
                </div>
              </div>
              <div className="space-y-2.5 pt-2">
                <div className="h-4 w-4/5 rounded bg-slate-100" />
                <div className="h-3 w-full rounded bg-slate-100" />
                <div className="h-3 w-11/12 rounded bg-slate-100" />
              </div>
              <div className="space-y-2.5 pt-4 border-t border-slate-100">
                <div className="h-4 w-3/4 rounded bg-slate-100" />
                <div className="h-3 w-full rounded bg-slate-100" />
                <div className="h-3 w-5/6 rounded bg-slate-100" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty State Before First Generation */}
      {!guide && !isLoading && !errorMessage && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="max-w-xl">
            <h3 className="text-base font-semibold text-slate-900">
              Generate tailored guidance for {locationLabel || "your area"}
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Click Generate Suggestions to get three separate sets of practical actions for{" "}
              <span className="font-medium text-slate-800">{selectedCategory.label}</span>{" "}
              air conditions — covering daily low-emission routines, indoor air improvements, and sustainable local alternatives.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onGenerateGuide({ skipPreferences: false })}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Leaf className="h-4 w-4" />
            Generate Suggestions
          </button>
        </div>
      )}

      {/* Three Completely Separate Suggestion Category Cards */}
      {guide && !isLoading && (
        <>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 items-stretch">
            <SuggestionCategoryCard
              title="Low-Emission Daily Routines"
              subtitle="Everyday habits that reduce your contribution to air pollution"
              icon={<Bike className="h-5 w-5 text-emerald-700" />}
              iconBgClass="bg-emerald-50"
              items={guide.lowEmissionRoutines || []}
            />

            <SuggestionCategoryCard
              title="Indoor Air Quality Improvements"
              subtitle="Practical steps for cleaner, healthier air inside your home"
              icon={<Home className="h-5 w-5 text-sky-700" />}
              iconBgClass="bg-sky-50"
              items={guide.indoorAirQualityTips || []}
            />

            <SuggestionCategoryCard
              title="Sustainable Alternatives"
              subtitle="Locally practical, lower-impact choices for daily life"
              icon={<Sun className="h-5 w-5 text-teal-700" />}
              iconBgClass="bg-teal-50"
              items={guide.sustainableAlternatives || []}
            />
          </div>

          {/* Bottom Actions: Regenerate & More Suggestions */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-2">
            <p className="text-xs text-slate-500 max-w-xl">
              Personal habits help lower everyday exposure and reduce individual emissions over time, though city-wide air quality depends on broader regional and seasonal factors.
            </p>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                disabled={isLoading || isLoadingMore}
                onClick={() => onGenerateGuide({ regenerate: true })}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <RefreshCw className="h-4 w-4 text-teal-700" />
                Regenerate
              </button>
              <button
                type="button"
                disabled={isLoadingMore || isLoading}
                onClick={onLoadMore}
                className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {isLoadingMore ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    Loading More...
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4" />
                    More Suggestions
                  </>
                )}
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
