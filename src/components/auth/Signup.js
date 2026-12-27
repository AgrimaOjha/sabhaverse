
import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authService } from '../../services/api';

const Signup = ({ setUser }) => {
  // Form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // UI state
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  // ---------------------------------------------
  // HANDLE SIGNUP
  // ---------------------------------------------

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    // Validate name
    if (!cleanName) {
      setError('Please enter your full name.');
      return;
    }

    // Validate email
    if (!cleanEmail) {
      setError('Please enter your email address.');
      return;
    }

    // Validate password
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
      // Register user.
      // authService.register also stores the returned token
      // and user in localStorage.

      const response = await authService.register({
        name: cleanName,
        email: cleanEmail,
        password
      });

      const signupUser = response?.data?.user;

      // -----------------------------------------
      // VERIFY AUTHENTICATION
      // -----------------------------------------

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
        // Registration may succeed even if the profile
        // verification request fails.

        if (typeof setUser === 'function' && signupUser) {
          setUser(signupUser);
        }
      }

      // Signup successful.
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

  // ---------------------------------------------
  // RENDER
  // ---------------------------------------------

  return (
    <div className="container py-5">

      <div className="row justify-content-center">

        <div className="col-md-6 col-lg-5">

          <div className="indian-border p-4 shadow-sm rounded">

            {/* HEADER */}

            <div className="lotus-header mb-4 text-center">

              <h2>Join SabhaVerse</h2>

              <p className="mb-0">
                Create your account to start exploring
                Indian Knowledge Systems.
              </p>

            </div>

            {/* ERROR MESSAGE */}

            {error && (
              <div
                className="alert alert-danger"
                role="alert"
              >
                {error}
              </div>
            )}

            {/* SIGNUP FORM */}

            <form onSubmit={handleSubmit}>

              {/* FULL NAME */}

              <div className="mb-3">

                <label
                  htmlFor="name"
                  className="form-label"
                >
                  Full Name
                </label>

                <input
                  type="text"
                  className="form-control"
                  id="name"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  required
                  disabled={loading}
                />

              </div>

              {/* EMAIL */}

              <div className="mb-3">

                <label
                  htmlFor="email"
                  className="form-label"
                >
                  Email
                </label>

                <input
                  type="email"
                  className="form-control"
                  id="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                  disabled={loading}
                />

              </div>

              {/* PASSWORD */}

              <div className="mb-3">

                <label
                  htmlFor="password"
                  className="form-label"
                >
                  Password
                </label>

                <input
                  type="password"
                  className="form-control"
                  id="password"
                  placeholder="Create a password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  minLength={6}
                  required
                  disabled={loading}
                />

                <small className="form-text text-muted">
                  Password must be at least 6 characters long.
                </small>

              </div>

              {/* CONFIRM PASSWORD */}

              <div className="mb-4">

                <label
                  htmlFor="confirmPassword"
                  className="form-label"
                >
                  Confirm Password
                </label>

                <input
                  type="password"
                  className="form-control"
                  id="confirmPassword"
                  placeholder="Confirm your password"
                  value={confirmPassword}
                  onChange={(e) =>
                    setConfirmPassword(e.target.value)
                  }
                  autoComplete="new-password"
                  required
                  disabled={loading}
                />

              </div>

              {/* SUBMIT BUTTON */}

              <button
                type="submit"
                className="btn btn-primary w-100 mb-3"
                disabled={loading}
              >

                {loading ? (
                  <>
                    <span
                      className="spinner-border spinner-border-sm me-2"
                      role="status"
                      aria-hidden="true"
                    ></span>

                    Creating Account...
                  </>
                ) : (
                  'Sign Up'
                )}

              </button>

              {/* LOGIN LINK */}

              <div className="text-center mt-3">

                <p>
                  Already have an account?{' '}

                  <Link
                    to="/login"
                    className="text-decoration-none"
                    style={{
                      color: 'var(--peacock-blue)'
                    }}
                  >
                    Login
                  </Link>

                </p>

              </div>

            </form>

          </div>

        </div>

      </div>

    </div>
  );
};

export default Signup;
