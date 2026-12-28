import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authService } from '../../services/api';
import './auth-pages.css';

const Signup = ({ setUser }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName) {
      setError('Please enter your full name.');
      return;
    }

    if (!cleanEmail) {
      setError('Please enter your email address.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      const response = await authService.register({
        name: cleanName,
        email: cleanEmail,
        password,
      });

      const signupUser = response?.data?.user;

      try {
        const meResponse = await authService.getCurrentUser();

        const currentUser =
          meResponse?.data?.user ||
          meResponse?.data ||
          signupUser;

        if (typeof setUser === 'function' && currentUser) {
          setUser(currentUser);
        }
      } catch (profileError) {
        if (typeof setUser === 'function' && signupUser) {
          setUser(signupUser);
        }
      }

      navigate('/', { replace: true });
    } catch (err) {
      const message =
        err.response?.data?.message ||
        err.message ||
        'Failed to create an account. Please try again.';

      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="sv-auth-page sv-auth-page--signup">
      <div className="sv-auth-shell">

        {/* EDITORIAL INTRODUCTION */}

        <section className="sv-auth-intro">
          <span className="sv-auth-eyebrow">
            <span />
            JOIN THE COMMUNITY
          </span>

          <h1>
            Every perspective
            <em> adds to the story.</em>
          </h1>

          <p className="sv-auth-intro-description">
            Be part of a growing community exploring Indian Knowledge
            Systems, sharing ideas and keeping meaningful conversations
            alive.
          </p>

          <div className="sv-auth-knowledge-note">
            <span className="sv-auth-knowledge-symbol">सभा</span>

            <div>
              <strong>A place for thoughtful exchange</strong>
              <p>
                Discover. Discuss. Contribute.
              </p>
            </div>
          </div>
        </section>

        {/* SIGNUP CARD */}

        <section className="sv-auth-card">
          <header className="sv-auth-card-header">
            <div className="sv-auth-card-icon">
              <i className="bi bi-person-plus" aria-hidden="true" />
            </div>

            <span className="sv-auth-card-eyebrow">
              BECOME A MEMBER
            </span>

            <h2>Join SabhaVerse.</h2>

            <p>
              Create your account and start exploring.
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

            {/* FULL NAME */}

            <div className="sv-auth-field">
              <label htmlFor="signup-name">
                Full name
              </label>

              <div className="sv-auth-input-wrap">
                <i
                  className="bi bi-person sv-auth-field-icon"
                  aria-hidden="true"
                />

                <input
                  type="text"
                  id="signup-name"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  required
                  disabled={loading}
                />
              </div>
            </div>

            {/* EMAIL */}

            <div className="sv-auth-field">
              <label htmlFor="signup-email">
                Email address
              </label>

              <div className="sv-auth-input-wrap">
                <i
                  className="bi bi-envelope sv-auth-field-icon"
                  aria-hidden="true"
                />

                <input
                  type="email"
                  id="signup-email"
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
              <label htmlFor="signup-password">
                Password
              </label>

              <div className="sv-auth-input-wrap">
                <i
                  className="bi bi-lock sv-auth-field-icon"
                  aria-hidden="true"
                />

                <input
                  type={showPassword ? 'text' : 'password'}
                  id="signup-password"
                  placeholder="Create a password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  minLength={6}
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

              <small className="sv-auth-help">
                Use at least 6 characters.
              </small>
            </div>

            {/* CONFIRM PASSWORD */}

            <div className="sv-auth-field">
              <label htmlFor="signup-confirm-password">
                Confirm password
              </label>

              <div className="sv-auth-input-wrap">
                <i
                  className="bi bi-shield-lock sv-auth-field-icon"
                  aria-hidden="true"
                />

                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  id="signup-confirm-password"
                  placeholder="Enter your password again"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                  disabled={loading}
                />

                <button
                  type="button"
                  className="sv-auth-password-toggle"
                  onClick={() =>
                    setShowConfirmPassword((current) => !current)
                  }
                  aria-label={
                    showConfirmPassword
                      ? 'Hide confirm password'
                      : 'Show confirm password'
                  }
                  disabled={loading}
                >
                  <i
                    className={`bi ${
                      showConfirmPassword ? 'bi-eye-slash' : 'bi-eye'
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
                  Creating account...
                </>
              ) : (
                <>
                  Create account
                  <i className="bi bi-arrow-right" aria-hidden="true" />
                </>
              )}
            </button>

          </form>

          {/* FOOTER */}

          <div className="sv-auth-card-footer">
            <p>
              Already a member?{' '}
              <Link to="/login" className="sv-auth-text-link">
                Sign in
              </Link>
            </p>
          </div>

        </section>
      </div>
    </main>
  );
};

export default Signup;