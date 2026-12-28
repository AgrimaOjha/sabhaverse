import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authService } from '../../services/api';
import './auth-pages.css';

const Login = ({ setUser }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await authService.login({
        email: email.trim().toLowerCase(),
        password,
      });

      try {
        const meResponse = await authService.getCurrentUser();

        const currentUser =
          meResponse?.data?.user ||
          meResponse?.data ||
          response?.data?.user;

        if (typeof setUser === 'function' && currentUser) {
          setUser(currentUser);
        }
      } catch (meError) {
        const fallbackUser = response?.data?.user;

        if (typeof setUser === 'function' && fallbackUser) {
          setUser(fallbackUser);
        }
      }

      navigate('/', { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Failed to log in. Please check your credentials.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setLoading(true);

    try {
      setError(
        'Google sign-in is not connected to the custom backend yet.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="sv-auth-page sv-auth-page--login">
      <div className="sv-auth-shell">

        {/* EDITORIAL INTRODUCTION */}

        <section className="sv-auth-intro">
          <span className="sv-auth-eyebrow">
            <span />
            A SABHAVERSE ACCOUNT
          </span>

          <h1>
            Ideas grow when
            <em> we explore them.</em>
          </h1>

          <p className="sv-auth-intro-description">
            Return to a space where knowledge meets curiosity.
            Discover Indian Knowledge Systems, exchange perspectives
            and continue meaningful conversations.
          </p>

          <div className="sv-auth-knowledge-note">
            <span className="sv-auth-knowledge-symbol">विद्या</span>

            <div>
              <strong>The pursuit of knowledge</strong>
              <p>
                A living tradition, carried forward through conversation.
              </p>
            </div>
          </div>
        </section>

        {/* LOGIN CARD */}

        <section className="sv-auth-card">
          <header className="sv-auth-card-header">
            <div className="sv-auth-card-icon">
              <i className="bi bi-person-circle" aria-hidden="true" />
            </div>

            <span className="sv-auth-card-eyebrow">
              MEMBER ACCESS
            </span>

            <h2>Welcome back.</h2>

            <p>
              Sign in to continue your SabhaVerse journey.
            </p>
          </header>

          {error && (
            <div
              className="sv-auth-alert"
              role="alert"
              aria-live="polite"
            >
              <i className="bi bi-info-circle" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="sv-auth-form">

            {/* EMAIL */}

            <div className="sv-auth-field">
              <label htmlFor="login-email">
                Email address
              </label>

              <div className="sv-auth-input-wrap">
                <i
                  className="bi bi-envelope sv-auth-field-icon"
                  aria-hidden="true"
                />

                <input
                  type="email"
                  id="login-email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                  disabled={loading}
                />
              </div>
            </div>

            {/* PASSWORD */}

            <div className="sv-auth-field">
              <div className="sv-auth-label-row">
                <label htmlFor="login-password">
                  Password
                </label>

                <Link
                  to="/forgot-password"
                  className="sv-auth-text-link"
                >
                  Forgot password?
                </Link>
              </div>

              <div className="sv-auth-input-wrap">
                <i
                  className="bi bi-lock sv-auth-field-icon"
                  aria-hidden="true"
                />

                <input
                  type={showPassword ? 'text' : 'password'}
                  id="login-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                  disabled={loading}
                />

                <button
                  type="button"
                  className="sv-auth-password-toggle"
                  onClick={() => setShowPassword((current) => !current)}
                  aria-label={
                    showPassword ? 'Hide password' : 'Show password'
                  }
                  disabled={loading}
                >
                  <i
                    className={`bi ${
                      showPassword ? 'bi-eye-slash' : 'bi-eye'
                    }`}
                    aria-hidden="true"
                  />
                </button>
              </div>
            </div>

            {/* SUBMIT */}

            <button
              type="submit"
              className="sv-auth-submit"
              disabled={loading}
            >
              {loading ? (
                <>
                  <span
                    className="spinner-border spinner-border-sm"
                    aria-hidden="true"
                  />
                  Signing in...
                </>
              ) : (
                <>
                  Sign in
                  <i className="bi bi-arrow-right" aria-hidden="true" />
                </>
              )}
            </button>

            {/* DIVIDER */}

            <div className="sv-auth-divider">
              <span>OR</span>
            </div>

            {/* GOOGLE */}

            <button
              type="button"
              className="sv-auth-google"
              onClick={handleGoogleSignIn}
              disabled={loading}
            >
              <i className="bi bi-google" aria-hidden="true" />
              Continue with Google
            </button>

            <p className="sv-auth-provider-note">
              Google authentication is not yet enabled.
            </p>

          </form>

          {/* FOOTER */}

          <div className="sv-auth-card-footer">
            <p>
              New to SabhaVerse?{' '}
              <Link to="/signup" className="sv-auth-text-link">
                Create an account
              </Link>
            </p>
          </div>

        </section>
      </div>
    </main>
  );
};

export default Login;