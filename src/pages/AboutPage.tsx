import { Link } from 'react-router-dom';
import { PageHeader } from '../components/Shared';

const values = [
  {
    icon: 'fa-brain',
    title: 'AI-First Planning',
    text: 'Every itinerary and recommendation is generated from your actual inputs — budget, dates, interests and travel style — never generic templates.',
  },
  {
    icon: 'fa-shield-halved',
    title: 'Privacy & Security',
    text: 'Your account and saved trips are protected. AI features run through a secure server, and your data is never sold or shared.',
  },
  {
    icon: 'fa-hand-holding-dollar',
    title: 'Honest Estimates',
    text: 'All prices are clearly labelled estimates for planning purposes — never presented as guaranteed live prices.',
  },
];

const team = [
  { icon: 'fa-rocket', title: 'Our Mission', text: 'Make world-class travel planning accessible to everyone, in minutes rather than weeks of research.' },
  { icon: 'fa-compass-drafting', title: 'Our Approach', text: 'Combine curated destination data with AI personalization, so every plan feels tailor-made.' },
  { icon: 'fa-users', title: 'Our Community', text: 'Built for explorers, families, backpackers and luxury travellers alike — one platform, every style.' },
];

export default function AboutPage() {
  return (
    <div className="section-padding">
      <div className="container">
        <PageHeader
          eyebrow="About us"
          title="About TravelSmart AI"
          subtitle="We believe planning a trip should be as exciting as taking one. TravelSmart AI combines curated destination knowledge with modern AI to build personalized plans in seconds."
        />

        <div className="row g-4 mb-5">
          {values.map((v) => (
            <div className="col-md-4" key={v.title}>
              <div className="info-card p-4 text-center h-100">
                <div className="icon-circle mx-auto mb-3">
                  <i className={`fa-solid ${v.icon}`} />
                </div>
                <h5>{v.title}</h5>
                <p className="text-ts-muted small mb-0">{v.text}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="row g-4 mb-5">
          {team.map((t) => (
            <div className="col-md-4" key={t.title}>
              <div className="info-card p-4 h-100">
                <h5 className="text-ts-primary">
                  <i className={`fa-solid ${t.icon} me-2`} />
                  {t.title}
                </h5>
                <p className="text-ts-muted small mb-0">{t.text}</p>
              </div>
            </div>
          ))}
        </div>

        <div
          className="rounded-4 p-5 text-center text-white"
          style={{
            background: 'linear-gradient(135deg, var(--ts-primary), var(--ts-primary-darker))',
          }}
        >
          <h2 className="mb-3">Ready to explore smarter?</h2>
          <p className="mb-4" style={{ maxWidth: 560, margin: '0 auto 1.5rem' }}>
            Join TravelSmart AI and turn your travel ideas into complete,
            personalized itineraries.
          </p>
          <Link to="/planner" className="btn btn-ts-accent btn-lg">
            <i className="fa-solid fa-wand-magic-sparkles me-2" />
            Start Planning Free
          </Link>
        </div>
      </div>
    </div>
  );
}
