import type { ItineraryInput, RecommendationInput } from '../lib/types';

const functionUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-generate`;

async function callAi(body: RecommendationInput | ItineraryInput): Promise<unknown> {
  const response = await fetch(functionUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
    },
    body: JSON.stringify(body),
  });

  let payload: { data?: unknown; error?: string } | null = null;
  try {
    payload = await response.json();
  } catch {
    throw new Error('The AI service returned an unexpected response. Please try again.');
  }

  if (!response.ok) {
    throw new Error(payload?.error || `Request failed (${response.status}).`);
  }
  if (!payload || payload.data === undefined) {
    throw new Error('The AI returned an unreadable response. Please try again.');
  }
  return payload.data;
}

export async function fetchRecommendations(
  input: RecommendationInput
): Promise<import('../lib/types').DestinationRecommendation[]> {
  const data = await callAi(input);
  if (!Array.isArray(data)) {
    throw new Error('The AI returned an unreadable response. Please try again.');
  }
  return data as import('../lib/types').DestinationRecommendation[];
}

export async function fetchItinerary(
  input: ItineraryInput
): Promise<import('../lib/types').ItineraryContent> {
  const data = await callAi(input);
  const obj = data as { summary?: unknown; days?: unknown };
  if (!obj || !Array.isArray(obj.days) || obj.days.length === 0) {
    throw new Error('The AI returned an incomplete itinerary. Please try again.');
  }
  return data as import('../lib/types').ItineraryContent;
}
