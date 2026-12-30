import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { fetchItinerary, fetchRecommendations } from '../lib/ai';
import { supabase } from '../lib/supabase';
import type {
  DestinationRecommendation,
  ItineraryContent,
  TravelType,
} from '../lib/types';
import { inr } from '../lib/format';
import { PageHeader } from '../components/Shared';

const travelTypes: { value: TravelType; label: string }[] = [
  { value: 'leisure', label: 'Leisure' },
  { value: 'adventure', label: 'Adventure' },
  { value: 'cultural', label: 'Cultural' },
  { value: 'romantic', label: 'Romantic' },
  { value: 'family', label: 'Family' },
];

const interestOptions = [
  'Adventure',
  'Nature',
  'Beaches',
  'Historical Places',
  'Wildlife',
  'Culture',
  'Food',
  'Shopping',
  'Nightlife',
];

export default function PlannerPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [mode, setMode] = useState<'itinerary' | 'recommendations'>('itinerary');

  // Itinerary form
  const [startingLocation, setStartingLocation] = useState('');
  const [destination, setDestination] = useState('');
  const [startDate, setStartDate] = useState('');
  const [days, setDays] = useState(5);
  const [travellers, setTravellers] = useState(2);
  const [budget, setBudget] = useState(75000);
  const [preferences, setPreferences] = useState('');

  // Recommendation form
  const [travelType, setTravelType] = useState<TravelType>('leisure');
  const [recStartingCity, setRecStartingCity] = useState('');
  const [recBudget, setRecBudget] = useState(75000);
  const [recDays, setRecDays] = useState(7);
  const [weather, setWeather] = useState('Pleasant / mild');
  const [interests, setInterests] = useState<string[]>(['Nature']);

  const [itinerary, setItinerary] = useState<ItineraryContent | null>(null);
  const [recs, setRecs] = useState<DestinationRecommendation[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [saveMessage, setSaveMessage] = useState('');

  useEffect(() => {
    const state = location.state as
      | { destination?: string; budgetPerDay?: number }
      | null;
    if (state?.destination) {
      setDestination(state.destination);
      if (state.budgetPerDay) {
        setBudget(Math.max(25000, Math.round(state.budgetPerDay * 5 * 2)));
      }
      setMode('itinerary');
    }
  }, [location.state]);

  const toggleInterest = (i: string) => {
    setInterests((prev) =>
      prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i]
    );
  };

  const generateItinerary = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!startingLocation.trim() || !destination.trim() || !startDate) {
      setError('Please fill in the starting location, destination and start date.');
      return;
    }
    setError(null);
    setRecs(null);
    setSaveState('idle');
    setLoading(true);
    try {
      const result = await fetchItinerary({
        mode: 'itinerary',
        startingLocation: startingLocation.trim(),
        destination: destination.trim(),
        startDate,
        days,
        travellers,
        budget,
        preferences: preferences.trim(),
      });
      setItinerary(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  const generateRecommendations = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recStartingCity.trim()) {
      setError('Please enter your starting city.');
      return;
    }
    setError(null);
    setItinerary(null);
    setSaveState('idle');
    setLoading(true);
    try {
      const result = await fetchRecommendations({
        mode: 'recommendations',
        travelType,
        startingCity: recStartingCity.trim(),
        budget: recBudget,
        days: recDays,
        weather,
        interests,
      });
      setRecs(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  const saveTrip = async () => {
    if (!user) {
      navigate('/login', { state: { from: '/planner' } });
      return;
    }
    if (!itinerary) return;
    setSaveState('saving');
    const { data: trip, error: tripError } = await supabase
      .from('trips')
      .insert({
        starting_location: startingLocation.trim(),
        destination: destination.trim(),
        start_date: startDate,
        duration: days,
        travellers,
        budget,
        preferences: preferences.trim(),
      })
      .select('id')
      .single();

    if (tripError || !trip) {
      setSaveState('error');
      setSaveMessage('Could not save your trip. Please try again.');
      return;
    }

    const { error: itinError } = await supabase.from('itineraries').insert({
      trip_id: trip.id,
      content: itinerary,
    });

    if (itinError) {
      setSaveState('error');
      setSaveMessage('Trip saved but the itinerary could not be stored.');
      return;
    }

    setSaveState('saved');
  };

  return (
    <div className="section-padding">
      <div className="container">
        <PageHeader
          eyebrow="AI powered"
          title="AI Trip Planner"
          subtitle="Describe your trip and let AI build a personalized day-by-day itinerary — or ask for destination recommendations matched to your travel style."
        />

        <div className="d-flex justify-content-center gap-2 mb-4">
          <button
            className={`btn ${mode === 'itinerary' ? 'btn-ts-primary' : 'btn-ts-outline'}`}
            onClick={() => setMode('itinerary')}
          >
            <i className="fa-solid fa-route me-2" />
            Plan a Trip
          </button>
          <button
            className={`btn ${mode === 'recommendations' ? 'btn-ts-primary' : 'btn-ts-outline'}`}
            onClick={() => setMode('recommendations')}
          >
            <i className="fa-solid fa-compass me-2" />
            Recommend Destinations
          </button>
        </div>

        {mode === 'itinerary' ? (
          <ItineraryForm
            startingLocation={startingLocation}
            setStartingLocation={setStartingLocation}
            destination={destination}
            setDestination={setDestination}
            startDate={startDate}
            setStartDate={setStartDate}
            days={days}
            setDays={setDays}
            travellers={travellers}
            setTravellers={setTravellers}
            budget={budget}
            setBudget={setBudget}
            preferences={preferences}
            setPreferences={setPreferences}
            onSubmit={generateItinerary}
            loading={loading}
          />
        ) : (
          <RecommendationForm
            travelType={travelType}
            setTravelType={setTravelType}
            startingCity={recStartingCity}
            setStartingCity={setRecStartingCity}
            budget={recBudget}
            setBudget={setRecBudget}
            days={recDays}
            setDays={setRecDays}
            weather={weather}
            setWeather={setWeather}
            interests={interests}
            toggleInterest={toggleInterest}
            onSubmit={generateRecommendations}
            loading={loading}
          />
        )}

        {error && (
          <div className="alert alert-danger mt-4" role="alert">
            <i className="fa-solid fa-triangle-exclamation me-2" />
            {error}
          </div>
        )}

        {loading && (
          <div className="text-center py-5">
            <div className="spinner-border spinner-ts mb-3" role="status">
              <span className="visually-hidden">Loading</span>
            </div>
            <p className="text-ts-muted mb-0">
              Our AI is crafting your perfect plan — this can take up to a minute…
            </p>
          </div>
        )}

        {itinerary && !loading && (
          <ItineraryResult
            itinerary={itinerary}
            destination={destination}
            saveState={saveState}
            saveMessage={saveMessage}
            onSave={saveTrip}
            onRegenerate={() => generateItinerary()}
            signedIn={!!user}
          />
        )}

        {recs && !loading && (
          <RecommendationResults recommendations={recs} />
        )}
      </div>
    </div>
  );
}

interface ItineraryFormProps {
  startingLocation: string;
  setStartingLocation: (v: string) => void;
  destination: string;
  setDestination: (v: string) => void;
  startDate: string;
  setStartDate: (v: string) => void;
  days: number;
  setDays: (v: number) => void;
  travellers: number;
  setTravellers: (v: number) => void;
  budget: number;
  setBudget: (v: number) => void;
  preferences: string;
  setPreferences: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  loading: boolean;
}

function ItineraryForm(p: ItineraryFormProps) {
  return (
    <form className="info-card p-4 mb-5 fade-in" onSubmit={p.onSubmit} noValidate>
      <div className="row g-3">
        <div className="col-md-6">
          <label className="form-label" htmlFor="pl-from">Starting location *</label>
          <input
            id="pl-from"
            className="form-control"
            placeholder="e.g. Delhi"
            value={p.startingLocation}
            onChange={(e) => p.setStartingLocation(e.target.value)}
            required
          />
        </div>
        <div className="col-md-6">
          <label className="form-label" htmlFor="pl-dest">Destination *</label>
          <input
            id="pl-dest"
            className="form-control"
            placeholder="e.g. Goa"
            value={p.destination}
            onChange={(e) => p.setDestination(e.target.value)}
            required
          />
        </div>
        <div className="col-md-4 col-6">
          <label className="form-label" htmlFor="pl-date">Start date *</label>
          <input
            id="pl-date"
            type="date"
            className="form-control"
            value={p.startDate}
            onChange={(e) => p.setStartDate(e.target.value)}
            required
          />
        </div>
        <div className="col-md-4 col-6">
          <label className="form-label" htmlFor="pl-days">Days</label>
          <input
            id="pl-days"
            type="number"
            min={1}
            max={30}
            className="form-control"
            value={p.days}
            onChange={(e) => p.setDays(Number(e.target.value))}
          />
        </div>
        <div className="col-md-4">
          <label className="form-label" htmlFor="pl-travellers">Travellers</label>
          <input
            id="pl-travellers"
            type="number"
            min={1}
            max={20}
            className="form-control"
            value={p.travellers}
            onChange={(e) => p.setTravellers(Number(e.target.value))}
          />
        </div>
        <div className="col-md-6">
          <label className="form-label" htmlFor="pl-budget">
            Total budget (₹): {inr(p.budget)}
          </label>
          <input
            id="pl-budget"
            type="range"
            className="form-range"
            min={15000}
            max={1000000}
            step={5000}
            value={p.budget}
            onChange={(e) => p.setBudget(Number(e.target.value))}
          />
        </div>
        <div className="col-md-6">
          <label className="form-label" htmlFor="pl-prefs">Travel preferences</label>
          <input
            id="pl-prefs"
            className="form-control"
            placeholder="e.g. beaches, local food, avoid crowds"
            value={p.preferences}
            onChange={(e) => p.setPreferences(e.target.value)}
          />
        </div>
      </div>
      <button className="btn btn-ts-primary mt-4" type="submit" disabled={p.loading}>
        <i className="fa-solid fa-wand-magic-sparkles me-2" />
        Generate Itinerary
      </button>
    </form>
  );
}

interface RecommendationFormProps {
  travelType: TravelType;
  setTravelType: (v: TravelType) => void;
  startingCity: string;
  setStartingCity: (v: string) => void;
  budget: number;
  setBudget: (v: number) => void;
  days: number;
  setDays: (v: number) => void;
  weather: string;
  setWeather: (v: string) => void;
  interests: string[];
  toggleInterest: (i: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  loading: boolean;
}

function RecommendationForm(p: RecommendationFormProps) {
  return (
    <form className="info-card p-4 mb-5 fade-in" onSubmit={p.onSubmit} noValidate>
      <div className="row g-3">
        <div className="col-md-4">
          <label className="form-label" htmlFor="rec-type">Preferred travel type</label>
          <select
            id="rec-type"
            className="form-select"
            value={p.travelType}
            onChange={(e) => p.setTravelType(e.target.value as TravelType)}
          >
            {travelTypes.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </div>
        <div className="col-md-4">
          <label className="form-label" htmlFor="rec-city">Starting city *</label>
          <input
            id="rec-city"
            className="form-control"
            placeholder="e.g. Mumbai"
            value={p.startingCity}
            onChange={(e) => p.setStartingCity(e.target.value)}
            required
          />
        </div>
        <div className="col-md-4">
          <label className="form-label" htmlFor="rec-weather">Preferred weather</label>
          <select
            id="rec-weather"
            className="form-select"
            value={p.weather}
            onChange={(e) => p.setWeather(e.target.value)}
          >
            <option>Pleasant / mild</option>
            <option>Hot and sunny</option>
            <option>Cool / snowy</option>
            <option>Tropical / humid</option>
            <option>Any weather</option>
          </select>
        </div>
        <div className="col-md-6">
          <label className="form-label" htmlFor="rec-budget">
            Total budget (₹): {inr(p.budget)}
          </label>
          <input
            id="rec-budget"
            type="range"
            className="form-range"
            min={15000}
            max={1000000}
            step={5000}
            value={p.budget}
            onChange={(e) => p.setBudget(Number(e.target.value))}
          />
        </div>
        <div className="col-md-6">
          <label className="form-label" htmlFor="rec-days">Number of days</label>
          <input
            id="rec-days"
            type="number"
            min={1}
            max={30}
            className="form-control"
            value={p.days}
            onChange={(e) => p.setDays(Number(e.target.value))}
          />
        </div>
      </div>
      <div className="mt-3">
        <span className="form-label">Interests</span>
        <div className="d-flex flex-wrap gap-2">
          {interestOptions.map((i) => (
            <button
              key={i}
              type="button"
              className={`btn btn-sm ${p.interests.includes(i) ? 'btn-ts-primary' : 'btn-outline-secondary'}`}
              style={{ borderRadius: 999 }}
              onClick={() => p.toggleInterest(i)}
            >
              {i}
            </button>
          ))}
        </div>
      </div>
      <button className="btn btn-ts-primary mt-4" type="submit" disabled={p.loading}>
        <i className="fa-solid fa-compass me-2" />
        Get Recommendations
      </button>
    </form>
  );
}

function ItineraryResult({
  itinerary,
  destination,
  saveState,
  saveMessage,
  onSave,
  onRegenerate,
  signedIn,
}: {
  itinerary: ItineraryContent;
  destination: string;
  saveState: 'idle' | 'saving' | 'saved' | 'error';
  saveMessage: string;
  onSave: () => void;
  onRegenerate: () => void;
  signedIn: boolean;
}) {
  const total = itinerary.days.reduce((sum, d) => sum + (d.estimatedExpenses || 0), 0);

  return (
    <div className="fade-in">
      <div className="text-center mb-4">
        <h2 className="h3 mb-2">Your {destination} Itinerary</h2>
        <p className="text-ts-muted mb-3" style={{ maxWidth: 720, margin: '0 auto' }}>
          {itinerary.summary}
        </p>
        <p className="small text-ts-muted">
          Estimated total: <strong>{inr(total)}</strong> — all
          prices are estimates, not guaranteed live prices.
        </p>
        <div className="d-flex justify-content-center gap-2 flex-wrap">
          <button
            className="btn btn-ts-primary"
            onClick={onSave}
            disabled={saveState === 'saving' || saveState === 'saved'}
          >
            {saveState === 'saved' ? (
              <>
                <i className="fa-solid fa-check me-2" />
                Trip Saved
              </>
            ) : saveState === 'saving' ? (
              <>
                <span className="spinner-border spinner-border-sm me-2" />
                Saving…
              </>
            ) : (
              <>
                <i className="fa-solid fa-bookmark me-2" />
                Save Trip
              </>
            )}
          </button>
          <button
            className="btn btn-ts-outline"
            onClick={onRegenerate}
            disabled={saveState === 'saving'}
          >
            <i className="fa-solid fa-rotate me-2" />
            Regenerate
          </button>
          {!signedIn && (
            <Link className="btn btn-ts-accent" to="/login">
              <i className="fa-solid fa-right-to-bracket me-2" />
              Sign in to Save
            </Link>
          )}
        </div>
        {saveState === 'saved' && (
          <div className="alert alert-success mt-3 d-inline-block" role="alert">
            Trip saved!{' '}
            <Link to="/trips" className="alert-link">View my trips</Link>
          </div>
        )}
        {saveState === 'error' && (
          <div className="alert alert-danger mt-3" role="alert">{saveMessage}</div>
        )}
      </div>

      {itinerary.days.map((day) => (
        <div className="day-card" key={day.day}>
          <div className="day-header d-flex justify-content-between align-items-center flex-wrap gap-2">
            <h3 className="h5 mb-0">
              Day {day.day}
              {day.title ? ` — ${day.title}` : ''}
            </h3>
            <span className="badge bg-light text-dark">
              ~{inr(day.estimatedExpenses)} expenses
            </span>
          </div>
          <div className="p-4">
            <div className="row g-4">
              <div className="col-md-6">
                <div className="timeline-item">
                  <span className="time-label">Morning</span>
                  <p className="mb-0 small">{day.morning}</p>
                </div>
                <div className="timeline-item">
                  <span className="time-label">Afternoon</span>
                  <p className="mb-0 small">{day.afternoon}</p>
                </div>
                <div className="timeline-item">
                  <span className="time-label">Evening</span>
                  <p className="mb-0 small">{day.evening}</p>
                </div>
              </div>
              <div className="col-md-6">
                <h6 className="text-ts-primary">
                  <i className="fa-solid fa-camera me-2" />Attractions
                </h6>
                <ul className="small">
                  {(day.attractions || []).map((a, i) => <li key={i}>{a}</li>)}
                </ul>
                <h6 className="text-ts-primary">
                  <i className="fa-solid fa-utensils me-2" />Local food
                </h6>
                <ul className="small">
                  {(day.food || []).map((f, i) => <li key={i}>{f}</li>)}
                </ul>
                <h6 className="text-ts-primary">
                  <i className="fa-solid fa-lightbulb me-2" />Tips
                </h6>
                <ul className="small mb-0">
                  {(day.tips || []).map((t, i) => <li key={i}>{t}</li>)}
                </ul>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function RecommendationResults({
  recommendations,
}: {
  recommendations: DestinationRecommendation[];
}) {
  return (
    <div className="fade-in">
      <h2 className="h3 text-center mb-4">
        Recommended for You
      </h2>
      <div className="row g-4">
        {recommendations.map((r, idx) => (
          <div className="col-lg-4" key={`${r.name}-${idx}`}>
            <div className="dest-card d-flex flex-column h-100">
              <div className="p-4 d-flex flex-column flex-grow-1">
                <h5>{r.name}</h5>
                <p className="small text-ts-muted">
                  <i className="fa-solid fa-calendar me-1 text-ts-primary" />
                  Best time: {r.bestTime}
                </p>
                <p className="small">{r.description}</p>
                <h6 className="text-ts-primary small">
                  <i className="fa-solid fa-camera me-1" />Attractions
                </h6>
                <ul className="small mb-2">
                  {(r.attractions || []).map((a, i) => <li key={i}>{a}</li>)}
                </ul>
                <h6 className="text-ts-primary small">
                  <i className="fa-solid fa-person-hiking me-1" />Activities
                </h6>
                <ul className="small mb-2">
                  {(r.activities || []).map((a, i) => <li key={i}>{a}</li>)}
                </ul>
                <h6 className="text-ts-primary small">
                  <i className="fa-solid fa-lightbulb me-1" />Tips
                </h6>
                <ul className="small mb-3">
                  {(r.tips || []).map((t, i) => <li key={i}>{t}</li>)}
                </ul>
                <div className="mt-auto d-flex justify-content-between align-items-center">
                  <span className="fw-bold text-ts-primary">
                    ~{inr(r.estimatedBudget)}
                  </span>
                  <Link
                    className="btn btn-ts-primary btn-sm"
                    to="/planner"
                    state={{ destination: r.name, budgetPerDay: 0 }}
                  >
                    Plan This Trip
                  </Link>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
