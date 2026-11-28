import type { AqiCategoryId } from "../types";

export interface AqiCategoryOption {
  id: AqiCategoryId;
  label: string;
  illustrativeRange: string;
  shortDescription: string;
  outdoorSafe: boolean;
  ventilationHint: string;
  barClass: string;
  textClass: string;
  activeBgClass: string;
  activeBorderClass: string;
}

/**
 * Illustrative Indian CPCB air-quality categories for manual/demo exploration.
 * These are reference ranges only (DEMO DATA) — never live sensor readings.
 */
export const AQI_CATEGORIES: AqiCategoryOption[] = [
  {
    id: "good",
    label: "Good",
    illustrativeRange: "0–50",
    shortDescription:
      "Air feels fresh and clean with minimal impact on everyday outdoor activities for most people.",
    outdoorSafe: true,
    ventilationHint: "Generally suitable for opening windows to bring in fresh air.",
    barClass: "bg-emerald-700",
    textClass: "text-emerald-800",
    activeBgClass: "bg-emerald-50/80",
    activeBorderClass: "border-emerald-300",
  },
  {
    id: "satisfactory",
    label: "Satisfactory",
    illustrativeRange: "51–100",
    shortDescription:
      "Air quality is acceptable for most families, though unusually sensitive individuals may notice minor irritation.",
    outdoorSafe: true,
    ventilationHint: "Natural ventilation is usually fine during quieter, low-traffic hours.",
    barClass: "bg-lime-700",
    textClass: "text-lime-800",
    activeBgClass: "bg-lime-50/80",
    activeBorderClass: "border-lime-300",
  },
  {
    id: "moderate",
    label: "Moderate",
    illustrativeRange: "101–200",
    shortDescription:
      "Noticeable haze or urban dust may cause breathing discomfort for children, older adults, or people with asthma or heart conditions.",
    outdoorSafe: false,
    ventilationHint: "Ventilate briefly only during cleaner hours and keep windows shut near busy roads.",
    barClass: "bg-amber-600",
    textClass: "text-amber-800",
    activeBgClass: "bg-amber-50/80",
    activeBorderClass: "border-amber-300",
  },
  {
    id: "poor",
    label: "Poor",
    illustrativeRange: "201–300",
    shortDescription:
      "Unhealthy outdoor air that can cause breathing discomfort to most people during prolonged time outside.",
    outdoorSafe: false,
    ventilationHint: "Keep windows and doors mostly closed to limit outdoor smoke and dust entering your home.",
    barClass: "bg-orange-700",
    textClass: "text-orange-800",
    activeBgClass: "bg-orange-50/80",
    activeBorderClass: "border-orange-300",
  },
  {
    id: "very_poor",
    label: "Very Poor",
    illustrativeRange: "301–400",
    shortDescription:
      "Heavy urban pollution or dense winter smog that can irritate lungs and throat even during shorter outdoor stays.",
    outdoorSafe: false,
    ventilationHint: "Keep windows tightly shut, avoid indoor smoke sources, and run HEPA air filtration if available.",
    barClass: "bg-red-700",
    textClass: "text-red-800",
    activeBgClass: "bg-red-50/80",
    activeBorderClass: "border-red-300",
  },
  {
    id: "severe",
    label: "Severe",
    illustrativeRange: "401–500",
    shortDescription:
      "Serious air pollution episode affecting healthy people and severely impacting children, older adults, and sensitive groups.",
    outdoorSafe: false,
    ventilationHint: "Stay indoors as much as possible, seal drafts, keep windows closed, and focus on clean indoor air.",
    barClass: "bg-rose-950",
    textClass: "text-rose-950",
    activeBgClass: "bg-rose-50/80",
    activeBorderClass: "border-rose-300",
  },
];

export function getCategoryById(id: AqiCategoryId): AqiCategoryOption {
  return AQI_CATEGORIES.find((c) => c.id === id) || AQI_CATEGORIES[2];
}
