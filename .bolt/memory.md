# Project memory

## Product intent & audience

- TravelSmart AI: AI-powered travel planning web app — destination recommendations, AI day-by-day itineraries, budget estimation, interactive maps, travel analytics, saved trips.
- Audience: leisure travelers, incl. Indian and international destination focus.

## Brand personality & voice

- Modern, professional, travel-inspired; helpful and clear; estimates labeled as such (budget figures are approximations).

## Visual design & UX direction

- Responsive Bootstrap 5-style UI (built as React + Vite due to environment constraints; user originally requested Flask, which this environment can't host).
- Pages: Home (hero, search, popular destinations, featured experiences), AI Trip Planner, AI Recommendations, Explore Destinations (18 seeded destinations, real photos, search + 4 filters, Leaflet/OpenStreetMap map), Budget Estimator (6 expense categories, Chart.js doughnut, per-person/per-day totals, budget status), Travel Analytics, Auth (register/login/logout), My Trips.
- Trip planner inputs: start point, destination, dates, days, travellers, budget, preferences; output is morning/afternoon/evening itinerary with attractions, local food, expenses, tips; supports regenerate and save.
- All buttons/forms/links functional; validation and error handling required (incl. AI service errors: missing key, quota, bad responses).
- Known open fix: travel style selector should affect budget breakdown (was being wired at last pass).

## Decisions, constraints & rationale

- Implemented as Vite + React web app (not Flask/SQLite) because environment runs browser previews only; data in hosted Supabase DB; AI calls server-side.
- Gemini API key stored server-side as `GEMINI_API_KEY` secret (never in browser); optional `GEMINI_MODEL` env var. Never commit or hardcode keys.
- Analytics derived from user's saved trips (real data, not mock).
- Auth-protected: saved itineraries private to owning user.

## Open questions & assumptions

- Whether user needs a true Flask/SQLite deployment elsewhere (current build deviates from original stack request).
- Gemini model choice and quota expectations unconfirmed.
- Travel style → budget breakdown behavior needs user confirmation once fixed.