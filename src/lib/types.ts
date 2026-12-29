export interface Destination {
  id: string;
  name: string;
  location: string;
  description: string;
  image_url: string | null;
  category: string;
  estimated_budget: number;
  best_season: string | null;
  attractions: string[];
  interests: string[];
  lat: number;
  lng: number;
  is_international: boolean;
  popularity: number;
}

export interface Trip {
  id: string;
  user_id: string;
  starting_location: string;
  destination: string;
  start_date: string;
  duration: number;
  travellers: number;
  budget: number;
  preferences: string;
  status: string;
  created_at: string;
}

export interface ItineraryDay {
  day: number;
  title: string;
  morning: string;
  afternoon: string;
  evening: string;
  attractions: string[];
  food: string[];
  estimatedExpenses: number;
  tips: string[];
}

export interface ItineraryContent {
  summary: string;
  days: ItineraryDay[];
}

export interface Itinerary {
  id: string;
  trip_id: string;
  content: ItineraryContent;
  created_at: string;
}

export interface DestinationRecommendation {
  name: string;
  description: string;
  bestTime: string;
  attractions: string[];
  activities: string[];
  estimatedBudget: number;
  tips: string[];
}

export type TravelType = 'leisure' | 'adventure' | 'cultural' | 'romantic' | 'family';

export interface RecommendationInput {
  mode: 'recommendations';
  travelType: TravelType;
  startingCity: string;
  budget: number;
  days: number;
  weather: string;
  interests: string[];
}

export interface ItineraryInput {
  mode: 'itinerary';
  startingLocation: string;
  destination: string;
  startDate: string;
  days: number;
  travellers: number;
  budget: number;
  preferences: string;
}

export type BudgetKey =
  | 'transportation'
  | 'accommodation'
  | 'food'
  | 'sightseeing'
  | 'localTransport'
  | 'other';

export interface BudgetBreakdown {
  transportation: number;
  accommodation: number;
  food: number;
  sightseeing: number;
  localTransport: number;
  other: number;
}
