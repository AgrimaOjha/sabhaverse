
import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { updateProfile } from 'firebase/auth';
import { auth } from '../firebase';
import { useTheme } from '../context/ThemeContext';
import './settings-page.css';

// ==================================================
// APPEARANCE OPTIONS
// ==================================================

const THEME_OPTIONS = [
  {
    value: 'light',
    label: 'Light',
    description: 'Warm ivory and navy.',
    icon: 'bi-sun-fill'
  },
  {
    value: 'dark',
    label: 'Dark',
    description: 'Midnight navy and gold.',
    icon: 'bi-moon-stars-fill'
  },
  {
    value: 'system',
    label: 'System',
    description: 'Follow your device.',
    icon: 'bi-display'
  }
];

// ==================================================
// SETTINGS PAGE
// ==================================================

const SettingsPage = ({ user, setUser }) => {

  const navigate = useNavigate();

  const {
    theme,
    setTheme,
    resolvedTheme
  } = useTheme();

  const [displayName, setDisplayName] = useState(
    user?.displayName || user?.name || ''
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // ==================================================
  // KEEP FORM IN SYNC WITH USER
  // ==================================================

  useEffect(() => {
    setDisplayName(user?.displayName || user?.name || '');
  }, [user]);

  // ==================================================
  // AUTHENTICATION CHECK
  // ==================================================

  useEffect(() => {
    if (!user) {
      const timeout = setTimeout(() => {
        navigate('/login', { replace: true });
      }, 100);

      return () => clearTimeout(timeout);
    }
  }, [user, navigate]);

  // ==================================================
  // FORM VALIDATION
  // ==================================================

  const validateDisplayName = () => {

    const cleanedName = displayName.trim();

    if (!cleanedName) {
      return 'Please enter a display name.';
    }

    if (cleanedName.length < 2) {
      return 'Your display name must contain at least 2 characters.';
    }

    if (cleanedName.length > 40) {
      return 'Your display name cannot exceed 40 characters.';
    }

    return '';
  };

  // ==================================================
  // SAVE PROFILE
  // ==================================================

  const handleSave = async (event) => {
    event.preventDefault();

    if (loading) return;

    setError('');
    setSuccess('');

    const validationError = validateDisplayName();

    if (validationError) {
      setError(validationError);
      return;
    }

    if (!auth.currentUser) {
      setError(
        'Your Firebase session is not available. Please sign in again.'
      );
      return;
    }

    setLoading(true);

    try {
      const cleanedName = displayName.trim();

      await updateProfile(auth.currentUser, {
        displayName: cleanedName
      });

      const updatedUser = {
        ...user,
        displayName: cleanedName
      };

      localStorage.setItem('user', JSON.stringify(updatedUser));

      if (typeof setUser === 'function') {
        setUser(updatedUser);
      }

      setDisplayName(cleanedName);

      setSuccess(
        'Your display name has been updated successfully.'
      );

    } catch (err) {
      console.error('Profile update failed:', err);

      setError(
        err?.message ||
        'Unable to update your profile. Please try again.'
      );

    } finally {
      setLoading(false);
    }
  };

  // ==================================================
  // CANCEL PROFILE EDIT
  // ==================================================

  const handleCancel = () => {
    if (loading) return;

    setDisplayName(user?.displayName || user?.name || '');
    setError('');
    setSuccess('');

    navigate(-1);
  };

  // ==================================================
  // AUTHENTICATION GUARD
  // ==================================================

  if (!user) {
    return null;
  }

  const currentName = user?.displayName || user?.name || 'Member';

  const email = user?.email || 'Email not available';

  const initials = currentName
    .trim()
    .charAt(0)
    .toUpperCase() || 'S';

  // ==================================================
  // RENDER
  // ==================================================

  return (
    <div className="sv-settings-page">

      <div className="sv-settings-container">

        {/* BREADCRUMB */}

        <div className="sv-settings-breadcrumb">

          <Link to="/profile">
            <i className="bi bi-arrow-left" />
            Profile
          </Link>

          <span>/</span>

          <span>Account settings</span>

        </div>

        {/* INTRODUCTION */}

        <header className="sv-settings-intro">

          <span className="sv-settings-eyebrow">
            <i className="bi bi-sliders" />
            Your account, your space
          </span>

          <h1>Make it yours.</h1>

          <p>
            Personalise your SabhaVerse experience. Manage your profile
            and choose the appearance that feels right for you.
          </p>

        </header>

        {/* MAIN LAYOUT */}

        <div className="sv-settings-layout">

          <main className="sv-settings-main">

            {/* ==========================================
                PROFILE SETTINGS
            ========================================== */}

            <section className="sv-settings-card">

              <div className="sv-settings-card__heading">

                <span className="sv-settings-card__icon">
                  <i className="bi bi-person-gear" />
                </span>

                <div>
                  <small>Personal information</small>
                  <h2>Profile settings</h2>
                </div>

              </div>

              <p className="sv-settings-card__intro">
                Update how other members recognise you across discussions.
              </p>

              {/* FEEDBACK */}

              {error && (
                <div
                  className="sv-settings-alert sv-settings-alert--error"
                  role="alert"
                >
                  <i className="bi bi-exclamation-circle" />
                  <span>{error}</span>
                </div>
              )}

              {success && (
                <div
                  className="sv-settings-alert sv-settings-alert--success"
                  role="status"
                >
                  <i className="bi bi-check-circle" />
                  <span>{success}</span>
                </div>
              )}

              {/* DISPLAY NAME FORM */}

              <form onSubmit={handleSave}>

                <div className="sv-settings-field">

                  <div className="sv-settings-label-row">

                    <label htmlFor="sv-display-name">
                      Display name
                      <span>*</span>
                    </label>

                    <small>{displayName.length}/40</small>

                  </div>

                  <input
                    id="sv-display-name"
                    type="text"
                    value={displayName}
                    onChange={(event) => {
                      setDisplayName(event.target.value);
                      setError('');
                      setSuccess('');
                    }}
                    placeholder="Enter your public display name"
                    maxLength={40}
                    required
                    disabled={loading}
                  />

                  <small className="sv-settings-field__hint">
                    This is the name displayed alongside your contributions.
                  </small>

                </div>

                {/* PROFILE PREVIEW */}

                <div className="sv-settings-preview">

                  <span className="sv-settings-preview__label">
                    PROFILE PREVIEW
                  </span>

                  <div className="sv-settings-preview__body">

                    <span className="sv-settings-avatar">
                      {(displayName.trim().charAt(0) || 'S').toUpperCase()}
                    </span>

                    <div>
                      <strong>
                        {displayName.trim() || 'Your display name'}
                      </strong>

                      <small>SabhaVerse community member</small>
                    </div>

                  </div>

                </div>

                {/* PROFILE FORM ACTIONS */}

                <div className="sv-settings-actions">

                  <button
                    type="button"
                    className="sv-settings-cancel"
                    onClick={handleCancel}
                    disabled={loading}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="sv-settings-save"
                    disabled={
                      loading ||
                      !displayName.trim() ||
                      displayName.trim() ===
                        (user?.displayName || user?.name || '')
                    }
                  >
                    {loading ? (
                      <>
                        <span className="spinner-border spinner-border-sm" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <i className="bi bi-check2" />
                        Save changes
                      </>
                    )}
                  </button>

                </div>

              </form>

            </section>

            {/* ==========================================
                APPEARANCE SETTINGS
            ========================================== */}

            <section className="sv-settings-card sv-settings-appearance">

              <div className="sv-settings-card__heading">

                <span className="sv-settings-card__icon">
                  <i className="bi bi-palette" />
                </span>

                <div>
                  <small>Personalise your experience</small>
                  <h2>Appearance</h2>
                </div>

              </div>

              <p className="sv-settings-card__intro">
                Choose how SabhaVerse looks across your device.
                Your preference is saved automatically.
              </p>

              <div
                className="sv-theme-options"
                role="radiogroup"
                aria-label="Appearance preference"
              >

                {THEME_OPTIONS.map((option) => (

                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={theme === option.value}
                    className={`sv-theme-option ${
                      theme === option.value ? 'is-selected' : ''
                    }`}
                    onClick={() => setTheme(option.value)}
                  >

                    <span
                      className={`sv-theme-option__preview sv-theme-option__preview--${option.value}`}
                    >
                      <i className={`bi ${option.icon}`} />
                    </span>

                    <span className="sv-theme-option__details">
                      <strong>{option.label}</strong>
                      <small>{option.description}</small>
                    </span>

                    <span className="sv-theme-option__selected">
                      <i className="bi bi-check-circle-fill" />
                    </span>

                  </button>

                ))}

              </div>

              <div className="sv-theme-status" role="status">

                <i className="bi bi-info-circle" />

                <span>
                  {theme === 'system'
                    ? `System preference is active. SabhaVerse is currently using ${resolvedTheme} mode.`
                    : `You're currently using ${resolvedTheme} mode.`}
                </span>

              </div>

            </section>

            {/* ==========================================
                ACCOUNT INFORMATION
            ========================================== */}

            <section className="sv-settings-card sv-settings-account">

              <div className="sv-settings-card__heading">

                <span className="sv-settings-card__icon">
                  <i className="bi bi-shield-lock" />
                </span>

                <div>
                  <small>Account information</small>
                  <h2>Account details</h2>
                </div>

              </div>

              <div className="sv-settings-detail">

                <div>
                  <span>Email address</span>
                  <strong>{email}</strong>
                </div>

                <span className="sv-settings-readonly">
                  <i className="bi bi-lock" />
                  Read only
                </span>

              </div>

              <div className="sv-settings-detail">

                <div>
                  <span>Account display name</span>
                  <strong>{currentName}</strong>
                </div>

                <span className="sv-settings-editable">
                  <i className="bi bi-pencil" />
                  Editable above
                </span>

              </div>

            </section>

          </main>

          {/* ==========================================
              SIDEBAR
          ========================================== */}

          <aside className="sv-settings-sidebar">

            {/* PROFILE CARD */}

            <section className="sv-settings-sidebar-card">

              <span className="sv-settings-sidebar-eyebrow">
                YOUR COMMUNITY PROFILE
              </span>

              <div className="sv-settings-large-avatar">
                {initials}
              </div>

              <h3>{currentName}</h3>

              <p>{email}</p>

              <span className="sv-settings-member-label">
                <i className="bi bi-patch-check" />
                SabhaVerse member
              </span>

            </section>

            {/* APPEARANCE SHORTCUT */}

            <section className="sv-settings-sidebar-card">

              <div className="sv-settings-sidebar-heading">

                <span>
                  <i className="bi bi-moon-stars" />
                </span>

                <div>
                  <small>Current appearance</small>
                  <h3>{resolvedTheme === 'dark' ? 'Dark mode' : 'Light mode'}</h3>
                </div>

              </div>

              <p>
                Your appearance preference is applied throughout
                the SabhaVerse experience.
              </p>

            </section>

            {/* PRIVACY NOTE */}

            <section className="sv-settings-sidebar-card">

              <div className="sv-settings-sidebar-heading">

                <span>
                  <i className="bi bi-shield-check" />
                </span>

                <div>
                  <small>Account privacy</small>
                  <h3>Your information matters.</h3>
                </div>

              </div>

              <p>
                Your account details help identify your contributions
                and maintain your community profile.
              </p>

            </section>

            {/* PROFILE LINK */}

            <Link
              to="/profile"
              className="sv-settings-sidebar-link"
            >
              View your profile
              <i className="bi bi-arrow-up-right" />
            </Link>

          </aside>

        </div>

      </div>

    </div>
  );
};

export default SettingsPage;
