
import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { signOut } from 'firebase/auth';
import { auth } from '../../firebase';
import { useTheme } from '../../context/ThemeContext';

const CATEGORIES = [
  ['Philosophy', 'philosophy'],
  ['Ayurveda', 'ayurveda'],
  ['Music', 'music'],
  ['History', 'history'],
  ['Yoga', 'yoga'],
  ['Architecture', 'architecture'],
  ['Literature', 'literature'],
  ['Science', 'science']
];

// ==================================================
// NAVBAR
// ==================================================

const Navbar = ({ user, setUser }) => {

  const [loggingOut, setLoggingOut] = useState(false);

  const location = useLocation();

  const { resolvedTheme, setTheme } = useTheme();

  const pathname = location.pathname;

  const isCategoryActive =
    pathname === '/categories' ||
    pathname.startsWith('/category/');

  const getLinkClass = (path) =>
    `nav-link sv-nav-link ${
      pathname === path ? 'is-active' : ''
    }`;

  // ==================================================
  // QUICK THEME TOGGLE
  // ==================================================

  const handleThemeToggle = () => {
    setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
  };

  // ==================================================
  // LOGOUT
  // ==================================================

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);

    localStorage.removeItem('token');
    localStorage.removeItem('user');

    if (typeof setUser === 'function') {
      setUser(null);
    }

    try {
      await signOut(auth);
    } catch (error) {
      console.warn('Firebase logout warning:', error);
    } finally {
      window.location.replace('/login');
    }
  };

  // ==================================================
  // THEME CONTROL
  // ==================================================

  const ThemeToggle = () => (
    <button
      type="button"
      className="sv-navbar__theme-toggle"
      onClick={handleThemeToggle}
      aria-label={
        resolvedTheme === 'dark'
          ? 'Switch to light theme'
          : 'Switch to dark theme'
      }
      title={
        resolvedTheme === 'dark'
          ? 'Switch to light theme'
          : 'Switch to dark theme'
      }
    >
      <i
        className={`bi ${
          resolvedTheme === 'dark'
            ? 'bi-sun-fill'
            : 'bi-moon-stars-fill'
        }`}
      />

      <span className="sv-navbar__theme-label">
        {resolvedTheme === 'dark' ? 'Light' : 'Dark'}
      </span>
    </button>
  );

  // ==================================================
  // RENDER
  // ==================================================

  return (
    <nav className="navbar navbar-expand-lg sv-navbar">

      <div className="container sv-navbar__inner">

        {/* BRAND */}

        <Link to="/" className="sv-navbar__brand">
          <span>Sabha</span>
          <span className="sv-navbar__brand-verse">Verse</span>
          <i />
        </Link>

        {/* MOBILE MENU BUTTON */}

        <button
          className="navbar-toggler sv-navbar__toggle"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#sabhaNavbar"
          aria-controls="sabhaNavbar"
          aria-expanded="false"
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon" />
        </button>

        {/* NAVIGATION */}

        <div className="collapse navbar-collapse" id="sabhaNavbar">

          <ul className="navbar-nav sv-navbar__links">

            <li className="nav-item">
              <Link className={getLinkClass('/')} to="/">
                Home
              </Link>
            </li>

            <li className="nav-item">
              <Link className={getLinkClass('/posts')} to="/posts">
                Posts
              </Link>
            </li>

            {/* CATEGORIES */}

            <li className="nav-item dropdown">

              <button
                className={`nav-link sv-nav-link dropdown-toggle ${
                  isCategoryActive ? 'is-active' : ''
                }`}
                type="button"
                data-bs-toggle="dropdown"
                aria-expanded="false"
              >
                Categories
              </button>

              <ul className="dropdown-menu sv-navbar__dropdown">

                {CATEGORIES.map(([name, slug]) => (
                  <li key={slug}>
                    <Link
                      to={`/category/${slug}`}
                      className={`dropdown-item ${
                        pathname === `/category/${slug}` ? 'active' : ''
                      }`}
                    >
                      {name}
                    </Link>
                  </li>
                ))}

                <li>
                  <hr className="dropdown-divider" />
                </li>

                <li>
                  <Link
                    to="/categories"
                    className="dropdown-item"
                  >
                    Explore all categories
                    <i className="bi bi-arrow-up-right ms-2" />
                  </Link>
                </li>

              </ul>

            </li>

            <li className="nav-item">
              <Link className={getLinkClass('/debates')} to="/debates">
                Debates
              </Link>
            </li>

            <li className="nav-item">
              <Link className={getLinkClass('/saved')} to="/saved">
                Saved
              </Link>
            </li>

            <li className="nav-item">
              <Link className={getLinkClass('/liked')} to="/liked">
                Liked
              </Link>
            </li>

          </ul>

          {/* AUTHENTICATED USER */}

          {user ? (

            <div className="sv-navbar__actions">

              <ThemeToggle />

              <Link
                to="/create-post"
                className="sv-navbar__create"
              >
                <i className="bi bi-plus-lg" />
                New Post
              </Link>

              <div className="dropdown">

                <button
                  className="sv-navbar__profile dropdown-toggle"
                  type="button"
                  data-bs-toggle="dropdown"
                  aria-expanded="false"
                  aria-label="Profile menu"
                  disabled={loggingOut}
                >
                  <i className="bi bi-person-circle" />

                  <span>
                    {user?.name || user?.displayName || 'Profile'}
                  </span>
                </button>

                <ul className="dropdown-menu dropdown-menu-end sv-navbar__dropdown sv-navbar__account">

                  <li>
                    <Link
                      to="/profile"
                      className="dropdown-item"
                    >
                      <i className="bi bi-person me-2" />
                      Profile
                    </Link>
                  </li>

                  <li>
                    <Link
                      to="/settings"
                      className="dropdown-item"
                    >
                      <i className="bi bi-gear me-2" />
                      Settings
                    </Link>
                  </li>

                  <li>
                    <hr className="dropdown-divider" />
                  </li>

                  <li>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="dropdown-item sv-navbar__logout"
                      disabled={loggingOut}
                    >
                      {loggingOut ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-2" />
                          Signing Out...
                        </>
                      ) : (
                        <>
                          <i className="bi bi-box-arrow-right me-2" />
                          Sign Out
                        </>
                      )}
                    </button>
                  </li>

                </ul>

              </div>

            </div>

          ) : (

            /* GUEST USER */

            <div className="sv-navbar__actions">

              <ThemeToggle />

              <Link to="/login" className="sv-navbar__login">
                Login
              </Link>

              <Link to="/signup" className="sv-navbar__signup">
                Join the Sabha
                <i className="bi bi-arrow-up-right" />
              </Link>

            </div>

          )}

        </div>

      </div>

    </nav>
  );
};

export default Navbar;
