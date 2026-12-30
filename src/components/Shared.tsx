import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { Destination } from '../lib/types';
import { inr } from '../lib/format';

interface DestinationCardProps {
  destination: Destination;
  onSelect?: (destination: Destination) => void;
}

export function DestinationCard({ destination, onSelect }: DestinationCardProps) {
  const image = destination.image_url ||
    'https://images.pexels.com/photos/2325446/pexels-photo-2325446.jpeg?auto=compress&cs=tinysrgb&h=650&w=940';

  return (
    <div className="dest-card d-flex flex-column">
      <div className="card-img-wrap">
        <img src={image} alt={destination.name} loading="lazy" />
        <span className="badge-category">{destination.category}</span>
        <span className="budget-chip">
          ~{inr(destination.estimated_budget)}/day
        </span>
      </div>
      <div className="p-3 d-flex flex-column flex-grow-1">
        <h5 className="mb-1">{destination.name}</h5>
        <p className="text-ts-muted small mb-2">
          <i className="fa-solid fa-location-dot me-1 text-ts-primary" />
          {destination.location}
        </p>
        <p className="small flex-grow-1 mb-3">
          {destination.description.length > 120
            ? `${destination.description.slice(0, 120)}…`
            : destination.description}
        </p>
        <button
          className="btn btn-ts-primary btn-sm align-self-start"
          onClick={() => (onSelect ? onSelect(destination) : undefined)}
        >
          Explore
        </button>
      </div>
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  children,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  children?: ReactNode;
}) {
  return (
    <div className="text-center mb-5 fade-in">
      <span className="section-eyebrow">{eyebrow}</span>
      <h1 className="section-title mb-2">{title}</h1>
      {subtitle && (
        <p className="text-ts-muted mx-auto" style={{ maxWidth: 640 }}>
          {subtitle}
        </p>
      )}
      {children}
    </div>
  );
}

export function Loading({ message = 'Loading…' }: { message?: string }) {
  return (
    <div className="text-center py-5">
      <div className="spinner-border spinner-ts mb-3" role="status">
        <span className="visually-hidden">Loading</span>
      </div>
      <p className="text-ts-muted mb-0">{message}</p>
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="text-center py-5">
      <div
        className="mx-auto mb-3 d-flex align-items-center justify-content-center"
        style={{
          width: 64,
          height: 64,
          borderRadius: '50%',
          background: 'rgba(220, 38, 38, 0.1)',
          color: 'var(--ts-error)',
          fontSize: '1.5rem',
        }}
      >
        <i className="fa-solid fa-triangle-exclamation" />
      </div>
      <p className="mb-3">{message}</p>
      {onRetry && (
        <button className="btn btn-ts-outline" onClick={onRetry}>
          Try Again
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  message,
  action,
}: {
  icon: string;
  title: string;
  message: string;
  action?: { label: string; to: string };
}) {
  return (
    <div className="text-center py-5">
      <div
        className="mx-auto mb-3 d-flex align-items-center justify-content-center"
        style={{
          width: 72,
          height: 72,
          borderRadius: '50%',
          background: 'rgba(14, 116, 144, 0.1)',
          color: 'var(--ts-primary)',
          fontSize: '1.6rem',
        }}
      >
        <i className={`fa-solid ${icon}`} />
      </div>
      <h5 className="mb-2">{title}</h5>
      <p className="text-ts-muted mb-3">{message}</p>
      {action && (
        <Link className="btn btn-ts-primary" to={action.to}>
          {action.label}
        </Link>
      )}
    </div>
  );
}
