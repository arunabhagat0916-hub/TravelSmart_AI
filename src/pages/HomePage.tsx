import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import type { Destination } from '../lib/types';
import { DestinationCard, PageHeader } from '../components/Shared';
import { DestinationSearch } from '../components/DestinationSearch';

const experiences = [
  {
    icon: 'fa-mountain-sun',
    title: 'Mountain Escapes',
    text: 'Wake up to Himalayan sunrises, alpine trails and cosy mountain cafés.',
  },
  {
    icon: 'fa-umbrella-beach',
    title: 'Beach Holidays',
    text: 'Golden sands, turquoise water and spectacular coastal sunsets.',
  },
  {
    icon: 'fa-landmark',
    title: 'Heritage Tours',
    text: 'Walk through ancient forts, palaces and living UNESCO heritage cities.',
  },
  {
    icon: 'fa-city',
    title: 'City Breaks',
    text: 'Museums, food markets and skylines in the world’s great cities.',
  },
];

const steps = [
  {
    title: 'Tell us your travel style',
    text: 'Share your budget, dates, interests and preferred weather — it takes under a minute.',
  },
  {
    title: 'AI analyses your profile',
    text: 'Our AI matches your preferences against destinations, seasons and costs.',
  },
  {
    title: 'Get a complete plan',
    text: 'Receive a day-by-day itinerary with attractions, food and expense estimates.',
  },
  {
    title: 'Save & refine',
    text: 'Save trips to your account, compare budgets, and regenerate any plan you like.',
  },
];

const features = [
  {
    icon: 'fa-wand-magic-sparkles',
    title: 'AI Destination Matching',
    text: 'Personalized recommendations based on your interests, budget and travel style.',
  },
  {
    icon: 'fa-route',
    title: 'Day-by-Day Itineraries',
    text: 'Morning to evening plans with attractions, local food and practical tips.',
  },
  {
    icon: 'fa-coins',
    title: 'Smart Budget Estimator',
    text: 'Interactive cost breakdowns with charts so you know before you go.',
  },
  {
    icon: 'fa-map-location-dot',
    title: 'Interactive Maps',
    text: 'See destinations plotted on an interactive world map with key attractions.',
  },
  {
    icon: 'fa-chart-column',
    title: 'Travel Analytics',
    text: 'Track saved trips, spending estimates and preferences on a live dashboard.',
  },
  {
    icon: 'fa-user-lock',
    title: 'Your Trips, Secured',
    text: 'Create an account and your saved itineraries stay private to you.',
  },
];

export default function HomePage() {
  const [destinations, setDestinations] = useState<Destination[]>([]);

  useEffect(() => {
    supabase
      .from('destinations')
      .select('*')
      .order('popularity', { ascending: false })
      .then(({ data }) => {
        if (data) setDestinations(data.slice(0, 6));
      });
  }, []);

  return (
    <>
      <section className="ts-hero">
        <div className="container text-center py-5">
          <h1 className="mb-3 fade-in">
            Explore the World Smarter with TravelSmart AI
          </h1>
          <p className="lead mx-auto mb-4 fade-in">
            Plan trips in minutes with AI-powered destination recommendations,
            personalized day-by-day itineraries, smart budget estimates and
            interactive maps — all in one place.
          </p>
          <DestinationSearch />
          <div className="mt-4">
            <Link to="/planner" className="btn btn-ts-accent btn-lg">
              <i className="fa-solid fa-wand-magic-sparkles me-2" />
              Start Planning
            </Link>
          </div>
        </div>
      </section>

      <section className="section-padding">
        <div className="container">
          <PageHeader
            eyebrow="Popular right now"
            title="Popular Destinations"
            subtitle="Handpicked favourites our travellers love, ranked by exploration on the platform."
          />
          <div className="row g-4">
            {destinations.map((d) => (
              <div className="col-sm-6 col-lg-4" key={d.id}>
                <DestinationCard destination={d} />
              </div>
            ))}
          </div>
          <div className="text-center mt-4">
            <Link to="/destinations" className="btn btn-ts-outline">
              View All Destinations
              <i className="fa-solid fa-arrow-right ms-2" />
            </Link>
          </div>
        </div>
      </section>

      <section className="section-padding bg-ts-surface">
        <div className="container">
          <PageHeader
            eyebrow="Featured travel experiences"
            title="Find Your Kind of Adventure"
          />
          <div className="row g-4">
            {experiences.map((e) => (
              <div className="col-sm-6 col-lg-3" key={e.title}>
                <div className="info-card p-4 text-center">
                  <div className="icon-circle mx-auto mb-3">
                    <i className={`fa-solid ${e.icon}`} />
                  </div>
                  <h5>{e.title}</h5>
                  <p className="text-ts-muted small mb-0">{e.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section-padding">
        <div className="container">
          <PageHeader
            eyebrow="How it works"
            title="How TravelSmart AI Works"
          />
          <div className="row g-4">
            {steps.map((s, idx) => (
              <div className="col-md-6 col-lg-3" key={s.title}>
                <div className="d-flex flex-column align-items-center text-center">
                  <div className="step-number mb-3">{idx + 1}</div>
                  <h5>{s.title}</h5>
                  <p className="text-ts-muted small mb-0">{s.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section-padding bg-ts-surface">
        <div className="container">
          <PageHeader
            eyebrow="Platform features"
            title="Everything You Need to Travel Smart"
          />
          <div className="row g-4">
            {features.map((f) => (
              <div className="col-md-6 col-lg-4" key={f.title}>
                <div className="info-card p-4 d-flex gap-3">
                  <div className="icon-circle flex-shrink-0">
                    <i className={`fa-solid ${f.icon}`} />
                  </div>
                  <div>
                    <h5 className="mb-1">{f.title}</h5>
                    <p className="text-ts-muted small mb-0">{f.text}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
