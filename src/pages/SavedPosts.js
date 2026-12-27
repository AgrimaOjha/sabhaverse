
import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { savedPostService } from '../services/api';

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const formatDate = (date) => {
  if (!date) return 'Recently';

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return 'Recently';

  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
};

// --------------------------------------------------
// SAVED POSTS PAGE
// --------------------------------------------------

const SavedPosts = () => {
  const [savedPosts, setSavedPosts] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [removingIds, setRemovingIds] = useState(() => new Set());

  // -----------------------------------------------
  // FETCH SAVED POSTS FROM TIDB
  // -----------------------------------------------

  const fetchSavedPosts = useCallback(async () => {
    if (!localStorage.getItem('token')) {
      setSavedPosts([]);
      setError('Please log in to view your saved posts.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await savedPostService.getSavedPosts();

      setSavedPosts(response.data.savedPosts || []);

    } catch (err) {
      console.error('Failed to fetch saved posts:', err);

      setError(
        err.response?.data?.message ||
        'Unable to load your saved posts. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSavedPosts();
  }, [fetchSavedPosts]);

  // -----------------------------------------------
  // REMOVE BOOKMARK
  // -----------------------------------------------

  const handleRemove = async (postId) => {
    if (removingIds.has(postId)) return;

    setError('');

    setRemovingIds(previous => {
      const next = new Set(previous);
      next.add(postId);
      return next;
    });

    try {
      await savedPostService.removeSavedPost(postId);

      setSavedPosts(previous =>
        previous.filter(post => post.id !== postId)
      );

    } catch (err) {
      console.error('Failed to remove bookmark:', err);

      setError(
        err.response?.data?.message ||
        'Unable to remove this bookmark.'
      );
    } finally {
      setRemovingIds(previous => {
        const next = new Set(previous);
        next.delete(postId);
        return next;
      });
    }
  };

  // -----------------------------------------------
  // RENDER
  // -----------------------------------------------

  return (
    <section
      className="py-5"
      style={{
        background: 'var(--silk-cream)',
        minHeight: '65vh'
      }}
    >

      <div className="container">

        {/* HEADER */}

        <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">

          <div>
            <h1 className="lotus-header mb-2">
              Saved Posts
            </h1>

            <p className="text-muted mb-0">
              Your personal collection of meaningful discussions.
            </p>
          </div>

          <Link
            to="/posts"
            className="btn btn-outline-primary"
          >
            <i className="bi bi-compass me-2"></i>
            Browse Posts
          </Link>

        </div>

        {/* ERROR */}

        {error && (

          <div className="alert alert-danger d-flex justify-content-between align-items-center flex-wrap gap-2">

            <span>{error}</span>

            {!localStorage.getItem('token') ? (

              <Link
                to="/login"
                className="btn btn-outline-danger btn-sm"
              >
                Login
              </Link>

            ) : (

              <button
                className="btn btn-outline-danger btn-sm"
                onClick={fetchSavedPosts}
              >
                Try Again
              </button>

            )}

          </div>

        )}

        {/* LOADING */}

        {loading ? (

          <div className="text-center py-5">

            <div
              className="spinner-border text-primary"
              role="status"
            >
              <span className="visually-hidden">
                Loading...
              </span>
            </div>

            <p className="text-muted mt-3">
              Loading your saved discussions...
            </p>

          </div>

        ) : !error && savedPosts.length === 0 ? (

          /* EMPTY STATE */

          <div className="indian-border text-center p-5">

            <i className="bi bi-bookmark-heart display-3 text-muted"></i>

            <h3 className="mt-3">
              Your collection is waiting!
            </h3>

            <p className="text-muted">
              Save interesting discussions and they will appear here.
            </p>

            <Link
              to="/posts"
              className="btn btn-primary mt-2"
            >
              Explore Discussions
            </Link>

          </div>

        ) : (

          /* SAVED POSTS GRID */

          <>

            <p className="text-muted mb-4">
              {savedPosts.length} saved {savedPosts.length === 1 ? 'post' : 'posts'}
            </p>

            <div className="row g-4">

              {savedPosts.map(post => (

                <div
                  key={post.id}
                  className="col-md-6 col-lg-4"
                >

                  <div className="indian-border h-100 d-flex flex-column">

                    {post.imageUrl && (

                      <img
                        src={post.imageUrl}
                        alt={post.title}
                        className="w-100"
                        style={{
                          height: '180px',
                          objectFit: 'cover',
                          borderRadius: '8px 8px 0 0'
                        }}
                      />

                    )}

                    <div className="sabha-card-body flex-grow-1">

                      <span
                        className="badge mb-3"
                        style={{
                          backgroundColor: 'var(--saffron)',
                          color: 'white'
                        }}
                      >
                        {post.category || 'General'}
                      </span>

                      <Link
                        to={`/post/${post.id}`}
                        className="text-decoration-none"
                      >

                        <h5
                          className="mb-3"
                          style={{ color: 'var(--peacock-blue)' }}
                        >
                          {post.title}
                        </h5>

                      </Link>

                      <p className="small text-muted mb-2">
                        By {post.author?.name || 'Community member'}
                      </p>

                      <p className="small text-muted">
                        Saved on {formatDate(post.savedAt)}
                      </p>

                    </div>

                    <div className="p-3 d-flex justify-content-between align-items-center">

                      <Link
                        to={`/post/${post.id}`}
                        className="btn btn-outline-primary btn-sm"
                      >
                        Open Post
                      </Link>

                      <button
                        type="button"
                        className="btn btn-outline-danger btn-sm"
                        onClick={() => handleRemove(post.id)}
                        disabled={removingIds.has(post.id)}
                      >

                        <i className="bi bi-bookmark-x me-1"></i>

                        {removingIds.has(post.id)
                          ? 'Removing...'
                          : 'Remove'}

                      </button>

                    </div>

                  </div>

                </div>

              ))}

            </div>

          </>

        )}

      </div>

    </section>
  );
};

export default SavedPosts;
