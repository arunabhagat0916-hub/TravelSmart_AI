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
- Total budget: USD ${i.budget}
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
  "estimatedBudget": number (USD for the whole trip),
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
- Total budget: USD ${i.budget}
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
      "estimatedExpenses": number (USD for this day, whole group),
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
    const apiKey = Deno.env.get("GEMINI_API_KEY");
    const modelName = Deno.env.get("GEMINI_MODEL") || "gemini-2.0-flash";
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

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: modelName });

    let text: string;
    try {
      const result = await model.generateContent(prompt);
      const candidate = result.response.candidates?.[0];
      text = candidate?.content?.parts?.map((p) => p.text).join("") || "";
    } catch (err: any) {
      const msg = String(err?.message || "");
      if (msg.includes("429") || msg.toLowerCase().includes("quota")) {
        return fail("AI quota exceeded. Please try again in a little while.", 429);
      }
      return fail("Could not reach the AI service. Please try again shortly.", 502);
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
