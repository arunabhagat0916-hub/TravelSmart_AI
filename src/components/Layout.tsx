import { useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';

declare global {
  interface Window {
    bootstrap?: {
      Collapse: {
        getOrCreateInstance: (el: Element) => { hide: () => void };
      };
    };
  }
}

export function Navbar() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const collapseEl = document.getElementById('mainNav');
    if (!collapseEl) return;
    const handler = () => {
      const shown = collapseEl.classList.contains('show');
      if (shown && window.bootstrap) {
        window.bootstrap.Collapse.getOrCreateInstance(collapseEl).hide();
      }
    };
    collapseEl.addEventListener('click', handler);
    return () => collapseEl.removeEventListener('click', handler);
  }, []);

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const links = [
    { to: '/', label: 'Home', end: true },
    { to: '/destinations', label: 'Explore Destinations' },
    { to: '/planner', label: 'AI Trip Planner' },
    { to: '/budget', label: 'Budget Estimator' },
    { to: '/analytics', label: 'Travel Analytics' },
    { to: '/about', label: 'About' },
  ];

  return (
    <nav className="navbar navbar-expand-lg sticky-top ts-navbar py-2">
      <div className="container">
        <Link className="navbar-brand" to="/">
          <i className="fa-solid fa-earth-americas me-2" />
          TravelSmart AI
        </Link>
        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#mainNav"
          aria-controls="mainNav"
          aria-expanded="false"
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon" />
        </button>
        <div className="collapse navbar-collapse" id="mainNav">
          <ul className="navbar-nav ms-auto align-items-lg-center gap-lg-1">
            {links.map((l) => (
              <li className="nav-item" key={l.to}>
                <NavLink
                  to={l.to}
                  end={l.end}
                  className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
                >
                  {l.label}
                </NavLink>
              </li>
            ))}
            {user ? (
              <li className="nav-item dropdown ms-lg-2">
                <button
                  className="btn btn-ts-primary dropdown-toggle"
                  data-bs-toggle="dropdown"
                  aria-expanded="false"
                >
                  <i className="fa-solid fa-user me-2" />
                  {user.email?.split('@')[0]}
                </button>
                <ul className="dropdown-menu dropdown-menu-end">
                  <li>
                    <Link className="dropdown-item" to="/trips">
                      <i className="fa-solid fa-suitcase-rolling me-2" />
                      My Trips
                    </Link>
                  </li>
                  <li>
                    <button className="dropdown-item" onClick={handleSignOut}>
                      <i className="fa-solid fa-right-from-bracket me-2" />
                      Logout
                    </button>
                  </li>
                </ul>
              </li>
            ) : (
              <li className="nav-item ms-lg-2">
                <Link to="/login" className="btn btn-ts-primary">
                  <i className="fa-solid fa-right-to-bracket me-2" />
                  Login / Register
                </Link>
              </li>
            )}
          </ul>
        </div>
      </div>
    </nav>
  );
}

export function Footer() {
  return (
    <footer className="ts-footer">
      <div className="container">
        <div className="row gy-4">
          <div className="col-lg-4">
            <h5 className="footer-heading">
              <i className="fa-solid fa-earth-americas me-2" />
              TravelSmart AI
            </h5>
            <p>
              Intelligent travel planning powered by AI. Discover destinations,
              build personalized itineraries, and estimate budgets in minutes.
            </p>
          </div>
          <div className="col-6 col-lg-2">
            <h6 className="footer-heading">Explore</h6>
            <ul className="list-unstyled d-grid gap-2 mb-0">
              <li><Link to="/destinations">Destinations</Link></li>
              <li><Link to="/planner">Trip Planner</Link></li>
              <li><Link to="/budget">Budget Estimator</Link></li>
              <li><Link to="/analytics">Analytics</Link></li>
            </ul>
          </div>
          <div className="col-6 col-lg-2">
            <h6 className="footer-heading">Company</h6>
            <ul className="list-unstyled d-grid gap-2 mb-0">
              <li><Link to="/about">About Us</Link></li>
              <li><Link to="/login">Login</Link></li>
              <li><Link to="/register">Register</Link></li>
            </ul>
          </div>
          <div className="col-lg-4">
            <h6 className="footer-heading">Contact</h6>
            <ul className="list-unstyled d-grid gap-2 mb-0">
              <li><i className="fa-solid fa-envelope me-2" />hello@travelsmart.ai</li>
              <li><i className="fa-solid fa-phone me-2" />+1 (555) 010-2030</li>
              <li>
                <i className="fa-solid fa-location-dot me-2" />
                42 Explorer Lane, Wanderlust City
              </li>
            </ul>
          </div>
        </div>
        <hr className="border-light opacity-25 mt-4" />
        <p className="mb-0 small text-center">
          &copy; {new Date().getFullYear()} TravelSmart AI. All prices shown are
          estimates, not guaranteed live prices.
        </p>
      </div>
    </footer>
  );
}
