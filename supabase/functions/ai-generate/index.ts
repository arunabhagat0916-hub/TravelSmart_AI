import { GoogleGenerativeAI } from "npm:@google/generative-ai@0.21.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, X-Client-Info, Apikey",
};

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

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const rawKey = Deno.env.get("GEMINI_API_KEY");
    // Trim whitespace, quotes and invisible characters that often come with copy-paste
    const apiKey = rawKey?.replace(/[\s"'\u00A0\u200B-\u200D\uFEFF]/g, "");
    const configuredModel = Deno.env.get("GEMINI_MODEL")?.trim();
    // Configured model first, then known-good fallbacks
    const models = [
      ...(configuredModel ? [configuredModel] : []),
      "gemini-2.0-flash",
      "gemini-1.5-flash",
      "gemini-1.5-flash-8b",
    ].filter((m, i, arr) => arr.indexOf(m) === i);
    if (!apiKey) {
      return fail(
        "AI service is not configured yet (missing API key). Please add the GEMINI_API_KEY secret and try again.",
        503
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

    let text: string;
    try {
      let lastError = "";
      for (const modelName of models) {
        try {
          const genAI = new GoogleGenerativeAI(apiKey);
          const model = genAI.getGenerativeModel({ model: modelName });
          const result = await model.generateContent(prompt);
          const candidate = result.response.candidates?.[0];
          text = candidate?.content?.parts?.map((p) => p.text).join("") || "";
          lastError = "";
          break;
        } catch (err: any) {
          lastError = String(err?.message || "");
          console.error(`[ai-generate] model ${modelName} failed: ${lastError.slice(0, 400)}`);
          continue;
        }
      }
      if (lastError) throw new Error(lastError);
    } catch (err: any) {
      const msg = String(err?.message || "");
      if (msg.includes("429") || msg.toLowerCase().includes("quota")) {
        return fail("AI quota exceeded. Please try again in a little while.", 429);
      }
      if (
        msg.includes("API key") || msg.includes("API_KEY") ||
        msg.includes("401") || msg.includes("403") ||
        msg.includes("PERMISSION_DENIED") || msg.includes("invalid")
      ) {
        console.error(`[ai-generate] key rejected after all models. Last error: ${msg.slice(0, 400)}`);
        return fail(
          "Google rejected the saved API key. Please create a fresh Gemini API key at aistudio.google.com/apikey and update the GEMINI_API_KEY secret.",
          502
        );
      }
      return fail(`Could not reach the AI service: ${msg.slice(0, 300)}`, 502);
    }

    if (!text.trim()) {
      return fail("The AI returned an empty response. Please try again.", 502);
    }

    const cleaned = text.replace(/```json|```/g, "").trim();
    let parsed: unknown;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      return fail("The AI returned an unreadable response. Please try again.", 502);
    }

    return jsonBody({ data: parsed });
  } catch (_err) {
    return fail("Unexpected server error. Please try again.", 500);
  }
});
