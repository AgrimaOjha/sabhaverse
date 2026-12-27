
import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { savedPostService } from '../services/api';
import './saved-posts.css';

// ==================================================
// HELPERS
// ==================================================

const formatDate = (date) => {
  if (!date) return 'Recently saved';

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return 'Recently saved';

  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
};

const getErrorMessage = (error) => (
  error.response?.data?.message ||
  error.message ||
  'Something went wrong. Please try again.'
);

const getPostExcerpt = (content, maxLength = 175) => {
  if (!content) return 'No preview available for this discussion.';

  const cleanContent = String(content).trim();

  if (cleanContent.length <= maxLength) {
    return cleanContent;
  }

  return `${cleanContent.slice(0, maxLength).trim()}...`;
};

// Supports both flattened saved-post records and records
// containing a nested `post` object.
const normalizeSavedPosts = (responseData) => {
  const records = Array.isArray(responseData?.savedPosts)
    ? responseData.savedPosts
    : Array.isArray(responseData?.posts)
      ? responseData.posts
      : Array.isArray(responseData)
        ? responseData
        : [];

  return records
    .map((record) => {
      const post = record?.post || record;

      if (!post?.id) return null;

      return {
        ...post,
        savedAt:
          record?.savedAt ||
          record?.createdAt ||
          post?.savedAt ||
          post?.createdAt
      };
    })
    .filter(Boolean);
};

// ==================================================
// SAVED POSTS PAGE
// ==================================================

const SavedPosts = () => {

  const navigate = useNavigate();

  const [savedPosts, setSavedPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [removingIds, setRemovingIds] = useState(() => new Set());

  const isAuthenticated = Boolean(localStorage.getItem('token'));

  // ==================================================
  // FETCH SAVED POSTS FROM DATABASE
  // ==================================================

  const fetchSavedPosts = useCallback(async () => {

    if (!localStorage.getItem('token')) {
      setSavedPosts([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await savedPostService.getSavedPosts();

      const posts = normalizeSavedPosts(response.data);

      setSavedPosts(posts);

    } catch (err) {
      console.error('Failed to fetch saved posts:', err);

      setError(getErrorMessage(err));

    } finally {
      setLoading(false);
    }

  }, []);

  useEffect(() => {
    fetchSavedPosts();
  }, [fetchSavedPosts]);

  // ==================================================
  // REMOVE A POST FROM SAVED COLLECTION
  // ==================================================

  const handleRemoveSavedPost = async (postId) => {

    if (removingIds.has(postId)) return;

    if (!localStorage.getItem('token')) {
      navigate('/login');
      return;
    }

    setError('');

    setRemovingIds((previous) => {
      const next = new Set(previous);
      next.add(postId);
      return next;
    });

    try {
      await savedPostService.removeSavedPost(postId);

      // Update the page immediately after successful removal.
      setSavedPosts((previous) =>
        previous.filter(
          (post) => String(post.id) !== String(postId)
        )
      );

    } catch (err) {
      console.error('Failed to remove saved post:', err);

      setError(getErrorMessage(err));

    } finally {
      setRemovingIds((previous) => {
        const next = new Set(previous);
        next.delete(postId);
        return next;
      });
    }
  };

  // ==================================================
  // LOADING STATE
  // ==================================================

  if (loading) {
    return (
      <div className="sv-saved-page">

        <div className="sv-saved-container">

          <header className="sv-saved-header">
            <span className="sv-saved-eyebrow">
              <i className="bi bi-bookmark-heart" />
              Your personal collection
            </span>

            <h1>Your saved discussions.</h1>

            <p>
              A collection of ideas worth returning to.
            </p>
          </header>

          <div className="sv-saved-loading">

            <span className="spinner-border" role="status">
              <span className="visually-hidden">
                Loading saved discussions...
              </span>
            </span>

            <p>Gathering your saved discussions...</p>

          </div>

        </div>

      </div>
    );
  }

  // ==================================================
  // NOT AUTHENTICATED
  // ==================================================

  if (!isAuthenticated) {
    return (
      <div className="sv-saved-page">

        <div className="sv-saved-container">

          <header className="sv-saved-header">
            <span className="sv-saved-eyebrow">
              <i className="bi bi-bookmark-heart" />
              Your personal collection
            </span>

            <h1>Your saved discussions.</h1>

            <p>
              Sign in to access your personal collection of discussions.
            </p>
          </header>

          <section className="sv-saved-empty">

            <div className="sv-saved-empty__icon">
              <i className="bi bi-bookmark-lock" />
            </div>

            <span className="sv-saved-empty__eyebrow">
              Your collection
            </span>

            <h2>Sign in to see your saved posts.</h2>

            <p>
              Your bookmarked discussions are connected to your account.
              Sign in to continue exploring your collection.
            </p>

            <Link to="/login" className="sv-saved-button">
              Login to continue
              <i className="bi bi-arrow-right" />
            </Link>

          </section>

        </div>

      </div>
    );
  }

  // ==================================================
  // ERROR STATE
  // ==================================================

  if (error && savedPosts.length === 0) {
    return (
      <div className="sv-saved-page">

        <div className="sv-saved-container">

          <header className="sv-saved-header">
            <span className="sv-saved-eyebrow">
              <i className="bi bi-bookmark-heart" />
              Your personal collection
            </span>

            <h1>Your saved discussions.</h1>

            <p>
              Your collection of meaningful ideas and conversations.
            </p>
          </header>

          <section className="sv-saved-error">

            <span>
              <i className="bi bi-exclamation-circle" />
            </span>

            <h2>We couldn't load your collection.</h2>

            <p>{error}</p>

            <button
              type="button"
              className="sv-saved-button"
              onClick={fetchSavedPosts}
            >
              <i className="bi bi-arrow-clockwise" />
              Try again
            </button>

          </section>

        </div>

      </div>
    );
  }

  // ==================================================
  // EMPTY STATE
  // ==================================================

  return (
    <div className="sv-saved-page">

      <div className="sv-saved-container">

        {/* ==========================================
            PAGE HEADER
        ========================================== */}

        <header className="sv-saved-header">

          <div className="sv-saved-header__top">

            <div>

              <span className="sv-saved-eyebrow">
                <i className="bi bi-bookmark-heart" />
                Your personal collection
              </span>

              <h1>Ideas worth keeping.</h1>

              <p>
                A personal space for the discussions, perspectives
                and ideas you want to return to.
              </p>

            </div>

            <Link
              to="/posts"
              className="sv-saved-browse-button"
            >
              <i className="bi bi-compass" />
              Explore discussions
            </Link>

          </div>

        </header>

        {/* ==========================================
            COLLECTION SUMMARY
        ========================================== */}

        <div className="sv-saved-summary">

          <div className="sv-saved-summary__icon">
            <i className="bi bi-bookmark-check" />
          </div>

          <div className="sv-saved-summary__text">

            <span>Your collection</span>

            <strong>
              {savedPosts.length}{' '}
              {savedPosts.length === 1 ? 'saved discussion' : 'saved discussions'}
            </strong>

          </div>

          <span className="sv-saved-summary__count">
            {String(savedPosts.length).padStart(2, '0')}
          </span>

        </div>

        {/* ==========================================
            REMOVE / FETCH ERROR
        ========================================== */}

        {error && (
          <div className="sv-saved-inline-error" role="alert">
            <i className="bi bi-exclamation-circle" />
            {error}
          </div>
        )}

        {/* ==========================================
            EMPTY COLLECTION
        ========================================== */}

        {savedPosts.length === 0 ? (

          <section className="sv-saved-empty">

            <div className="sv-saved-empty__icon">
              <i className="bi bi-bookmark-heart" />
            </div>

            <span className="sv-saved-empty__eyebrow">
              A space for your favourite ideas
            </span>

            <h2>Your collection is waiting.</h2>

            <p>
              Save interesting discussions as you explore SabhaVerse.
              They'll be gathered here, ready whenever you want
              to revisit them.
            </p>

            <Link
              to="/posts"
              className="sv-saved-button"
            >
              Explore discussions
              <i className="bi bi-arrow-up-right" />
            </Link>

            <span className="sv-saved-empty__note">
              <i className="bi bi-bookmark" />
              Use the Save button on any discussion to add it here.
            </span>

          </section>

        ) : (

          /* ==========================================
              SAVED POST COLLECTION
          ========================================== */

          <section className="sv-saved-collection">

            <div className="sv-saved-collection__heading">

              <div>
                <span>YOUR READING LIST</span>
                <h2>Saved discussions</h2>
              </div>

              <Link to="/posts">
                Discover more
                <i className="bi bi-arrow-up-right" />
              </Link>

            </div>

            <div className="sv-saved-grid">

              {savedPosts.map((post) => {

                const isRemoving = removingIds.has(post.id);

                return (
                  <article
                    className="sv-saved-card"
                    key={post.id}
                  >

                    {/* CARD TOP */}

                    <div className="sv-saved-card__top">

                      <span className="sv-saved-card__category">
                        {post.category || 'General'}
                      </span>

                      <span className="sv-saved-card__saved-date">
                        <i className="bi bi-bookmark-fill" />
                        Saved {formatDate(post.savedAt)}
                      </span>

                    </div>

                    {/* CARD CONTENT */}

                    <div className="sv-saved-card__body">

                      <h3>
                        <Link to={`/post/${post.id}`}>
                          {post.title}
                        </Link>
                      </h3>

                      <p>
                        {getPostExcerpt(post.content)}
                      </p>

                    </div>

                    {/* AUTHOR AND STATS */}

                    <div className="sv-saved-card__metadata">

                      <span className="sv-saved-card__author">

                        <span className="sv-saved-card__avatar">
                          {(post.author?.name || 'C').charAt(0).toUpperCase()}
                        </span>

                        <span>
                          {post.author?.name || 'Community member'}
                        </span>

                      </span>

                      <div className="sv-saved-card__stats">

                        <span title="Upvotes">
                          <i className="bi bi-hand-thumbs-up" />
                          {post.upvotes || 0}
                        </span>

                        <span title="Comments">
                          <i className="bi bi-chat-dots" />
                          {post._count?.comments ?? post.commentCount ?? 0}
                        </span>

                      </div>

                    </div>

                    {/* CARD ACTIONS */}

                    <div className="sv-saved-card__actions">

                      <Link
                        to={`/post/${post.id}`}
                        className="sv-saved-card__open"
                      >
                        Read discussion
                        <i className="bi bi-arrow-right" />
                      </Link>

                      <button
                        type="button"
                        className="sv-saved-card__remove"
                        onClick={() => handleRemoveSavedPost(post.id)}
                        disabled={isRemoving}
                        aria-label={`Remove ${post.title} from saved posts`}
                        title="Remove from saved posts"
                      >
                        {isRemoving ? (
                          <span className="spinner-border spinner-border-sm" />
                        ) : (
                          <i className="bi bi-bookmark-x" />
                        )}

                        <span>
                          {isRemoving ? 'Removing...' : 'Remove'}
                        </span>

                      </button>

                    </div>

                  </article>
                );

              })}

            </div>

          </section>

        )}

        {/* ==========================================
            BOTTOM COMMUNITY MESSAGE
        ========================================== */}

        {savedPosts.length > 0 && (
          <section className="sv-saved-bottom">

            <div className="sv-saved-bottom__symbol">
              विद्या
            </div>

            <div>
              <h3>Keep exploring. Keep learning.</h3>

              <p>
                There are always more perspectives to discover
                and more ideas worth keeping.
              </p>
            </div>

            <Link to="/posts">
              Explore more
              <i className="bi bi-arrow-up-right" />
            </Link>

          </section>
        )}

      </div>

    </div>
  );
};

export default SavedPosts;
