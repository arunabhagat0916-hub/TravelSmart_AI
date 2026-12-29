import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';

export default function LoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from =
    (location.state as { from?: string } | null)?.from || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }
    setLoading(true);
    const { error: err } = await signIn(email.trim(), password);
    setLoading(false);
    if (err) {
      setError(err);
      return;
    }
    navigate(from);
  };

  return (
    <div className="auth-wrapper">
      <div className="container">
        <div className="auth-card mx-auto fade-in">
          <div className="text-center mb-4">
            <div
              className="mx-auto mb-3 d-flex align-items-center justify-content-center"
              style={{
                width: 60,
                height: 60,
                borderRadius: '50%',
                background: 'rgba(14, 116, 144, 0.1)',
                color: 'var(--ts-primary)',
                fontSize: '1.4rem',
              }}
            >
              <i className="fa-solid fa-earth-americas" />
            </div>
            <h1 className="h3 mb-1">Welcome Back</h1>
            <p className="text-ts-muted mb-0">
              Sign in to access your saved trips and itineraries.
            </p>
          </div>

          {error && (
            <div className="alert alert-danger py-2 small" role="alert">
              <i className="fa-solid fa-triangle-exclamation me-2" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="mb-3">
              <label className="form-label" htmlFor="login-email">Email</label>
              <input
                id="login-email"
                type="email"
                className="form-control"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>
            <div className="mb-4">
              <label className="form-label" htmlFor="login-password">Password</label>
              <input
                id="login-password"
                type="password"
                className="form-control"
                placeholder="Your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </div>
            <button
              className="btn btn-ts-primary w-100"
              type="submit"
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" />
                  Signing in…
                </>
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          <p className="text-center text-ts-muted small mt-4 mb-0">
            New to TravelSmart AI?{' '}
            <Link to="/register" className="fw-semibold text-ts-primary">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
