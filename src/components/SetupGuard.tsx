import type { ReactNode } from 'react';
import { supabaseConfigured } from '../lib/supabase';

export function SetupGuard({ children }: { children: ReactNode }) {
  if (supabaseConfigured) return <>{children}</>;

  return (
    <div className="section-padding">
      <div className="container">
        <div className="auth-card mx-auto text-center fade-in">
          <div
            className="mx-auto mb-3 d-flex align-items-center justify-content-center"
            style={{
              width: 64,
              height: 64,
              borderRadius: '50%',
              background: 'rgba(245, 158, 11, 0.12)',
              color: 'var(--ts-warning)',
              fontSize: '1.5rem',
            }}
          >
            <i className="fa-solid fa-database" />
          </div>
          <h1 className="h4 mb-3">Database connection needed</h1>
          <p className="text-ts-muted mb-3">
            TravelSmart AI needs its database connection settings to run. They
            were interrupted while the project was being reset — reconnecting
            takes under a minute and your data is safe.
          </p>
          <div className="text-start small bg-ts-surface rounded-3 p-3 mb-3">
            <ol className="mb-0">
              <li className="mb-2">
                Click the <strong>database icon</strong> at the top center of
                the screen.
              </li>
              <li className="mb-2">
                Open <strong>Advanced settings</strong> and reconnect your
                Supabase database — or open the <strong>Secrets</strong> tab
                and add these two settings:
              </li>
              <li className="mb-0">
                <code>VITE_SUPABASE_URL</code> and{' '}
                <code>VITE_SUPABASE_ANON_KEY</code> (found in your Supabase
                dashboard under Settings &rarr; API).
              </li>
            </ol>
          </div>
          <p className="text-ts-muted small mb-0">
            Once reconnected, this page will load the full app automatically.
          </p>
        </div>
      </div>
    </div>
  );
}
