
import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { debateService } from '../../services/api';
import './debate-detail.css';
import DiscussionIntelligence from '../ai/DiscussionIntelligence';
// ==================================================
// DEBATE GUIDELINES
// ==================================================

const GUIDELINES = [
  'Focus on ideas, not individuals.',
  'Provide evidence for your claims.',
  'Respect different viewpoints.',
  'Avoid logical fallacies.',
  'Acknowledge valid arguments from others.'
];

// ==================================================
// HELPER FUNCTIONS
// ==================================================

const formatDate = (date) => {
  if (!date) return 'Recently';

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return 'Recently';
  }

  return parsedDate.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
};

const getRoleName = (role) => {
  const normalizedRole = String(role || 'NEUTRAL').toUpperCase();

  if (normalizedRole === 'PROPONENT') return 'Proponent';
  if (normalizedRole === 'OPPONENT') return 'Opponent';

  return 'Neutral';
};

const getStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem('user') || 'null');
  } catch {
    return null;
  }
};

const ROLE_OPTIONS = [
  {
    value: 'PROPONENT',
    label: 'Proponent',
    description: 'I support this proposition.',
    icon: 'bi-check-circle'
  },
  {
    value: 'OPPONENT',
    label: 'Opponent',
    description: 'I challenge this proposition.',
    icon: 'bi-x-circle'
  },
  {
    value: 'NEUTRAL',
    label: 'Neutral',
    description: 'I offer a balanced perspective.',
    icon: 'bi-scale'
  }
];

// ==================================================
// LOADING STATE
// ==================================================

const DebateLoading = () => (
  <div className="sv-debate-loading">
    <div className="spinner-border" role="status">
      <span className="visually-hidden">Loading...</span>
    </div>
    <p>Preparing the debate...</p>
  </div>
);

// ==================================================
// ERROR STATE
// ==================================================

const DebateError = ({ message }) => (
  <div className="sv-debate-error">
    <div className="sv-debate-error__icon">
      <i className="bi bi-exclamation-circle" />
    </div>

    <h2>We couldn't open this debate</h2>

    <p>{message || 'Debate not found.'}</p>

    <Link to="/debates" className="sv-debate-button">
      <i className="bi bi-arrow-left" />
      Back to debates
    </Link>
  </div>
);

// ==================================================
// PARTICIPATION STATISTIC
// ==================================================

const RoleStatistic = ({ role, count }) => (
  <div className={`sv-role-stat sv-role-stat--${role.toLowerCase()}`}>
    <div className="sv-role-stat__top">
      <span className="sv-role-stat__dot" />
      <span>{role}</span>
    </div>

    <strong>{count}</strong>

    <small>
      {count === 1 ? 'contribution' : 'contributions'}
    </small>
  </div>
);

// ==================================================
// ARGUMENT CARD
// ==================================================

const ArgumentCard = ({ reply }) => {
  const roleName = getRoleName(reply.role);
  const roleClass = roleName.toLowerCase();

  const authorName =
    reply.author?.name || 'Community member';

  const avatarInitial = authorName.charAt(0).toUpperCase();

  return (
    <article className={`sv-argument-card sv-argument-card--${roleClass}`}>

      <div className="sv-argument-card__header">

        <div className="sv-argument-card__author">

          <div className="sv-argument-avatar">
            {avatarInitial}
          </div>

          <div>
            <strong>{authorName}</strong>

            <span className={`sv-role-badge sv-role-badge--${roleClass}`}>
              {roleName}
            </span>
          </div>

        </div>

        <time dateTime={reply.createdAt}>
          {formatDate(reply.createdAt)}
        </time>

      </div>

      <div className="sv-argument-card__content">
        {reply.content}
      </div>

    </article>
  );
};

// ==================================================
// MAIN DEBATE DETAIL
// ==================================================

const DebateDetail = () => {

  const { id } = useParams();
  const navigate = useNavigate();

  const [debate, setDebate] = useState(null);
  const [relatedDebates, setRelatedDebates] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitError, setSubmitError] = useState('');

  const [content, setContent] = useState('');
  const [role, setRole] = useState('NEUTRAL');

  const [submitting, setSubmitting] = useState(false);

  // Author-only debate deletion
  const [deletingDebate, setDeletingDebate] = useState(false);
  const [deleteDebateError, setDeleteDebateError] = useState('');

  const currentUserId = getStoredUser()?.id;

  const isDebateOwner = Boolean(
    currentUserId &&
    debate?.author?.id &&
    String(currentUserId) === String(debate.author.id)
  );

  // ==================================================
  // FETCH DEBATE FROM DATABASE
  // ==================================================

  useEffect(() => {
    let active = true;

    const fetchDebate = async () => {
      setLoading(true);
      setError('');
      setDeleteDebateError('');

      try {
        const results = await Promise.allSettled([
          debateService.getDebateById(id),
          debateService.getAllDebates(1, 20)
        ]);

        if (!active) return;

        const debateResult = results[0];

        if (debateResult.status === 'rejected') {
          setError(
            debateResult.reason.response?.data?.message ||
            'Unable to load this debate.'
          );

          setDebate(null);
          setLoading(false);
          return;
        }

        const fetchedDebate = debateResult.value.data;

        if (!fetchedDebate?.id) {
          setError('The requested debate could not be found.');
          setDebate(null);
          setLoading(false);
          return;
        }

        setDebate({
          ...fetchedDebate,
          replies: Array.isArray(fetchedDebate.replies)
            ? fetchedDebate.replies
            : []
        });

        const debateList =
          results[1].status === 'fulfilled'
            ? results[1].value.data?.debates || []
            : [];

        setRelatedDebates(
          debateList
            .filter((item) =>
              item.category === fetchedDebate.category &&
              item.id !== fetchedDebate.id
            )
            .slice(0, 5)
        );

      } catch (err) {
        if (!active) return;

        console.error('Fetch debate error:', err);

        setError(
          err.response?.data?.message ||
          'Unable to load this debate.'
        );

      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchDebate();

    return () => {
      active = false;
    };

  }, [id]);

  // ==================================================
  // DELETE DEBATE — AUTHOR ONLY
  // ==================================================

  const handleDeleteDebate = async () => {
    if (!isDebateOwner || !debate || deletingDebate) return;

    const confirmed = window.confirm(
      `Delete "${debate.title}"?\n\nAll replies in this debate will also be permanently deleted. This action cannot be undone.`
    );

    if (!confirmed) return;

    if (!localStorage.getItem('token')) {
      navigate('/login');
      return;
    }

    setDeletingDebate(true);
    setDeleteDebateError('');

    try {
      await debateService.deleteDebate(debate.id);
      navigate('/debates', { replace: true });
    } catch (err) {
      setDeleteDebateError(
        err.response?.data?.message ||
        err.message ||
        'Unable to delete this debate. Please try again.'
      );
    } finally {
      setDeletingDebate(false);
    }
  };

  // ==================================================
  // SUBMIT A DEBATE ARGUMENT
  // ==================================================

  const handleSubmit = async (event) => {
    event.preventDefault();

    setSubmitError('');

    if (!content.trim()) {
      setSubmitError(
        'Please write your argument before submitting.'
      );
      return;
    }

    if (!localStorage.getItem('token')) {
      navigate('/login');
      return;
    }

    setSubmitting(true);

    try {
      const response = await debateService.addReply(id, {
        content: content.trim(),
        role
      });

      const newReply = response.data;

      if (!newReply?.id) {
        throw new Error(
          'The server did not confirm your response.'
        );
      }

      setDebate((previous) => ({
        ...previous,
        replies: [
          ...(previous.replies || []),
          newReply
        ]
      }));

      setContent('');
      setRole('NEUTRAL');

    } catch (err) {
      console.error('Debate response failed:', err);

      setSubmitError(
        err.response?.data?.message ||
        err.message ||
        'Unable to submit your response. Please try again.'
      );

    } finally {
      setSubmitting(false);
    }
  };

  // ==================================================
  // DERIVED DATA
  // ==================================================

  const replies = debate?.replies || [];

  const countByRole = (selectedRole) => (
    replies.filter(
      (reply) => reply.role === selectedRole
    ).length
  );

  const category = debate?.category || 'General';

  // ==================================================
  // LOADING / ERROR
  // ==================================================

  if (loading) {
    return <DebateLoading />;
  }

  if (error || !debate) {
    return (
      <div className="sv-debate-detail">
        <div className="sv-debate-container">
          <DebateError message={error} />
        </div>
      </div>
    );
  }

  // ==================================================
  // MAIN UI
  // ==================================================

  return (
    <div className="sv-debate-detail">

      <div className="sv-debate-container">

        {/* BREADCRUMB */}

        <div className="sv-debate-breadcrumb">
          <Link to="/debates">
            <i className="bi bi-arrow-left" />
            All debates
          </Link>

          <span>/</span>

          <span>{category}</span>
        </div>

        <div className="sv-debate-layout">

          {/* ==========================================
              MAIN CONTENT
          ========================================== */}

          <main className="sv-debate-main">

            {/* DEBATE INTRODUCTION */}

            <header className="sv-debate-header">

              <div className="sv-debate-header__meta">

                <Link
                  to={`/category/${category.toLowerCase()}`}
                  className="sv-debate-category"
                >
                  {category}
                </Link>

                <time dateTime={debate.createdAt}>
                  {formatDate(debate.createdAt)}
                </time>

              </div>

              <span className="sv-debate-eyebrow">
                <i className="bi bi-chat-square-quote" />
                The floor is open
              </span>

              <h1>{debate.title}</h1>

              <div className="sv-debate-author">

                <div className="sv-debate-author__avatar">
                  {(debate.author?.name || '?')
                    .charAt(0)
                    .toUpperCase()}
                </div>

                <div className="sv-debate-author__details">

                  <strong>
                    {debate.author?.name || 'Community member'}
                  </strong>

                  <span>
                    Debate creator

                    {typeof debate.author?.reputation === 'number' &&
                      ` · Reputation: ${debate.author.reputation}`}
                  </span>

                </div>

                <span className="sv-debate-author__label">
                  <i className="bi bi-patch-check" />
                  Community debate
                </span>

              </div>

            </header>

            {/* AUTHOR-ONLY DEBATE ACTIONS */}

            {isDebateOwner && (
              <div className="sv-debate-owner-actions">
                <span>
                  <i className="bi bi-person-check" />
                  Your debate
                </span>

                <button
                  type="button"
                  className="sv-debate-delete-trigger"
                  onClick={handleDeleteDebate}
                  disabled={deletingDebate || submitting}
                >
                  <i className="bi bi-trash3" />
                  {deletingDebate ? 'Deleting...' : 'Delete debate'}
                </button>
              </div>
            )}

            {isDebateOwner && deleteDebateError && (
              <div className="sv-debate-delete-error" role="alert">
                <i className="bi bi-exclamation-circle" />
                {deleteDebateError}
              </div>
            )}

            {/* DEBATE DESCRIPTION */}

            <section className="sv-debate-description">

              <span className="sv-debate-description__label">
                The question before us
              </span>

              <p>{debate.description}</p>

            </section>

            {/* PARTICIPATION OVERVIEW */}

            <section className="sv-debate-stats">

              <div className="sv-debate-section-heading">
                <div>
                  <span className="sv-debate-section-eyebrow">
                    Participation
                  </span>

                  <h2>Perspectives so far</h2>
                </div>

                <span className="sv-debate-total">
                  {replies.length}{' '}
                  {replies.length === 1 ? 'response' : 'responses'}
                </span>
              </div>


              <div className="sv-role-stats-grid">

                <RoleStatistic
                  role="Proponent"
                  count={countByRole('PROPONENT')}
                />

                <RoleStatistic
                  role="Opponent"
                  count={countByRole('OPPONENT')}
                />

                <RoleStatistic
                  role="Neutral"
                  count={countByRole('NEUTRAL')}
                />

              </div>

            </section>

            {/* ARGUMENT COMPOSER */}

            <section className="sv-argument-composer">

              <div className="sv-debate-section-heading">
                <div>
                  <span className="sv-debate-section-eyebrow">
                    Add your perspective
                  </span>

                  <h2>Join the discussion</h2>

                  <p>
                    Choose a position and explain the reasoning behind it.
                  </p>
                </div>
              </div>

              <form
                onSubmit={handleSubmit}
                className="sv-argument-form"
              >

                {submitError && (
                  <div className="sv-argument-error" role="alert">
                    <i className="bi bi-exclamation-circle" />
                    {submitError}
                  </div>
                )}

                <fieldset className="sv-role-selector">

                  <legend>Choose your stance</legend>

                  <div className="sv-role-selector__options">

                    {ROLE_OPTIONS.map((option) => (
                      <label
                        key={option.value}
                        className={`sv-role-option sv-role-option--${option.value.toLowerCase()} ${
                          role === option.value ? 'selected' : ''
                        }`}
                      >

                        <input
                          type="radio"
                          name="role"
                          value={option.value}
                          checked={role === option.value}
                          onChange={(event) => setRole(event.target.value)}
                        />

                        <span className="sv-role-option__icon">
                          <i className={`bi ${option.icon}`} />
                        </span>

                        <span className="sv-role-option__text">
                          <strong>{option.label}</strong>
                          <small>{option.description}</small>
                        </span>

                        <span className="sv-role-option__check">
                          <i className="bi bi-check-circle-fill" />
                        </span>

                      </label>
                    ))}

                  </div>

                </fieldset>

                <div className="sv-argument-input">

                  <label htmlFor="sv-argument-content">
                    Your argument
                  </label>

                  <textarea
                    id="sv-argument-content"
                    rows="6"
                    value={content}
                    onChange={(event) => setContent(event.target.value)}
                    placeholder="Explain your perspective. Support your position with reasoning, examples or evidence..."
                    required
                  />

                  <div className="sv-argument-input__footer">
                    <span>
                      <i className="bi bi-lightbulb" />
                      Keep your argument thoughtful and constructive.
                    </span>

                    <span>{content.length} characters</span>
                  </div>

                </div>

                <div className="sv-argument-form__actions">

                  <span>
                    <i className="bi bi-shield-check" />
                    Respectful discussion matters.
                  </span>

                  <button
                    type="submit"
                    className="sv-debate-button"
                    disabled={submitting || !content.trim()}
                  >
                    {submitting ? (
                      <>
                        <span className="spinner-border spinner-border-sm" />
                        Submitting...
                      </>
                    ) : (
                      <>
                        Submit argument
                        <i className="bi bi-arrow-up-right" />
                      </>
                    )}
                  </button>

                </div>

              </form>

            </section>
            {/* SABHA AI — DEBATE INTELLIGENCE */}

<DiscussionIntelligence
  type="debate"
  discussionId={debate.id}
/>

            {/* COMMUNITY ARGUMENTS */}

            <section className="sv-community-arguments">

              <div className="sv-debate-section-heading">
                <div>
                  <span className="sv-debate-section-eyebrow">
                    From the community
                  </span>

                  <h2>Community arguments</h2>

                  <p>
                    Explore the perspectives shared by participants.
                  </p>
                </div>

                <span className="sv-debate-total">
                  {replies.length}{' '}
                  {replies.length === 1 ? 'response' : 'responses'}
                </span>
              </div>

              {replies.length === 0 ? (

                <div className="sv-no-arguments">

                  <div className="sv-no-arguments__icon">
                    <i className="bi bi-chat-square-text" />
                  </div>

                  <h3>The conversation is waiting for you.</h3>

                  <p>
                    Be the first to share a perspective.
                    Meaningful debates begin with thoughtful arguments.
                  </p>

                </div>

              ) : (

                <div className="sv-arguments-list">

                  {replies.map((reply) => (
                    <ArgumentCard
                      key={reply.id}
                      reply={reply}
                    />
                  ))}

                </div>

              )}

            </section>

          </main>

          {/* ==========================================
              SIDEBAR
          ========================================== */}

          <aside className="sv-debate-sidebar">

            {/* GUIDELINES */}

            <section className="sv-sidebar-card">

              <div className="sv-sidebar-card__heading">
                <span className="sv-sidebar-card__icon">
                  <i className="bi bi-journal-check" />
                </span>

                <div>
                  <span>For every participant</span>
                  <h3>Debate guidelines</h3>
                </div>
              </div>

              <ul className="sv-guidelines-list">

                {GUIDELINES.map((guideline, index) => (
                  <li key={guideline}>
                    <span>{String(index + 1).padStart(2, '0')}</span>
                    {guideline}
                  </li>
                ))}

              </ul>

            </section>

            {/* RELATED DEBATES */}

            <section className="sv-sidebar-card">

              <div className="sv-sidebar-card__heading">
                <span className="sv-sidebar-card__icon">
                  <i className="bi bi-collection" />
                </span>

                <div>
                  <span>Continue exploring</span>
                  <h3>Related debates</h3>
                </div>
              </div>

              {relatedDebates.length === 0 ? (

                <div className="sv-related-empty">
                  <p>No related debates available yet.</p>

                  <Link to="/debates" className="sv-sidebar-link">
                    Explore all debates
                    <i className="bi bi-arrow-right" />
                  </Link>
                </div>

              ) : (

                <div className="sv-related-list">

                  {relatedDebates.map((item) => (
                    <Link
                      key={item.id}
                      to={`/debate/${item.id}`}
                      className="sv-related-item"
                    >

                      <span className="sv-related-item__category">
                        {item.category || 'Debate'}
                      </span>

                      <strong>{item.title}</strong>

                      <span className="sv-related-item__footer">
                        {item._count?.replies ?? 0}{' '}
                        {item._count?.replies === 1 ? 'reply' : 'replies'}

                        <i className="bi bi-arrow-up-right" />
                      </span>

                    </Link>
                  ))}

                </div>

              )}

            </section>

            {/* BACK TO DEBATES */}

            <Link
              to="/debates"
              className="sv-sidebar-back"
            >
              <i className="bi bi-arrow-left" />
              Browse all debates
            </Link>

          </aside>

        </div>

      </div>

    </div>
  );
};

export default DebateDetail;