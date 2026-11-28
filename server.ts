import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const ALLOWED_CATEGORIES: Record<
  string,
  { label: string; illustrativeRange: string; outdoorSafe: boolean }
> = {
  good: { label: "Good", illustrativeRange: "0–50 (Illustrative CPCB scale)", outdoorSafe: true },
  satisfactory: {
    label: "Satisfactory",
    illustrativeRange: "51–100 (Illustrative CPCB scale)",
    outdoorSafe: true,
  },
  moderate: {
    label: "Moderate",
    illustrativeRange: "101–200 (Illustrative CPCB scale)",
    outdoorSafe: false,
  },
  poor: {
    label: "Poor",
    illustrativeRange: "201–300 (Illustrative CPCB scale)",
    outdoorSafe: false,
  },
  very_poor: {
    label: "Very Poor",
    illustrativeRange: "301–400 (Illustrative CPCB scale)",
    outdoorSafe: false,
  },
  severe: {
    label: "Severe",
    illustrativeRange: "401–500 (Illustrative CPCB scale)",
    outdoorSafe: false,
  },
};

interface LifestylePreferences {
  commuteMode?: string;
  travelDistance?: string;
  workMode?: string;
  homeType?: string;
  publicTransitAccess?: string;
  dailyActivities?: string;
  language?: string;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function sanitizeText(value: unknown, maxLen = 200): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLen);
}

function isValidCoordinate(lat: unknown, lng: unknown): lat is number {
  return (
    typeof lat === "number" &&
    typeof lng === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

async function generateWithRetry<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const isRateLimit = message.includes("429") || message.includes("RESOURCE_EXHAUSTED");
    const isTransient =
      isRateLimit ||
      message.includes("503") ||
      message.includes("500") ||
      message.includes("UNAVAILABLE") ||
      message.includes("ECONNRESET");
    if (!isTransient) throw err;
    await new Promise((r) => setTimeout(r, isRateLimit ? 1500 : 800));
    return await fn();
  }
}

const app = express();
app.use(express.json({ limit: "100kb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

// ---------------------------------------------------------------------------
// POST /api/ai/locate-hint - Identify approximate city/region from rounded
// browser geolocation coordinates using Gemini (no external Maps API needed)
// ---------------------------------------------------------------------------
app.post("/api/ai/locate-hint", async (req, res) => {
  const latitude = Number(req.body?.latitude);
  const longitude = Number(req.body?.longitude);

  if (!isValidCoordinate(latitude, longitude)) {
    res.status(400).json({
      code: "INVALID_COORDINATES",
      message: "Invalid location coordinates.",
    });
    return;
  }

  // Round to 2 decimal places (~1.1 km) for privacy
  const roundedLat = Number(latitude.toFixed(2));
  const roundedLng = Number(longitude.toFixed(2));
  const fallbackLabel = `Approximate location (${roundedLat}, ${roundedLng})`;

  const ai = getGeminiClient();
  if (!ai) {
    res.json({
      label: fallbackLabel,
      approximate: true,
    });
    return;
  }

  try {
    const response = await generateWithRetry(() =>
      ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: `What is the nearest well-known city, state/region, and country for coordinates latitude ${roundedLat}, longitude ${roundedLng}? Return only a concise place name like "Indiranagar, Bengaluru, India" or "London, United Kingdom". If unsure, return an empty string.`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              placeName: {
                type: Type.STRING,
                description: "Concise city, region, and country name, or empty string if uncertain.",
              },
            },
            required: ["placeName"],
          },
        },
      })
    );

    const parsed = JSON.parse((response.text || "{}").trim()) as { placeName?: string };
    const placeName = sanitizeText(parsed.placeName, 120);
    res.json({
      label: placeName || fallbackLabel,
      approximate: true,
    });
  } catch {
    res.json({
      label: fallbackLabel,
      approximate: true,
    });
  }
});

// ---------------------------------------------------------------------------
// POST /api/ai/explain-category - Explain manually selected AQI category
// in plain language (never fabricates live AQI numbers or pollutant levels)
// ---------------------------------------------------------------------------
app.post("/api/ai/explain-category", async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      code: "GEMINI_UNAVAILABLE",
      message: "AI explanation service is temporarily unavailable.",
    });
    return;
  }

  const categoryId = sanitizeText(req.body?.categoryId, 30).toLowerCase();
  const category = ALLOWED_CATEGORIES[categoryId];
  if (!category) {
    res.status(400).json({
      code: "INVALID_CATEGORY",
      message: "Please select a valid air-quality category.",
    });
    return;
  }

  const locationName = sanitizeText(req.body?.locationName, 120);
  const language = sanitizeText(req.body?.language, 40) || "English";

  const prompt = `Explain what a manually selected air-quality category means in simple, calm, everyday language for families.
Respond in ${language}.

Manually Selected Air Quality Category (DEMO / MANUAL SELECTION — NOT a live sensor reading):
- Category: ${category.label}
- Illustrative Reference Band: ${category.illustrativeRange}
- User's City/Locality (if entered): ${locationName || "Not specified"}

Strict Rules:
- NEVER claim this is a live or detected reading.
- NEVER invent specific AQI numbers or pollutant concentrations (no made-up PM2.5 or PM10 numbers).
- Avoid scientific jargon; keep every field brief (1–2 friendly sentences).
- Do not make medical diagnoses or use alarming language.
- Ensure outdoorActivityNote strictly discourages outdoor exercise, jogging, cycling, or prolonged outdoor play if the category is Moderate (for sensitive groups) or Poor / Very Poor / Severe (for everyone).
- Ensure indoorVentilationNote strictly matches the selected category (keep windows closed for Poor, Very Poor, and Severe).`;

  try {
    const response = await generateWithRetry(() =>
      ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: prompt,
        config: {
          systemInstruction:
            "You are Urban Air Quality Assistant, a warm, calm, factual environmental guidance assistant for ordinary families. You explain manually selected air-quality categories clearly without ever fabricating live readings or making medical diagnoses.",
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              shortSummary: {
                type: Type.STRING,
                description: "1–2 plain-language sentences describing this air-quality category.",
              },
              everydayImpact: {
                type: Type.STRING,
                description: "What families typically notice outdoors at this level.",
              },
              outdoorActivityNote: {
                type: Type.STRING,
                description: "Practical, safe guidance on outdoor walks, play, and exercise.",
              },
              sensitiveGroupsNote: {
                type: Type.STRING,
                description:
                  "Gentle awareness note for children, older adults, pregnant individuals, or people with breathing sensitivities (no medical diagnosis).",
              },
              indoorVentilationNote: {
                type: Type.STRING,
                description:
                  "Clear guidance on whether to open or keep windows closed at this air-quality level.",
              },
            },
            required: [
              "shortSummary",
              "everydayImpact",
              "outdoorActivityNote",
              "sensitiveGroupsNote",
              "indoorVentilationNote",
            ],
          },
        },
      })
    );

    const parsed = JSON.parse((response.text || "{}").trim());
    res.json(parsed);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    res.status(502).json({
      code: "GEMINI_ERROR",
      message: msg.includes("429")
        ? "The assistant is temporarily busy. Please try again in a moment."
        : "We couldn't load the AI explanation right now. You can still read the category summary above and retry.",
    });
  }
});

// ---------------------------------------------------------------------------
// POST /api/ai/suggestions - Main GenAI Engine: Personalised Suggestions
// in 3 completely separate categories
// ---------------------------------------------------------------------------
app.post("/api/ai/suggestions", async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      code: "GEMINI_UNAVAILABLE",
      message:
        "We couldn't generate suggestions right now because the Gemini service is temporarily unavailable.",
    });
    return;
  }

  const categoryId = sanitizeText(req.body?.categoryId, 30).toLowerCase();
  const category = ALLOWED_CATEGORIES[categoryId];
  if (!category) {
    res.status(400).json({
      code: "INVALID_CATEGORY",
      message: "Please select an air-quality category before generating suggestions.",
    });
    return;
  }

  const locationName = sanitizeText(req.body?.locationName, 140);
  const preferences = (req.body?.preferences || {}) as LifestylePreferences;
  const batchNumber = Math.max(1, Math.min(6, Number(req.body?.batchNumber) || 1));
  const isRegenerate = Boolean(req.body?.regenerate);
  const existingTitles = Array.isArray(req.body?.existingTitles)
    ? (req.body.existingTitles as unknown[])
        .filter((t): t is string => typeof t === "string")
        .slice(0, 30)
        .map((t) => t.slice(0, 100))
    : [];

  const language = sanitizeText(preferences.language, 40) || "English";

  const prefSummary = {
    commuteMode: sanitizeText(preferences.commuteMode, 80) || "Not specified",
    travelDistance: sanitizeText(preferences.travelDistance, 80) || "Not specified",
    workMode: sanitizeText(preferences.workMode, 80) || "Not specified",
    homeType: sanitizeText(preferences.homeType, 80) || "Not specified",
    publicTransitAccess: sanitizeText(preferences.publicTransitAccess, 80) || "Not specified",
    dailyActivities: sanitizeText(preferences.dailyActivities, 140) || "Not specified",
  };

  const avoidDuplicatesPrompt =
    existingTitles.length > 0
      ? `\nGenerate fresh, distinct ideas. DO NOT repeat or closely duplicate any of these titles:\n- ${existingTitles.join("\n- ")}`
      : "";

  const safetyDirective = category.outdoorSafe
    ? `The selected outdoor air-quality category is "${category.label}" (generally acceptable outdoor air). Safe short walks, cycling where local roads permit, and natural cross-ventilation during quieter traffic hours are appropriate.`
    : `CRITICAL SAFETY RULE: The manually selected outdoor air-quality category is "${category.label}" (unhealthy or elevated outdoor pollution).
- NEVER recommend outdoor exercise, jogging, cycling, or long outdoor walks!
- Instead, recommend enclosed lower-emission transit, carpooling, combining errands into fewer trips, or shifting non-essential outdoor activities indoors.
- For Indoor Air Quality Improvements, NEVER advise opening windows during polluted conditions — advise keeping windows/doors closed, reducing indoor smoke/dust, and using HEPA air filtration or exhaust fans properly.`;

  const prompt = `Generate "Your Sustainable Daily Guide" with 2 practical, tailored suggestions in EACH of three completely separate categories.
Respond in ${language}.

CONTEXT (DEMO / MANUAL SELECTION — NO LIVE AQI SENSOR CONNECTED):
- User's City or Locality: ${locationName || "Not specified (provide practical urban family guidance)"}
- Manually Selected Air-Quality Category: ${category.label} (${category.illustrativeRange})
- Request type: ${isRegenerate ? "Fresh regeneration — offer a different angle from previous tips" : `Batch ${batchNumber}`}

USER LIFESTYLE & DAILY ACTIVITIES (optional):
- Daily transportation method: ${prefSummary.commuteMode}
- Approximate daily travel distance: ${prefSummary.travelDistance}
- Work or study pattern: ${prefSummary.workMode}
- Home type: ${prefSummary.homeType}
- Public transport access: ${prefSummary.publicTransitAccess}
- Indoor and outdoor activities: ${prefSummary.dailyActivities}
${avoidDuplicatesPrompt}

${safetyDirective}

STRICT REQUIREMENTS:
1. Keep the three categories completely separate and distinct:
   - lowEmissionRoutines: Practical everyday actions that reduce the user's own contribution to air pollution (e.g., public transport, carpooling, avoiding idling, combining errands, cutting unnecessary electricity use, sustainable daily habits).
   - indoorAirQualityTips: Practical home/indoor improvements (e.g., suitable HEPA air purifiers, avoiding indoor smoke/incense/waste burning, wet dusting, filter maintenance, and ventilation choices matched to the selected outdoor air category).
   - sustainableAlternatives: Locally practical, lower-impact alternatives suited to ${locationName || "an urban neighbourhood"} (e.g., local public transport options, reusable bags/containers, energy-efficient appliances/LEDs, responsible waste segregation, shared mobility).
2. Tailor specifically to ${locationName || "everyday urban living"}, the selected "${category.label}" condition, and the user's transportation, home type, and daily activities. Avoid generic boilerplate.
3. For EVERY suggestion, explicitly provide:
   - title: Clear 4–9 word action headline.
   - impactType: MUST be exactly one of:
     * "Reduces Pollution Emissions"
     * "Protects Against Existing Pollution"
     * "Improves Indoor Air Quality"
   - whatToDo: Clear description of what the user should do.
   - whyRecommended: Why it is useful for their location, selected air-quality category, and lifestyle.
   - howItHelps: Clearly explain whether it reduces pollution emissions OR protects them from existing pollution / improves indoor air. NEVER invent unsupported numerical emission savings or percentage claims. NEVER promise an individual action will immediately fix city-wide air quality.
   - practicalStep: One simple, concrete step to start today.
4. NEVER fabricate live AQI numbers or pollutant concentrations. In contextNote, clearly mention that these suggestions are tailored to the manually selected "${category.label}" category${locationName ? ` in ${locationName}` : ""} rather than a live sensor reading.`;

  const suggestionItemSchema = {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING },
      impactType: {
        type: Type.STRING,
        description:
          'Exactly one of: "Reduces Pollution Emissions", "Protects Against Existing Pollution", or "Improves Indoor Air Quality".',
      },
      whatToDo: { type: Type.STRING },
      whyRecommended: { type: Type.STRING },
      howItHelps: { type: Type.STRING },
      practicalStep: { type: Type.STRING },
    },
    required: ["title", "impactType", "whatToDo", "whyRecommended", "howItHelps", "practicalStep"],
  };

  try {
    const response = await generateWithRetry(() =>
      ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: prompt,
        config: {
          systemInstruction:
            "You are Urban Air Quality Assistant, a helpful, plain-language environmental guidance assistant for families. Generate location-aware, practical suggestions without ever fabricating live AQI readings, pollutant measurements, or unsupported emission-reduction percentages.",
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              contextNote: {
                type: Type.STRING,
                description:
                  "One clear sentence noting that this guide is personalised for the manually selected air-quality category and entered location/preferences (not live monitoring).",
              },
              lowEmissionRoutines: {
                type: Type.ARRAY,
                items: suggestionItemSchema,
              },
              indoorAirQualityTips: {
                type: Type.ARRAY,
                items: suggestionItemSchema,
              },
              sustainableAlternatives: {
                type: Type.ARRAY,
                items: suggestionItemSchema,
              },
            },
            required: [
              "contextNote",
              "lowEmissionRoutines",
              "indoorAirQualityTips",
              "sustainableAlternatives",
            ],
          },
        },
      })
    );

    const parsed = JSON.parse((response.text || "{}").trim());
    res.json(parsed);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    res.status(502).json({
      code: "GEMINI_ERROR",
      message: msg.includes("429")
        ? "Our suggestion assistant is temporarily busy. Please try again in a moment."
        : "We couldn't generate personalised suggestions right now. Please click Retry to try again.",
    });
  }
});

// ---------------------------------------------------------------------------
// POST /api/ai/chat - Follow-up Q&A grounded in manual selection & location
// ---------------------------------------------------------------------------
app.post("/api/ai/chat", async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      code: "GEMINI_UNAVAILABLE",
      message: "The assistant chat is temporarily unavailable.",
    });
    return;
  }

  const message = sanitizeText(req.body?.message, 600);
  if (!message) {
    res.status(400).json({
      code: "EMPTY_MESSAGE",
      message: "Please enter a question to ask the assistant.",
    });
    return;
  }

  const locationName = sanitizeText(req.body?.locationName, 140);
  const categoryId = sanitizeText(req.body?.categoryId, 30).toLowerCase();
  const category = ALLOWED_CATEGORIES[categoryId] || null;
  const preferences = (req.body?.preferences || {}) as LifestylePreferences;
  const language = sanitizeText(preferences.language, 40) || "English";

  const rawHistory = Array.isArray(req.body?.history) ? req.body.history : [];
  const safeHistory = rawHistory
    .slice(-8)
    .filter(
      (m: unknown): m is { role: "user" | "assistant"; text: string } =>
        Boolean(m) &&
        typeof m === "object" &&
        ((m as { role?: string }).role === "user" || (m as { role?: string }).role === "assistant") &&
        typeof (m as { text?: string }).text === "string"
    )
    .map((m: { role: "user" | "assistant"; text: string }) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.text.slice(0, 800) }],
    }));

  const systemInstruction = `You are Urban Air Quality Assistant, a warm, calm, factual environmental guidance assistant for ordinary families.
Respond in ${language}.

PROTOTYPE CONTEXT (NO LIVE AQI MONITORING CONNECTED):
- Live air-quality detection is unavailable in this prototype.
- User's entered city/locality: ${locationName || "Not specified"}
- User's manually selected air-quality category (DEMO / MANUAL SELECTION): ${
    category ? `${category.label} (${category.illustrativeRange})` : "Not selected"
  }
- User's optional lifestyle preferences: ${JSON.stringify(preferences)}

STRICT RULES:
- If the user asks for today's actual live AQI number or real-time pollutant level, transparently explain that live air-quality monitoring is unavailable in this prototype and NEVER guess or fabricate a live reading.
- Answer practical questions clearly in 3–6 short, friendly sentences (or brief bullet points).
- Avoid complex scientific jargon; explain terms simply if asked.
- Never recommend outdoor exercise, jogging, or cycling when the manually selected category is Poor, Very Poor, or Severe.
- Clearly distinguish between reducing personal emissions and protecting oneself from existing pollution.
- Never invent unsupported numerical emission-saving percentages.
- Never make medical diagnoses; advise consulting a qualified doctor for health symptoms.`;

  try {
    const response = await generateWithRetry(() =>
      ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: [
          ...safeHistory,
          { role: "user", parts: [{ text: message }] },
        ],
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      })
    );

    const reply = (response.text || "").trim();
    if (!reply) {
      throw new Error("Empty model response");
    }
    res.json({ reply });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    res.status(502).json({
      code: "GEMINI_ERROR",
      message: msg.includes("429")
        ? "The assistant is temporarily busy. Please try again in a moment."
        : "Sorry, I couldn't answer that right now. Please try asking again.",
    });
  }
});

// ---------------------------------------------------------------------------
// Frontend serving: Vite middleware in DEV_MODE, static dist/ in production
// ---------------------------------------------------------------------------
async function startServer() {
  const isDev = process.env.DEV_MODE === "true" || process.env.NODE_ENV === "development";

  if (isDev) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distDir, "index.html"));
      });
    } else {
      const { createServer: createViteServer } = await import("vite");
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: "spa",
      });
      app.use(vite.middlewares);
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Urban Air Quality Assistant running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
