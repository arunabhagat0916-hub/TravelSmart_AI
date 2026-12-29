import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import type { Destination } from '../lib/types';
import { DestinationCard } from './Shared';

export function DestinationSearch() {
  const [query, setQuery] = useState('');
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [results, setResults] = useState<Destination[] | null>(null);
  const [searching, setSearching] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    supabase.from('destinations').select('*').then(({ data }) => {
      if (data) setDestinations(data);
    });
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim().toLowerCase();
    if (!q) {
      setResults(null);
      navigate('/destinations');
      return;
    }
    setSearching(true);
    const matches = destinations.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.location.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q) ||
        d.interests.some((i) => i.includes(q))
    );
    setResults(matches);
    setSearching(false);
  };

  return (
    <>
      <form className="ts-hero-search d-flex gap-2 mx-auto" onSubmit={handleSearch}>
        <input
          type="text"
          className="form-control"
          placeholder="Search destinations: Goa, Paris, beaches, adventure…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search destinations"
        />
        <button className="btn btn-ts-accent px-4" type="submit" disabled={searching}>
          <i className="fa-solid fa-magnifying-glass" />
        </button>
      </form>
      {results !== null && (
        <div className="container mt-5 pt-3">
          <div className="bg-white rounded-4 p-4 shadow fade-in">
            {results.length === 0 ? (
              <p className="text-center text-ts-muted mb-0">
                No destinations matched "{query}". Try the Explore Destinations
                page for the full catalog.
              </p>
            ) : (
              <>
                <h5 className="mb-4">
                  {results.length} result{results.length === 1 ? '' : 's'} for
                  "{query}"
                </h5>
                <div className="row g-4">
                  {results.slice(0, 3).map((d) => (
                    <div className="col-md-4" key={d.id}>
                      <DestinationCard destination={d} />
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
