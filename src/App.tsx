import { useCallback, useRef, useState, type FormEvent } from "react";
import {
  Check,
  Leaf,
  Loader2,
  MapPin,
  Navigation,
  ShieldCheck,
  X,
} from "lucide-react";
import { BrandLogo } from "./components/BrandLogo";
import { AirQualitySection } from "./components/AirQualitySection";
import { SustainableGuideSection } from "./components/SustainableGuideSection";
import { AssistantChat } from "./components/AssistantChat";
import type {
  AqiCategoryId,
  CategoryExplanation,
  LifestylePreferences,
  LocationContext,
  SustainableGuideData,
} from "./types";

const DEFAULT_PREFERENCES: LifestylePreferences = {
  commuteMode: "",
  travelDistance: "",
  workMode: "",
  homeType: "",
  publicTransitAccess: "",
  dailyActivities: "",
  language: "English",
};

export default function App() {
  // Location context (manual entry or optional browser geolocation — never claims live AQI)
  const [location, setLocation] = useState<LocationContext | null>(null);
  const [locationInput, setLocationInput] = useState("");
  const [isLocatingGps, setIsLocatingGps] = useState(false);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);
  const locationInputRef = useRef<HTMLInputElement | null>(null);

  // Manual / Demo Air Quality category selection
  const [selectedCategoryId, setSelectedCategoryId] =
    useState<AqiCategoryId>("poor");
  const [explanation, setExplanation] = useState<CategoryExplanation | null>(
    null
  );
  const [isExplaining, setIsExplaining] = useState(false);
  const [explanationError, setExplanationError] = useState<string | null>(null);

  // Personalised Suggestions (Main GenAI functionality)
  const [preferences, setPreferences] =
    useState<LifestylePreferences>(DEFAULT_PREFERENCES);
  const [guide, setGuide] = useState<SustainableGuideData | null>(null);
  const [isLoadingGuide, setIsLoadingGuide] = useState(false);
  const [isLoadingMoreGuide, setIsLoadingMoreGuide] = useState(false);
  const [guideError, setGuideError] = useState<string | null>(null);
  const [guideBatch, setGuideBatch] = useState(1);

  const activeLocationLabel = location?.label || locationInput.trim();

  // Fetch plain-language Gemini explanation for the manually selected category
  const fetchCategoryExplanation = useCallback(
    async (
      catId: AqiCategoryId,
      locLabel: string,
      language: string
    ) => {
      setIsExplaining(true);
      setExplanationError(null);
      try {
        const res = await fetch("/api/ai/explain-category", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            categoryId: catId,
            locationName: locLabel,
            language,
          }),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.shortSummary) {
          setExplanation(null);
          setExplanationError(
            data?.message ||
              "We couldn't load the AI explanation right now. Please try again."
          );
          return;
        }
        setExplanation(data as CategoryExplanation);
      } catch {
        setExplanation(null);
        setExplanationError(
          "We couldn't reach the assistant due to a network issue. Please try again."
        );
      } finally {
        setIsExplaining(false);
      }
    },
    []
  );

  // Main GenAI suggestions call
  const fetchSuggestions = useCallback(
    async ({
      locLabel,
      catId,
      prefs,
      batch = 1,
      append = false,
      regenerate = false,
      existingTitles = [],
    }: {
      locLabel: string;
      catId: AqiCategoryId;
      prefs: LifestylePreferences;
      batch?: number;
      append?: boolean;
      regenerate?: boolean;
      existingTitles?: string[];
    }) => {
      if (append) {
        setIsLoadingMoreGuide(true);
      } else {
        setIsLoadingGuide(true);
      }
      setGuideError(null);

      try {
        const res = await fetch("/api/ai/suggestions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            locationName: locLabel,
            categoryId: catId,
            preferences: prefs,
            batchNumber: batch,
            regenerate,
            existingTitles,
          }),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.lowEmissionRoutines) {
          setGuideError(
            data?.message ||
              "We couldn't generate suggestions right now. Please try again."
          );
          return;
        }

        const incoming = data as SustainableGuideData;
        if (append) {
          setGuide((prev) =>
            prev
              ? {
                  ...incoming,
                  lowEmissionRoutines: [
                    ...prev.lowEmissionRoutines,
                    ...(incoming.lowEmissionRoutines || []),
                  ],
                  indoorAirQualityTips: [
                    ...prev.indoorAirQualityTips,
                    ...(incoming.indoorAirQualityTips || []),
                  ],
                  sustainableAlternatives: [
                    ...prev.sustainableAlternatives,
                    ...(incoming.sustainableAlternatives || []),
                  ],
                }
              : incoming
          );
        } else {
          setGuide(incoming);
        }
        setGuideBatch(batch);
      } catch {
        setGuideError(
          "We couldn't reach the suggestions assistant due to a network error. Please try again."
        );
      } finally {
        setIsLoadingGuide(false);
        setIsLoadingMoreGuide(false);
      }
    },
    []
  );

  // Option 1: Browser geolocation (used ONLY to identify approximate area for personalised context)
  const handleUseCurrentLocation = () => {
    setLocationNotice(null);

    if (!("geolocation" in navigator)) {
      setLocationNotice(
        "Browser location is unavailable on this device. Please type your city or locality manually."
      );
      locationInputRef.current?.focus();
      return;
    }

    setIsLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          const res = await fetch("/api/ai/locate-hint", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ latitude, longitude }),
          });
          const data = await res.json().catch(() => null);
          const resolvedLabel =
            data?.label ||
            `Approximate location (${latitude.toFixed(2)}, ${longitude.toFixed(2)})`;

          setLocation({
            label: resolvedLabel,
            source: "geolocation",
            note: "Approximate area from browser location (used for guidance context only — not live AQI)",
          });
          setLocationInput(resolvedLabel);
          setLocationNotice(
            "Location set for personalised guidance only. Live air-quality readings are not fetched automatically — choose a category below."
          );
          setExplanation(null);
        } catch {
          const fallback = `Approximate location (${latitude.toFixed(2)}, ${longitude.toFixed(2)})`;
          setLocation({
            label: fallback,
            source: "geolocation",
          });
          setLocationInput(fallback);
          setLocationNotice(
            "Approximate coordinates detected. You can also type your city name directly for more specific local guidance."
          );
        } finally {
          setIsLocatingGps(false);
        }
      },
      () => {
        setIsLocatingGps(false);
        setLocationNotice(
          "Location access was denied or unavailable. Please enter your city or locality manually below."
        );
        locationInputRef.current?.focus();
      },
      {
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 300000,
      }
    );
  };

  // Option 2: Manual city or locality entry (instant, zero external API calls)
  const handleManualLocationSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = locationInput.trim();
    if (trimmed.length < 2) {
      setLocationNotice("Please enter your city or locality (at least 2 characters).");
      return;
    }
    setLocation({
      label: trimmed,
      source: "manual",
    });
    setLocationNotice(null);
    setExplanation(null);
  };

  const handleSelectCategory = (nextId: AqiCategoryId) => {
    setSelectedCategoryId(nextId);
    setExplanation(null);
    setExplanationError(null);
  };

  const handleGenerateGuide = (options?: {
    skipPreferences?: boolean;
    regenerate?: boolean;
  }) => {
    const trimmedInput = locationInput.trim();
    if (trimmedInput && (!location || location.label !== trimmedInput)) {
      setLocation({ label: trimmedInput, source: "manual" });
    }
    const locLabel = trimmedInput || location?.label || "";
    const activePrefs = options?.skipPreferences
      ? { ...DEFAULT_PREFERENCES, language: preferences.language }
      : preferences;

    const existingTitles =
      options?.regenerate && guide
        ? [
            ...guide.lowEmissionRoutines.map((i) => i.title),
            ...guide.indoorAirQualityTips.map((i) => i.title),
            ...guide.sustainableAlternatives.map((i) => i.title),
          ]
        : [];

    void fetchSuggestions({
      locLabel,
      catId: selectedCategoryId,
      prefs: activePrefs,
      batch: 1,
      append: false,
      regenerate: Boolean(options?.regenerate),
      existingTitles,
    });
  };

  const handleLoadMoreSuggestions = () => {
    const existingTitles = guide
      ? [
          ...guide.lowEmissionRoutines.map((i) => i.title),
          ...guide.indoorAirQualityTips.map((i) => i.title),
          ...guide.sustainableAlternatives.map((i) => i.title),
        ]
      : [];

    void fetchSuggestions({
      locLabel: activeLocationLabel,
      catId: selectedCategoryId,
      prefs: preferences,
      batch: guideBatch + 1,
      append: true,
      existingTitles,
    });
  };

  const handleScrollToGuideAndGenerate = () => {
    const el = document.getElementById("daily-guide");
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
    if (!guide && !isLoadingGuide) {
      handleGenerateGuide({ skipPreferences: false });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6FAFB] text-slate-900">
      {/* Top Navigation Bar (Clean 3-Zone Contract) */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8 py-3.5">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#top"
            className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded-lg"
          >
            <BrandLogo className="h-8 w-8 shrink-0" />
            <span className="font-display text-base sm:text-lg font-bold tracking-tight text-slate-900">
              Urban Air Quality Assistant
            </span>
          </a>

          {/* Zone 2: Clean Single-Line Nav Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <a
              href="#air-quality"
              className="hover:text-teal-800 transition-colors whitespace-nowrap shrink-0"
            >
              Air Quality
            </a>
            <a
              href="#daily-guide"
              className="hover:text-teal-800 transition-colors whitespace-nowrap shrink-0"
            >
              Daily Guide
            </a>
            <a
              href="#preferences"
              className="hover:text-teal-800 transition-colors whitespace-nowrap shrink-0"
            >
              Preferences
            </a>
            <a
              href="#assistant"
              className="hover:text-teal-800 transition-colors whitespace-nowrap shrink-0"
            >
              Ask Assistant
            </a>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              disabled={isLoadingGuide}
              onClick={handleScrollToGuideAndGenerate}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Leaf className="h-3.5 w-3.5" />
              <span>Generate Suggestions</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main
        id="top"
        className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 lg:px-8 py-8 sm:py-12"
      >
        {/* Welcome & Location Selection Card */}
        <section
          aria-labelledby="welcome-heading"
          className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:p-10"
        >
          <div className="max-w-3xl">
            <h1
              id="welcome-heading"
              className="text-3xl sm:text-4xl lg:text-[2.6rem] font-extrabold tracking-tight text-slate-900 leading-[1.15] [text-wrap:balance]"
            >
              Understand your air. Make better everyday choices.
            </h1>
            <p className="mt-3.5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
              Enter your city or locality, choose an air-quality condition below, and receive practical, personalised steps for cleaner indoor air and lower everyday emissions.
            </p>
          </div>

          {/* Active Location Display */}
          <div className="mt-6 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-slate-600">
            <MapPin className="h-4 w-4 text-teal-700 shrink-0" />
            <span className="font-medium text-slate-500">Location for guidance:</span>
            <span className="font-semibold text-slate-900">
              {location
                ? location.label
                : "Not set yet — use your current location or type your city below"}
            </span>
          </div>

          {/* Two Location Options: Browser Geolocation + Manual Entry */}
          <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
            {/* Option 1: Use Current Location */}
            <div className="lg:col-span-4">
              <button
                type="button"
                disabled={isLocatingGps}
                onClick={handleUseCurrentLocation}
                className="w-full inline-flex items-center justify-center gap-2.5 rounded-xl bg-teal-700 px-5 py-3.5 text-sm sm:text-base font-semibold text-white hover:bg-teal-800 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
              >
                {isLocatingGps ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Checking Location...
                  </>
                ) : (
                  <>
                    <Navigation className="h-4 w-4" />
                    Use My Current Location
                  </>
                )}
              </button>
            </div>

            {/* Option 2: Manual City or Locality Entry */}
            <div className="lg:col-span-8">
              <form
                onSubmit={handleManualLocationSubmit}
                className="flex flex-col sm:flex-row gap-2.5"
              >
                <div className="relative flex-1">
                  <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    ref={locationInputRef}
                    type="text"
                    value={locationInput}
                    onChange={(e) => {
                      setLocationInput(e.target.value);
                      if (locationNotice) setLocationNotice(null);
                    }}
                    placeholder="Or enter your city or locality manually (e.g., Rohini Delhi, Indiranagar Bengaluru)"
                    aria-label="Enter your city or locality manually"
                    maxLength={120}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-9 py-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
                  />
                  {locationInput && (
                    <button
                      type="button"
                      onClick={() => {
                        setLocationInput("");
                        setLocation(null);
                        setLocationNotice(null);
                      }}
                      aria-label="Clear location"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Check className="h-4 w-4 text-teal-700" />
                  Set Location
                </button>
              </form>

              {locationNotice && (
                <p role="status" className="mt-2 text-xs sm:text-sm text-sky-900">
                  {locationNotice}
                </p>
              )}
            </div>
          </div>

          {/* Transparent Privacy & Prototype Note */}
          <div className="mt-5 flex items-start gap-2 text-xs text-slate-500">
            <ShieldCheck className="h-4 w-4 text-teal-700 shrink-0 mt-0.5" />
            <p>
              Your location is used only to personalise everyday tips and local context. Location detection does not fetch live AQI sensor readings in this self-contained prototype, and coordinates are never stored.
            </p>
          </div>
        </section>

        {/* ================================================================= */}
        {/* SECTION 1: AIR QUALITY INFORMATION (DEMO / MANUAL SELECTION)      */}
        {/* ================================================================= */}
        <div className="mt-10 sm:mt-12">
          <AirQualitySection
            locationLabel={activeLocationLabel}
            selectedCategoryId={selectedCategoryId}
            onSelectCategory={handleSelectCategory}
            explanation={explanation}
            isExplaining={isExplaining}
            explanationError={explanationError}
            onRequestExplanation={() =>
              void fetchCategoryExplanation(
                selectedCategoryId,
                activeLocationLabel,
                preferences.language
              )
            }
          />
        </div>

        {/* Clear Separation */}
        <hr className="my-12 sm:my-16 border-slate-200/90" />

        {/* ================================================================= */}
        {/* SECTION 2: AI-POWERED PERSONALISED SUGGESTIONS                    */}
        {/* ================================================================= */}
        <SustainableGuideSection
          locationLabel={activeLocationLabel}
          selectedCategoryId={selectedCategoryId}
          preferences={preferences}
          onPreferencesChange={setPreferences}
          guide={guide}
          isLoading={isLoadingGuide}
          isLoadingMore={isLoadingMoreGuide}
          errorMessage={guideError}
          onGenerateGuide={handleGenerateGuide}
          onLoadMore={handleLoadMoreSuggestions}
        />

        {/* Clear Separation */}
        <hr className="my-12 sm:my-16 border-slate-200/90" />

        {/* ================================================================= */}
        {/* SECTION 3: AI FOLLOW-UP CHAT                                      */}
        {/* ================================================================= */}
        <AssistantChat
          locationLabel={activeLocationLabel}
          selectedCategoryId={selectedCategoryId}
          preferences={preferences}
        />
      </main>

      {/* Clean Minimal Footer */}
      <footer className="mt-16 border-t border-slate-200/80 bg-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-slate-500">
          <p>
            Urban Air Quality Assistant · Self-contained GenAI guidance prototype.
          </p>
          <p>
            Air-quality categories shown are manual demo selections, not live sensor measurements.
          </p>
        </div>
      </footer>
    </div>
  );
}
