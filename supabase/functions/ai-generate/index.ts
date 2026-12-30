const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, X-Client-Info, Apikey",
};

const API_BASE = "https://generativelanguage.googleapis.com/v1beta";

type TravelType = "leisure" | "adventure" | "cultural" | "romantic" | "family";

interface RecommendationInput {
  mode: "recommendations";
  travelType: TravelType;
  startingCity: string;
  budget: number;
  days: number;
  weather: string;
  interests: string[];
}

interface ItineraryInput {
  mode: "itinerary";
  startingLocation: string;
  destination: string;
  startDate: string;
  days: number;
  travellers: number;
  budget: number;
  preferences: string;
}

type AiInput = RecommendationInput | ItineraryInput;

function jsonBody(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function fail(message: string, status: number) {
  return jsonBody({ error: message }, status);
}

function validate(input: any): input is AiInput {
  if (!input || typeof input !== "object") return false;
  if (input.mode === "recommendations") {
    return (
      typeof input.startingCity === "string" && input.startingCity.trim() &&
      typeof input.budget === "number" && input.budget > 0 &&
      typeof input.days === "number" && input.days > 0 && input.days <= 30
    );
  }
  if (input.mode === "itinerary") {
    return (
      typeof input.startingLocation === "string" && input.startingLocation.trim() &&
      typeof input.destination === "string" && input.destination.trim() &&
      typeof input.startDate === "string" && input.startDate.trim() &&
      typeof input.days === "number" && input.days > 0 && input.days <= 30 &&
      typeof input.travellers === "number" && input.travellers > 0
    );
  }
  return false;
}

function recommendationPrompt(i: RecommendationInput) {
  return `You are a travel expert. Based on the traveller profile below, recommend 3 destinations.

Traveller profile:
- Preferred travel type: ${i.travelType}
- Starting city: ${i.startingCity}
- Total budget: INR ${i.budget} (Indian Rupees)
- Number of days: ${i.days}
- Preferred weather: ${i.weather}
- Interests: ${i.interests.join(", ") || "none specified"}

Respond with ONLY a JSON array (no markdown fences) of exactly 3 objects, each shaped:
{
  "name": string,
  "description": string,
  "bestTime": string,
  "attractions": string[3-5],
  "activities": string[3-5],
  "estimatedBudget": number (INR for the whole trip, Indian Rupees),
  "tips": string[2-3]
}`;
}

function itineraryPrompt(i: ItineraryInput) {
  return `You are an expert travel planner. Create a detailed day-by-day itinerary.

Trip details:
- Starting location: ${i.startingLocation}
- Destination: ${i.destination}
- Start date: ${i.startDate}
- Number of days: ${i.days}
- Number of travellers: ${i.travellers}
- Total budget: INR ${i.budget} (Indian Rupees)
- Preferences: ${i.preferences || "not specified"}

Respond with ONLY a JSON object (no markdown fences) shaped:
{
  "summary": string (2-3 sentence trip overview),
  "days": [
    {
      "day": number,
      "title": string,
      "morning": string,
      "afternoon": string,
      "evening": string,
      "attractions": string[2-4],
      "food": string[2-3],
      "estimatedExpenses": number (INR for this day, whole group, Indian Rupees),
      "tips": string[1-3]
    }
  ]
}
Include exactly ${i.days} day entries.`;
}

function cleanKey(raw: string | undefined): string {
  return (raw || "").replace(/[\s"'\u00A0\u200B-\u200D\uFEFF]/g, "");
}

interface GoogleApiError {
  status?: number;
  message?: string;
}

async function callGemini(
  apiKey: string,
  modelName: string,
  prompt: string
): Promise<string> {
  const res = await fetch(`${API_BASE}/models/${modelName}:generateContent`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.7, maxOutputTokens: 8192 },
    }),
  });

  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const body = await res.json() as GoogleApiError;
      detail = body?.error?.message || detail;
    } catch {
      // keep default detail
    }
    throw new Error(`${detail} (status ${res.status})`);
  }

  const data = await res.json();
  const parts = data?.candidates?.[0]?.content?.parts;
  return (Array.isArray(parts) ? parts.map((p: any) => p?.text || "").join("") : "");
}

/**
 * Verify the key and discover which Gemini models it can actually use.
 * Returns { ok: true, models } or { ok: false, reason }.
 */
async function resolveModels(
  apiKey: string,
  configuredModel?: string
): Promise<{ ok: true; models: string[] } | { ok: false; reason: string }> {
  try {
    const res = await fetch(`${API_BASE}/models`, {
      headers: { "x-goog-api-key": apiKey },
    });
    if (!res.ok) {
      let detail = `HTTP ${res.status}`;
      try {
        const body = await res.json() as GoogleApiError;
        detail = body?.error?.message || detail;
      } catch {
        // keep default
      }
      return { ok: false, reason: `${detail} (status ${res.status})` };
    }
    const data = await res.json();
    const usable: string[] = (data?.models || [])
      .filter((m: any) =>
        Array.isArray(m?.supportedGenerationMethods) &&
        m.supportedGenerationMethods.includes("generateContent")
      )
      .map((m: any) => String(m.name || "").replace(/^models\//, ""));

    if (usable.length === 0) return { ok: false, reason: "No Gemini models available for this key." };

    // Prefer flash models (fast, generous free tier); keep configured model first if usable
    const preferred = [
      ...(configuredModel ? [configuredModel] : []),
      ...usable.filter((m) => m.includes("flash") && !m.includes("8b")).sort().reverse(),
      ...usable.filter((m) => m.includes("8b")),
      ...usable,
    ];
    return { ok: true, models: preferred.filter((m, i, a) => a.indexOf(m) === i) };
  } catch (err: any) {
    return { ok: false, reason: String(err?.message || "network error") };
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const apiKey = cleanKey(Deno.env.get("GEMINI_API_KEY"));
    const configuredModel = cleanKey(Deno.env.get("GEMINI_MODEL")) || undefined;

    if (!apiKey) {
      return fail(
        "AI service is not configured yet (missing API key). Please add the GEMINI_API_KEY secret and try again.",
        503
      );
    }
    if (!apiKey.startsWith("AIza")) {
      console.error("[ai-generate] key format check failed: key does not start with AIza");
      return fail(
        "The saved GEMINI_API_KEY doesn't look like a Gemini API key (it should start with 'AIza'). Create one at aistudio.google.com/apikey and update the secret.",
        502
      );
    }

    let input: AiInput;
    try {
      const body = await req.json();
      if (!validate(body)) {
        return fail("Please fill in all required fields with valid values.", 400);
      }
      input = body;
    } catch {
      return fail("Invalid request body.", 400);
    }

    const prompt = input.mode === "recommendations"
      ? recommendationPrompt(input)
      : itineraryPrompt(input);

    const resolved = await resolveModels(apiKey, configuredModel);
    if (!resolved.ok) {
      console.error(`[ai-generate] key/model resolution failed: ${resolved.reason}`);
      if (resolved.reason.includes("401") || resolved.reason.includes("403") ||
          resolved.reason.toLowerCase().includes("api key")) {
        return fail(
          "Google rejected the saved API key. Create a fresh Gemini API key at aistudio.google.com/apikey and update the GEMINI_API_KEY secret.",
          502
        );
      }
      if (resolved.reason.includes("429")) {
        return fail("AI quota exceeded. Please try again in a little while.", 429);
      }
      return fail(`Could not reach the AI service: ${resolved.reason.slice(0, 300)}`, 502);
    }

    let text = "";
    let lastError = "";
    for (const modelName of resolved.models.slice(0, 4)) {
      try {
        text = await callGemini(apiKey, modelName, prompt);
        lastError = "";
        break;
      } catch (err: any) {
        lastError = String(err?.message || "");
        console.error(`[ai-generate] model ${modelName} failed: ${lastError.slice(0, 400)}`);
      }
    }

    if (!text.trim()) {
      const msg = lastError || "empty response";
      if (msg.includes("429") || msg.toLowerCase().includes("quota") || msg.toLowerCase().includes("exceeded")) {
        return fail("AI quota exceeded. Please try again in a little while.", 429);
      }
      if (msg.includes("status 401") || msg.includes("status 403") ||
          msg.toLowerCase().includes("api key") || msg.toLowerCase().includes("permission")) {
        return fail(
          "Google rejected the saved API key. Create a fresh Gemini API key at aistudio.google.com/apikey and update the GEMINI_API_KEY secret.",
          502
        );
      }
      return fail(`Could not reach the AI service: ${msg.slice(0, 300)}`, 502);
    }

    const cleaned = text.replace(/```json|```/g, "").trim();
    let parsed: unknown;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      return fail("The AI returned an unreadable response. Please try again.", 502);
    }

    return jsonBody({ data: parsed });
  } catch (err: any) {
    console.error(`[ai-generate] unexpected error: ${String(err?.message || err).slice(0, 400)}`);
    return fail("Unexpected server error. Please try again.", 500);
  }
});
