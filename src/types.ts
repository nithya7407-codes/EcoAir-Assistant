export type AqiCategoryId =
  | "good"
  | "satisfactory"
  | "moderate"
  | "poor"
  | "very_poor"
  | "severe";

export interface LocationContext {
  label: string;
  source: "manual" | "geolocation";
  note?: string;
}

export interface CategoryExplanation {
  shortSummary: string;
  everydayImpact: string;
  outdoorActivityNote: string;
  sensitiveGroupsNote: string;
  indoorVentilationNote: string;
}

export interface LifestylePreferences {
  commuteMode: string;
  travelDistance: string;
  workMode: string;
  homeType: string;
  publicTransitAccess: string;
  dailyActivities: string;
  language: string;
}

export interface SuggestionItem {
  title: string;
  impactType:
    | "Reduces Pollution Emissions"
    | "Protects Against Existing Pollution"
    | "Improves Indoor Air Quality"
    | string;
  whatToDo: string;
  whyRecommended: string;
  howItHelps: string;
  practicalStep: string;
}

export interface SustainableGuideData {
  contextNote: string;
  lowEmissionRoutines: SuggestionItem[];
  indoorAirQualityTips: SuggestionItem[];
  sustainableAlternatives: SuggestionItem[];
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
}
