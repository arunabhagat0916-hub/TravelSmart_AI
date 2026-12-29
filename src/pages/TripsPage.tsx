import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';
import type { Trip } from '../lib/types';
import { EmptyState, Loading, PageHeader } from '../components/Shared';

export default function TripsPage() {
  const { user } = useAuth();
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [itineraries, setItineraries] = useState<Record<string, SavedItinerary | null>>({});
  const [itineraryLoading, setItineraryLoading] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  type SavedDay = {
    day: number;
    title?: string;
    morning: string;
    afternoon: string;
    evening: string;
  };
  type SavedItinerary = {
    summary?: string;
    days?: SavedDay[];
  };

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    supabase
      .from('trips')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setTrips(data || []);
        setLoading(false);
      });
  }, [user]);

  const loadItinerary = async (tripId: string) => {
    if (itineraries[tripId]) {
      setExpandedId(expandedId === tripId ? null : tripId);
      return;
    }
    setItineraryLoading(tripId);
    const { data } = await supabase
      .from('itineraries')
      .select('content')
      .eq('trip_id', tripId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    setItineraries((prev) => ({ ...prev, [tripId]: (data?.content as SavedItinerary) ?? null }));
    setItineraryLoading(null);
    setExpandedId(tripId);
  };

  const deleteTrip = async (tripId: string) => {
    setDeletingId(tripId);
    const { error } = await supabase.from('trips').delete().eq('id', tripId);
    setDeletingId(null);
    if (!error) {
      setTrips((prev) => prev.filter((t) => t.id !== tripId));
    }
  };

  if (loading) return <Loading message="Loading your trips…" />;

  if (!user) {
    return (
      <div className="section-padding">
        <div className="container">
          <PageHeader eyebrow="My account" title="My Saved Trips" />
          <EmptyState
            icon="fa-right-to-bracket"
            title="Sign in to view your trips"
            message="Your saved itineraries live in your account — sign in or create one to get started."
            action={{ label: 'Sign In', to: '/login' }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="section-padding">
      <div className="container">
        <PageHeader
          eyebrow="My account"
          title="My Saved Trips"
          subtitle="Every trip you save from the AI Trip Planner appears here with its full itinerary."
        />

        {trips.length === 0 ? (
          <EmptyState
            icon="fa-suitcase-rolling"
            title="No trips yet"
            message="Generate an itinerary with AI and save it — it will show up here."
            action={{ label: 'Plan Your First Trip', to: '/planner' }}
          />
        ) : (
          <div className="row g-4">
            {trips.map((trip) => (
              <div className="col-lg-6" key={trip.id}>
                <div className="info-card p-4 h-100">
                  <div className="d-flex justify-content-between align-items-start mb-2">
                    <h5 className="mb-0">
                      <i className="fa-solid fa-location-dot me-2 text-ts-primary" />
                      {trip.destination}
                    </h5>
                    <span className="badge bg-ts-primary">{trip.status}</span>
                  </div>
                  <p className="text-ts-muted small mb-3">
                    From {trip.starting_location} · {trip.duration} days ·{' '}
                    {trip.travellers} traveller{trip.travellers > 1 ? 's' : ''} ·
                    starting {trip.start_date}
                  </p>
                  <div className="d-flex gap-2 flex-wrap">
                    <button
                      className="btn btn-ts-outline btn-sm"
                      onClick={() => loadItinerary(trip.id)}
                    >
                      <i className="fa-solid fa-route me-1" />
                      {expandedId === trip.id ? 'Hide Itinerary' : 'View Itinerary'}
                    </button>
                    <button
                      className="btn btn-outline-danger btn-sm"
                      onClick={() => deleteTrip(trip.id)}
                      disabled={deletingId === trip.id}
                    >
                      <i className="fa-solid fa-trash me-1" />
                      Delete
                    </button>
                  </div>

                  {itineraryLoading === trip.id && (
                    <p className="small text-ts-muted mt-3 mb-0">
                      Loading itinerary…
                    </p>
                  )}

                  {expandedId === trip.id && itineraries[trip.id] === null && (
                    <p className="small text-ts-muted mt-3 mb-0">
                      No itinerary stored for this trip.
                    </p>
                  )}

                  {expandedId === trip.id && itineraries[trip.id] && (
                    <div className="mt-3 fade-in">
                      {itineraries[trip.id]?.days?.map((day) => (
                        <div
                          key={day.day}
                          className="border-start border-3 ps-3 mb-3"
                          style={{ borderColor: 'var(--ts-primary) !important' }}
                        >
                          <strong className="small text-ts-primary">
                            Day {day.day}
                            {day.title ? ` — ${day.title}` : ''}
                          </strong>
                          <p className="small mb-1 mt-1">
                            <strong>Morning:</strong> {day.morning}
                          </p>
                          <p className="small mb-1">
                            <strong>Afternoon:</strong> {day.afternoon}
                          </p>
                          <p className="small mb-0">
                            <strong>Evening:</strong> {day.evening}
                          </p>
                        </div>
                      ))}
                      <Link
                        to="/planner"
                        className="btn btn-ts-primary btn-sm"
                        state={{ destination: trip.destination }}
                      >
                        <i className="fa-solid fa-rotate me-1" />
                        Plan Again
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
