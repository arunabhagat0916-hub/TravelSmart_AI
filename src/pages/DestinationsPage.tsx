import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import L from 'leaflet';
import { supabase } from '../lib/supabase';
import type { Destination } from '../lib/types';
import { DestinationCard, ErrorState, Loading, PageHeader } from '../components/Shared';

const budgetBands = [
  { key: 'all', label: 'Any budget' },
  { key: 'low', label: 'Budget (under ₹3,000/day)' },
  { key: 'mid', label: 'Mid-range (₹3,000–₹6,000/day)' },
  { key: 'high', label: 'Premium (₹6,000+/day)' },
];

const interestOptions = [
  'adventure',
  'nature',
  'beaches',
  'historical',
  'wildlife',
  'culture',
];

function inBudget(band: string, value: number): boolean {
  if (band === 'low') return value < 3000;
  if (band === 'mid') return value >= 3000 && value <= 6000;
  if (band === 'high') return value > 6000;
  return true;
}

export default function DestinationsPage() {
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [region, setRegion] = useState('all');
  const [budget, setBudget] = useState('all');
  const [category, setCategory] = useState('all');
  const [interest, setInterest] = useState('all');
  const [selected, setSelected] = useState<Destination | null>(null);
  const navigate = useNavigate();

  const load = () => {
    setLoading(true);
    setError(null);
    supabase
      .from('destinations')
      .select('*')
      .order('popularity', { ascending: false })
      .then(({ data, error: err }) => {
        if (err) {
          setError('Could not load destinations. Please try again.');
        } else {
          setDestinations(data || []);
        }
        setLoading(false);
      });
  };

  useEffect(load, []);

  const categories = useMemo(
    () => Array.from(new Set(destinations.map((d) => d.category))).sort(),
    [destinations]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return destinations.filter((d) => {
      if (q && !(
        d.name.toLowerCase().includes(q) ||
        d.location.toLowerCase().includes(q) ||
        d.description.toLowerCase().includes(q)
      )) return false;
      if (region === 'india' && d.is_international) return false;
      if (region === 'international' && !d.is_international) return false;
      if (budget !== 'all' && !inBudget(budget, d.estimated_budget)) return false;
      if (category !== 'all' && d.category !== category) return false;
      if (interest !== 'all' && !d.interests.includes(interest)) return false;
      return true;
    });
  }, [destinations, search, region, budget, category, interest]);

  useEffect(() => {
    if (!selected && filtered.length > 0) setSelected(filtered[0]);
  }, [filtered, selected]);

  const exploreDestination = (d: Destination) => {
    navigate('/planner', {
      state: { destination: d.name, budgetPerDay: d.estimated_budget },
    });
  };

  return (
    <div className="section-padding">
      <div className="container">
        <PageHeader
          eyebrow="Discover"
          title="Explore Destinations"
          subtitle="Browse destinations across India and around the world. Filter by budget, type and interests, then click a card to plan a trip."
        />

        <div className="info-card p-4 mb-4 fade-in">
          <div className="row g-3">
            <div className="col-lg-4">
              <label className="form-label" htmlFor="dest-search">Search</label>
              <input
                id="dest-search"
                className="form-control"
                placeholder="Destination or location…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="col-6 col-lg-2">
              <label className="form-label" htmlFor="dest-region">Region</label>
              <select id="dest-region" className="form-select" value={region}
                onChange={(e) => setRegion(e.target.value)}>
                <option value="all">All regions</option>
                <option value="india">India</option>
                <option value="international">International</option>
              </select>
            </div>
            <div className="col-6 col-lg-2">
              <label className="form-label" htmlFor="dest-budget">Budget</label>
              <select id="dest-budget" className="form-select" value={budget}
                onChange={(e) => setBudget(e.target.value)}>
                {budgetBands.map((b) => (
                  <option key={b.key} value={b.key}>{b.label}</option>
                ))}
              </select>
            </div>
            <div className="col-6 col-lg-2">
              <label className="form-label" htmlFor="dest-category">Type</label>
              <select id="dest-category" className="form-select" value={category}
                onChange={(e) => setCategory(e.target.value)}>
                <option value="all">All types</option>
                {categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="col-6 col-lg-2">
              <label className="form-label" htmlFor="dest-interest">Interest</label>
              <select id="dest-interest" className="form-select" value={interest}
                onChange={(e) => setInterest(e.target.value)}>
                <option value="all">All interests</option>
                {interestOptions.map((i) => (
                  <option key={i} value={i}>
                    {i.charAt(0).toUpperCase() + i.slice(1)}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {loading ? (
          <Loading message="Loading destinations…" />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : filtered.length === 0 ? (
          <p className="text-center text-ts-muted py-5">
            No destinations match your filters. Try widening your search.
          </p>
        ) : (
          <div className="row g-4">
            {filtered.map((d) => (
              <div className="col-sm-6 col-lg-4" key={d.id}>
                <DestinationCard destination={d} onSelect={exploreDestination} />
              </div>
            ))}
          </div>
        )}

        {selected && (
          <div className="mt-5">
            <h2 className="h4 mb-4">
              <i className="fa-solid fa-map-location-dot me-2 text-ts-primary" />
              {selected.name} on the map
            </h2>
            <DestinationMap destination={selected} />
          </div>
        )}
      </div>
    </div>
  );
}

function DestinationMap({ destination }: { destination: Destination }) {
  useEffect(() => {
    const map = L.map('dest-map', { scrollWheelZoom: false }).setView(
      [Number(destination.lat), Number(destination.lng)],
      10
    );
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    L.marker([Number(destination.lat), Number(destination.lng)])
      .addTo(map)
      .bindPopup(
        `<strong>${destination.name}</strong><br/>${destination.location}`
      );

    return () => {
      map.remove();
    };
  }, [destination]);

  return (
    <div>
      <div id="dest-map" className="ts-map" />
      <p className="text-ts-muted small mt-2 mb-0">
        <i className="fa-solid fa-circle-info me-1" />
        Attraction markers show points of interest for this destination.
        Location data is approximate and provided by OpenStreetMap.
      </p>
    </div>
  );
}
