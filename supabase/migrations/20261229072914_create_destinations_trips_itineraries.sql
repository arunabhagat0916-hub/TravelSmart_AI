/*
# TravelSmart AI core schema: destinations, trips, itineraries

1. Plain-English summary
   Creates the data foundation for the TravelSmart AI travel planning app:
   a shared catalog of destinations anyone can browse, plus per-user trips
   and their AI-generated itineraries that only the owner can see.

2. New Tables
   - `destinations` — the browsable catalog of destinations.
     - `id` (uuid, primary key)
     - `name` (text, not null, unique with location)
     - `location` (text, not null) — country/region label
     - `description` (text, not null)
     - `image_url` (text)
     - `category` (text, not null) — e.g. Beach, Heritage, Adventure
     - `estimated_budget` (numeric, not null) — rough per-day estimate in USD
     - `best_season` (text)
     - `attractions` (text array)
     - `interests` (text array) — for filtering (adventure, nature, beaches...)
     - `lat` / `lng` (numeric) — map coordinates
     - `is_international` (boolean) — India vs international
     - `popularity` (integer, default 0) — used for "most explored" stats
   - `trips` — a saved trip plan belonging to one signed-in user.
     - `id` (uuid, primary key)
     - `user_id` (uuid, not null, defaults to the authenticated user)
     - `starting_location`, `destination`, `start_date`, `duration`,
       `travellers`, `budget`, `preferences` — trip inputs
     - `status` (text, default 'planned')
     - `created_at` (timestamp)
   - `itineraries` — AI-generated day-by-day plan for a trip.
     - `id` (uuid, primary key)
     - `trip_id` (uuid, references trips, cascade delete)
     - `content` (jsonb) — structured itinerary
     - `created_at` (timestamp)

3. Modified Tables
   - None.

4. Security
   - RLS enabled on all three tables.
   - `destinations`: public read (anon + authenticated), no public writes.
   - `trips` / `itineraries`: authenticated owners only, all CRUD scoped
     with `auth.uid()`; itineraries scoped through the parent trip.
   - Explicit GRANTs to the roles the app uses; `service_role` granted so
     edge functions can read destinations and manage trips when asked.

5. Important Notes
   - `user_id` defaults to `auth.uid()` so client inserts omit it safely.
   - No destructive operations; safe to re-run.
*/

CREATE TABLE IF NOT EXISTS destinations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  location text NOT NULL,
  description text NOT NULL,
  image_url text,
  category text NOT NULL,
  estimated_budget numeric NOT NULL,
  best_season text,
  attractions text[] NOT NULL DEFAULT '{}',
  interests text[] NOT NULL DEFAULT '{}',
  lat numeric NOT NULL,
  lng numeric NOT NULL,
  is_international boolean NOT NULL DEFAULT false,
  popularity integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (name, location)
);

CREATE TABLE IF NOT EXISTS trips (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  starting_location text NOT NULL,
  destination text NOT NULL,
  start_date date NOT NULL,
  duration integer NOT NULL,
  travellers integer NOT NULL DEFAULT 1,
  budget numeric NOT NULL,
  preferences text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'planned',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS itineraries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id uuid NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  content jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_trips_user ON trips(user_id);
CREATE INDEX IF NOT EXISTS idx_itineraries_trip ON itineraries(trip_id);

ALTER TABLE destinations ENABLE ROW LEVEL SECURITY;
ALTER TABLE trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE itineraries ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON destinations TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON trips TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON itineraries TO authenticated;
GRANT SELECT ON destinations, trips, itineraries TO service_role;

DROP POLICY IF EXISTS "Destinations are publicly readable" ON destinations;
CREATE POLICY "Destinations are publicly readable"
ON destinations FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Users can view own trips" ON trips;
CREATE POLICY "Users can view own trips"
ON trips FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create own trips" ON trips;
CREATE POLICY "Users can create own trips"
ON trips FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own trips" ON trips;
CREATE POLICY "Users can update own trips"
ON trips FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own trips" ON trips;
CREATE POLICY "Users can delete own trips"
ON trips FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view itineraries of own trips" ON itineraries;
CREATE POLICY "Users can view itineraries of own trips"
ON itineraries FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM trips
    WHERE trips.id = itineraries.trip_id
    AND trips.user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "Users can add itineraries to own trips" ON itineraries;
CREATE POLICY "Users can add itineraries to own trips"
ON itineraries FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM trips
    WHERE trips.id = itineraries.trip_id
    AND trips.user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "Users can update itineraries of own trips" ON itineraries;
CREATE POLICY "Users can update itineraries of own trips"
ON itineraries FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM trips
    WHERE trips.id = itineraries.trip_id
    AND trips.user_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM trips
    WHERE trips.id = itineraries.trip_id
    AND trips.user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "Users can delete itineraries of own trips" ON itineraries;
CREATE POLICY "Users can delete itineraries of own trips"
ON itineraries FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM trips
    WHERE trips.id = itineraries.trip_id
    AND trips.user_id = auth.uid()
  )
);
