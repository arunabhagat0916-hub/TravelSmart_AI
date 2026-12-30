import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Chart, registerables, type ChartConfiguration } from 'chart.js';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';
import type { Trip } from '../lib/types';
import { inr } from '../lib/format';
import { Loading, PageHeader } from '../components/Shared';

Chart.register(...registerables);

export default function AnalyticsPage() {
  const { user } = useAuth();
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);

  const donutRef = useRef<HTMLCanvasElement>(null);
  const barRef = useRef<HTMLCanvasElement>(null);
  const lineRef = useRef<HTMLCanvasElement>(null);
  const chartsRef = useRef<Chart[]>([]);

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

  const totalEstimated = useMemo(
    () => trips.reduce((sum, t) => sum + Number(t.budget), 0),
    [trips]
  );

  const destinationCounts = useMemo(() => {
    const counts = new Map<string, number>();
    trips.forEach((t) => {
      const key = t.destination.trim();
      counts.set(key, (counts.get(key) || 0) + 1);
    });
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [trips]);

  const preferenceCounts = useMemo(() => {
    const counts = new Map<string, number>();
    trips.forEach((t) => {
      const words = (t.preferences || '')
        .split(/[,\n]/)
        .map((w) => w.trim())
        .filter((w) => w.length > 2);
      words.forEach((w) => counts.set(w, (counts.get(w) || 0) + 1));
      if (words.length === 0) {
        counts.set('Not specified', (counts.get('Not specified') || 0) + 1);
      }
    });
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 6);
  }, [trips]);

  const budgetVsEstimate = useMemo(
    () =>
      trips.map((t) => ({
        label: `${t.destination} (${t.duration}d)`,
        budget: Number(t.budget),
        perDay: t.duration > 0 ? Number(t.budget) / t.duration : 0,
      })),
    [trips]
  );

  useEffect(() => {
    chartsRef.current.forEach((c) => c.destroy());
    chartsRef.current = [];

    if (trips.length === 0) return;

    const palette = ['#0e7490', '#f59e0b', '#059669', '#3b82f6', '#ec4899', '#8b5cf6', '#14b8a6'];

    if (donutRef.current) {
      const byCategory = new Map<string, number>();
      trips.forEach((t) => {
        byCategory.set(t.status, (byCategory.get(t.status) || 0) + 1);
      });
      chartsRef.current.push(
        new Chart(donutRef.current, {
          type: 'doughnut',
          data: {
            labels: Array.from(byCategory.keys()),
            datasets: [{
              data: Array.from(byCategory.values()),
              backgroundColor: palette,
            }],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: 'bottom' } },
          },
        } as ChartConfiguration)
      );
    }

    if (barRef.current && destinationCounts.length > 0) {
      chartsRef.current.push(
        new Chart(barRef.current, {
          type: 'bar',
          data: {
            labels: destinationCounts.map(([d]) => d),
            datasets: [{
              label: 'Times planned',
              data: destinationCounts.map(([, c]) => c),
              backgroundColor: '#0e7490',
              borderRadius: 8,
            }],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
          },
        } as ChartConfiguration)
      );
    }

    if (lineRef.current && budgetVsEstimate.length > 0) {
      chartsRef.current.push(
        new Chart(lineRef.current, {
          type: 'bar',
          data: {
            labels: budgetVsEstimate.map((b) => b.label),
            datasets: [
              {
                label: 'Total budget (INR)',
                data: budgetVsEstimate.map((b) => b.budget),
                backgroundColor: '#f59e0b',
                borderRadius: 8,
              },
              {
                label: 'Budget per day (INR)',
                data: budgetVsEstimate.map((b) => Math.round(b.perDay)),
                backgroundColor: '#0e7490',
                borderRadius: 8,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: { y: { beginAtZero: true } },
          },
        } as ChartConfiguration)
      );
    }

    return () => {
      chartsRef.current.forEach((c) => c.destroy());
      chartsRef.current = [];
    };
  }, [trips, destinationCounts, budgetVsEstimate]);

  if (loading) return <Loading message="Loading your analytics…" />;

  if (!user) {
    return (
      <div className="section-padding">
        <div className="container">
          <PageHeader eyebrow="Insights" title="Travel Analytics" />
          <div className="info-card p-5 text-center mx-auto" style={{ maxWidth: 520 }}>
            <i className="fa-solid fa-lock fs-1 text-ts-primary mb-3" />
            <h5>Sign in to see your analytics</h5>
            <p className="text-ts-muted">
              Your dashboard tracks saved trips, estimated spending and
              destination preferences from your account.
            </p>
            <Link to="/login" className="btn btn-ts-primary">
              <i className="fa-solid fa-right-to-bracket me-2" />
              Sign In
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="section-padding">
      <div className="container">
        <PageHeader
          eyebrow="Insights"
          title="Travel Analytics"
          subtitle="Live statistics from your saved trips on TravelSmart AI."
        />

        <div className="row g-3 mb-4">
          <div className="col-sm-6 col-lg-3">
            <div className="stat-card">
              <div className="d-flex justify-content-between align-items-start">
                <div>
                  <div className="stat-value">{trips.length}</div>
                  <div className="text-ts-muted small">Total saved trips</div>
                </div>
                <div className="stat-icon">
                  <i className="fa-solid fa-suitcase-rolling" />
                </div>
              </div>
            </div>
          </div>
          <div className="col-sm-6 col-lg-3">
            <div className="stat-card">
              <div className="d-flex justify-content-between align-items-start">
                <div>
                  <div className="stat-value">{destinationCounts.length}</div>
                  <div className="text-ts-muted small">Unique destinations</div>
                </div>
                <div className="stat-icon">
                  <i className="fa-solid fa-map-pin" />
                </div>
              </div>
            </div>
          </div>
          <div className="col-sm-6 col-lg-3">
            <div className="stat-card">
              <div className="d-flex justify-content-between align-items-start">
                <div>
                  <div className="stat-value">{inr(totalEstimated)}</div>
                  <div className="text-ts-muted small">Estimated travel expenses</div>
                </div>
                <div className="stat-icon">
                  <i className="fa-solid fa-coins" />
                </div>
              </div>
            </div>
          </div>
          <div className="col-sm-6 col-lg-3">
            <div className="stat-card">
              <div className="d-flex justify-content-between align-items-start">
                <div>
                  <div className="stat-value">
                    {trips.length > 0
                      ? Math.round(trips.reduce((s, t) => s + t.duration, 0) / trips.length)
                      : 0}
                  </div>
                  <div className="text-ts-muted small">Avg trip length (days)</div>
                </div>
                <div className="stat-icon">
                  <i className="fa-solid fa-calendar-days" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {trips.length === 0 ? (
          <div className="info-card p-5 text-center">
            <i className="fa-solid fa-chart-column fs-1 text-ts-primary mb-3" />
            <h5>No data yet</h5>
            <p className="text-ts-muted">
              Save a trip from the AI Trip Planner and your analytics will
              appear here automatically.
            </p>
            <Link to="/planner" className="btn btn-ts-primary">
              <i className="fa-solid fa-wand-magic-sparkles me-2" />
              Plan Your First Trip
            </Link>
          </div>
        ) : (
          <div className="row g-4">
            <div className="col-lg-5">
              <div className="info-card p-4 h-100">
                <h5 className="mb-3">Trips by Status</h5>
                <div className="chart-container">
                  <canvas ref={donutRef} />
                </div>
              </div>
            </div>
            <div className="col-lg-7">
              <div className="info-card p-4 h-100">
                <h5 className="mb-3">Most Explored Destinations</h5>
                <div className="chart-container">
                  <canvas ref={barRef} />
                </div>
              </div>
            </div>
            <div className="col-12">
              <div className="info-card p-4">
                <h5 className="mb-3">Budget Comparison</h5>
                <div className="chart-container">
                  <canvas ref={lineRef} />
                </div>
              </div>
            </div>
            <div className="col-12">
              <div className="info-card p-4">
                <h5 className="mb-3">Travel Preference Keywords</h5>
                <div className="d-flex flex-wrap gap-2">
                  {preferenceCounts.map(([word, count]) => (
                    <span
                      key={word}
                      className="badge rounded-pill"
                      style={{ background: 'rgba(14, 116, 144, 0.12)', color: 'var(--ts-primary-dark)' }}
                    >
                      {word} × {count}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
