/*
# Convert destination budget estimates to Indian Rupees

1. Plain-English summary
   Updates the per-day budget estimates in the destinations catalog from
   US dollars to Indian Rupees so all pricing shown in the app is in INR.

2. Modified Tables
   - `destinations`: `estimated_budget` values updated per destination.
     No columns added or removed; no data loss.

3. Security
   - No changes to RLS, policies, or grants.

4. Important Notes
   - Idempotent: re-running produces the same values.
*/

UPDATE destinations d
SET estimated_budget = v.budget
FROM (VALUES
  ('Agra', 3000),
  ('Jaipur', 3000),
  ('Kerala Backwaters', 3500),
  ('Goa', 3200),
  ('Manali', 2500),
  ('Varanasi', 2200),
  ('Rishikesh', 2000),
  ('Andaman Islands', 4200),
  ('Munnar', 2800),
  ('Paris', 9000),
  ('Bali', 4500),
  ('Dubai', 7500),
  ('Santorini', 8000),
  ('Tokyo', 7000),
  ('Swiss Alps', 10000),
  ('Bangkok', 4000),
  ('Rome', 7500),
  ('New York City', 9500)
) AS v(name, budget)
WHERE d.name = v.name;
