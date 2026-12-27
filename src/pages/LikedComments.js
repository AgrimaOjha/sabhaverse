
import React, {
  useCallback,
  useEffect,
  useState
} from 'react';

import { Link } from 'react-router-dom';

import {
  postService,
  commentService
} from '../services/api';

import './liked-content.css';

// ==================================================
// HELPERS
// ==================================================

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

const getErrorMessage = (error) => (
  error.response?.data?.message ||
  error.message ||
  'Something went wrong. Please try again.'
);

const getExcerpt = (content, maxLength = 170) => {
  if (!content) return 'No preview available for this discussion.';

  const text = String(content).trim();

  return text.length > maxLength
    ? `${text.slice(0, maxLength).trim()}...`
    : text;
};

const getPostIdFromComment = (comment) => (
  comment.postId || comment.post?.id || null
);

// ==================================================
// EMPTY STATE
// ==================================================

const LikedEmptyState = ({
  icon,
  eyebrow,
  title,
  description,
  buttonText,
  buttonLink
}) => (
  <section className="sv-liked-empty">

    <div className="sv-liked-empty__icon">
      <i className={`bi ${icon}`} />
    </div>

    <span className="sv-liked-empty__eyebrow">
      {eyebrow}
    </span>

    <h3>{title}</h3>

    <p>{description}</p>

    <Link to={buttonLink} className="sv-liked-button">
      {buttonText}
      <i className="bi bi-arrow-up-right" />
    </Link>

  </section>
);

// ==================================================
// LIKED POSTS PAGE
// ==================================================

const LikedComments = () => {

  const [likedPosts, setLikedPosts] = useState([]);
  const [likedComments, setLikedComments] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Track each request independently so multiple cards
  // can be unliked without blocking one another.
  const [processingIds, setProcessingIds] = useState(
    () => new Set()
  );

  const isAuthenticated = Boolean(localStorage.getItem('token'));

  // ==================================================
  // LOAD LIKED POSTS AND COMMENTS
  // ==================================================

  const loadLikes = useCallback(async () => {

    if (!localStorage.getItem('token')) {
      setLikedPosts([]);
      setLikedComments([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    const [postsResult, commentsResult] = await Promise.allSettled([
      postService.getLikedPosts(),
      commentService.getLikedComments()
    ]);

    let postsLoaded = false;
    let commentsLoaded = false;
    let requestError = '';

    if (postsResult.status === 'fulfilled') {
      const posts = postsResult.value.data?.posts;

      setLikedPosts(Array.isArray(posts) ? posts : []);
      postsLoaded = true;
    } else {
      requestError = getErrorMessage(postsResult.reason);
    }

    if (commentsResult.status === 'fulfilled') {
      const comments = commentsResult.value.data?.comments;

      setLikedComments(Array.isArray(comments) ? comments : []);
      commentsLoaded = true;
    } else {
      requestError = requestError
        ? `${requestError} Liked comments could not be loaded.`
        : getErrorMessage(commentsResult.reason);
    }

    if (!postsLoaded && !commentsLoaded) {
      const hasUnauthorizedError = [
        postsResult,
        commentsResult
      ].some(
        (result) =>
          result.status === 'rejected' &&
          result.reason?.response?.status === 401
      );

      setError(
        hasUnauthorizedError
          ? 'Your session has expired. Please log in again.'
          : requestError || 'Unable to load your likes. Please try again.'
      );
    } else if (requestError) {
      setError(requestError);
    }

    setLoading(false);

  }, []);

  useEffect(() => {
    loadLikes();
  }, [loadLikes]);

  // ==================================================
  // PROCESSING HELPERS
  // ==================================================

  const startProcessing = (key) => {
    setProcessingIds((previous) => {
      const next = new Set(previous);
      next.add(key);
      return next;
    });
  };

  const stopProcessing = (key) => {
    setProcessingIds((previous) => {
      const next = new Set(previous);
      next.delete(key);
      return next;
    });
  };

  // ==================================================
  // UNLIKE POST
  // ==================================================

  const handleUnlikePost = async (postId) => {

    const key = `post-${postId}`;

    if (processingIds.has(key)) return;

    if (!localStorage.getItem('token')) {
      setError('Please log in again to manage your likes.');
      return;
    }

    startProcessing(key);
    setError('');

    try {
      // The existing endpoint toggles the database vote.
      await postService.upvotePost(postId);

      setLikedPosts((previous) =>
        previous.filter(
          (post) => String(post.id) !== String(postId)
        )
      );

    } catch (err) {
      console.error('Unable to unlike post:', err);
      setError(getErrorMessage(err));
    } finally {
      stopProcessing(key);
    }
  };

  // ==================================================
  // UNLIKE COMMENT
  // ==================================================

  const handleUnlikeComment = async (commentId) => {

    const key = `comment-${commentId}`;

    if (processingIds.has(key)) return;

    if (!localStorage.getItem('token')) {
      setError('Please log in again to manage your likes.');
      return;
    }

    startProcessing(key);
    setError('');

    try {
      // The existing endpoint toggles the database vote.
      await commentService.upvoteComment(commentId);

      setLikedComments((previous) =>
        previous.filter(
          (comment) => String(comment.id) !== String(commentId)
        )
      );

    } catch (err) {
      console.error('Unable to unlike comment:', err);
      setError(getErrorMessage(err));
    } finally {
      stopProcessing(key);
    }
  };

  // ==================================================
  // LOADING STATE
  // ==================================================

  if (loading) {
    return (
      <div className="sv-liked-page">

        <div className="sv-liked-container">

          <header className="sv-liked-header">
            <span className="sv-liked-eyebrow">
              <i className="bi bi-heart" />
              Your community highlights
            </span>

            <h1>Perspectives you appreciate.</h1>

            <p>
              The posts and comments that caught your attention.
            </p>
          </header>

          <div className="sv-liked-loading">

            <span className="spinner-border" role="status">
              <span className="visually-hidden">
                Loading liked content...
              </span>
            </span>

            <p>Gathering your favourite perspectives...</p>

          </div>

        </div>

      </div>
    );
  }

  // ==================================================
  // LOGIN REQUIRED
  // ==================================================

  if (!isAuthenticated) {
    return (
      <div className="sv-liked-page">

        <div className="sv-liked-container">

          <header className="sv-liked-header">
            <span className="sv-liked-eyebrow">
              <i className="bi bi-heart" />
              Your community highlights
            </span>

            <h1>Perspectives you appreciate.</h1>

            <p>
              Sign in to see the posts and comments you have liked.
            </p>
          </header>

          <LikedEmptyState
            icon="bi-heart-lock"
            eyebrow="Your liked content"
            title="Your favourites are waiting."
            description="Sign in to revisit the discussions and comments that matter to you."
            buttonText="Login to continue"
            buttonLink="/login"
          />

        </div>

      </div>
    );
  }

  // ==================================================
  // COMPLETE LOAD FAILURE
  // ==================================================

  if (error && likedPosts.length === 0 && likedComments.length === 0) {
    return (
      <div className="sv-liked-page">

        <div className="sv-liked-container">

          <header className="sv-liked-header">
            <span className="sv-liked-eyebrow">
              <i className="bi bi-heart" />
              Your community highlights
            </span>

            <h1>Perspectives you appreciate.</h1>

            <p>
              Your collection of appreciated ideas and conversations.
            </p>
          </header>

          <section className="sv-liked-error">

            <span>
              <i className="bi bi-exclamation-circle" />
            </span>

            <h2>We couldn't load your likes.</h2>

            <p>{error}</p>

            {error.toLowerCase().includes('log in') ||
            error.toLowerCase().includes('session') ? (
              <Link to="/login" className="sv-liked-button">
                Login again
                <i className="bi bi-arrow-right" />
              </Link>
            ) : (
              <button
                type="button"
                className="sv-liked-button"
                onClick={loadLikes}
              >
                <i className="bi bi-arrow-clockwise" />
                Try again
              </button>
            )}

          </section>

        </div>

      </div>
    );
  }

  // ==================================================
  // DERIVED COUNTS
  // ==================================================

  const totalLikes = likedPosts.length + likedComments.length;

  // ==================================================
  // MAIN UI
  // ==================================================

  return (
    <div className="sv-liked-page">

      <div className="sv-liked-container">

        {/* ==========================================
            PAGE HEADER
        ========================================== */}

        <header className="sv-liked-header">

          <div className="sv-liked-header__top">

            <div>

              <span className="sv-liked-eyebrow">
                <i className="bi bi-heart" />
                Your community highlights
              </span>

              <h1>Perspectives you appreciate.</h1>

              <p>
                Revisit the ideas, discussions and thoughtful
                comments that made you pause and think.
              </p>

            </div>

            <Link
              to="/posts"
              className="sv-liked-browse-button"
            >
              <i className="bi bi-compass" />
              Explore discussions
            </Link>

          </div>

        </header>

        {/* ==========================================
            SUMMARY
        ========================================== */}

        <div className="sv-liked-summary">

          <div className="sv-liked-summary__icon">
            <i className="bi bi-heart-fill" />
          </div>

          <div className="sv-liked-summary__text">

            <span>Your appreciation</span>

            <strong>
              {totalLikes}{' '}
              {totalLikes === 1 ? 'liked item' : 'liked items'}
            </strong>

          </div>

          <div className="sv-liked-summary__breakdown">

            <span>
              <i className="bi bi-file-earmark-text" />
              {likedPosts.length} posts
            </span>

            <span>
              <i className="bi bi-chat-square-text" />
              {likedComments.length} comments
            </span>

          </div>

        </div>

        {/* ==========================================
            PARTIAL LOAD / ACTION ERROR
        ========================================== */}

        {error && (
          <div className="sv-liked-inline-error" role="alert">
            <i className="bi bi-exclamation-circle" />
            <span>{error}</span>

            <button type="button" onClick={loadLikes}>
              Retry
            </button>
          </div>
        )}

        {/* ==========================================
            LIKED POSTS
        ========================================== */}

        <section className="sv-liked-section">

          <div className="sv-liked-section__heading">

            <div>
              <span>IDEAS FROM THE COMMUNITY</span>
              <h2>Posts you liked.</h2>
              <p>
                Discussions you found interesting and worth revisiting.
              </p>
            </div>

            <span className="sv-liked-section__count">
              {String(likedPosts.length).padStart(2, '0')}
            </span>

          </div>

          {likedPosts.length === 0 ? (

            <LikedEmptyState
              icon="bi-heart"
              eyebrow="Your reading collection"
              title="No liked posts just yet."
              description="When a discussion resonates with you, give it an upvote. It will appear here."
              buttonText="Discover discussions"
              buttonLink="/posts"
            />

          ) : (

            <div className="sv-liked-post-grid">

              {likedPosts.map((post) => {

                const isProcessing = processingIds.has(
                  `post-${post.id}`
                );

                return (
                  <article
                    className="sv-liked-post-card"
                    key={post.id}
                  >

                    {/* CARD TOP */}

                    <div className="sv-liked-post-card__top">

                      <span className="sv-liked-category">
                        {post.category || 'General'}
                      </span>

                      <span className="sv-liked-date">
                        <i className="bi bi-calendar3" />
                        {formatDate(post.createdAt)}
                      </span>

                    </div>

                    {/* POST BODY */}

                    <div className="sv-liked-post-card__body">

                      <h3>
                        <Link to={`/post/${post.id}`}>
                          {post.title}
                        </Link>
                      </h3>

                      <p>
                        {getExcerpt(post.content)}
                      </p>

                    </div>

                    {/* AUTHOR AND STATS */}

                    <div className="sv-liked-post-card__metadata">

                      <span className="sv-liked-author">

                        <span className="sv-liked-avatar">
                          {(post.author?.name || 'C')
                            .charAt(0)
                            .toUpperCase()}
                        </span>

                        {post.author?.name || 'Community member'}

                      </span>

                      <div className="sv-liked-stats">

                        <span>
                          <i className="bi bi-hand-thumbs-up" />
                          {post.upvotes || 0}
                        </span>

                        <span>
                          <i className="bi bi-chat-dots" />
                          {post._count?.comments ?? post.commentCount ?? 0}
                        </span>

                      </div>

                    </div>

                    {/* ACTIONS */}

                    <div className="sv-liked-card-actions">

                      <Link
                        to={`/post/${post.id}`}
                        className="sv-liked-open-link"
                      >
                        Read discussion
                        <i className="bi bi-arrow-right" />
                      </Link>

                      <button
                        type="button"
                        className="sv-liked-unlike-button"
                        onClick={() => handleUnlikePost(post.id)}
                        disabled={isProcessing}
                      >
                        {isProcessing ? (
                          <span className="spinner-border spinner-border-sm" />
                        ) : (
                          <i className="bi bi-heartbreak" />
                        )}

                        {isProcessing ? 'Removing...' : 'Unlike'}

                      </button>

                    </div>

                  </article>
                );
              })}

            </div>

          )}

        </section>

        {/* ==========================================
            LIKED COMMENTS
        ========================================== */}

        <section className="sv-liked-section sv-liked-comments-section">

          <div className="sv-liked-section__heading">

            <div>
              <span>VOICES FROM THE COMMUNITY</span>
              <h2>Comments you appreciated.</h2>
              <p>
                Thoughtful responses and perspectives worth remembering.
              </p>
            </div>

            <span className="sv-liked-section__count">
              {String(likedComments.length).padStart(2, '0')}
            </span>

          </div>

          {likedComments.length === 0 ? (

            <LikedEmptyState
              icon="bi-chat-heart"
              eyebrow="Community perspectives"
              title="No liked comments just yet."
              description="When you appreciate someone's contribution to a discussion, upvote their comment to find it here."
              buttonText="Explore discussions"
              buttonLink="/posts"
            />

          ) : (

            <div className="sv-liked-comment-grid">

              {likedComments.map((comment) => {

                const isProcessing = processingIds.has(
                  `comment-${comment.id}`
                );

                const postId = getPostIdFromComment(comment);

                return (
                  <article
                    className="sv-liked-comment-card"
                    key={comment.id}
                  >

                    {/* COMMENT CARD TOP */}

                    <div className="sv-liked-comment-card__top">

                      <span className="sv-liked-comment-label">
                        <i className="bi bi-chat-quote" />
                        Liked comment
                      </span>

                      <time dateTime={comment.createdAt}>
                        {formatDate(comment.createdAt)}
                      </time>

                    </div>

                    {/* COMMENT AUTHOR */}

                    <div className="sv-liked-comment-author">

                      <span className="sv-liked-avatar">
                        {(comment.author?.name || 'C')
                          .charAt(0)
                          .toUpperCase()}
                      </span>

                      <div>
                        <strong>
                          {comment.author?.name || 'Community member'}
                        </strong>

                        <small>Community contributor</small>
                      </div>

                    </div>

                    {/* COMMENT CONTENT */}

                    <blockquote className="sv-liked-comment-quote">
                      <i className="bi bi-quote" />
                      <p>{comment.content}</p>
                    </blockquote>

                    {/* PARENT POST */}

                    <div className="sv-liked-comment-context">

                      <span>ON THIS DISCUSSION</span>

                      <strong>
                        {comment.post?.title || 'Community discussion'}
                      </strong>

                    </div>

                    {/* COMMENT ACTIONS */}

                    <div className="sv-liked-card-actions">

                      <Link
                        to={postId ? `/post/${postId}` : '/posts'}
                        className="sv-liked-open-link"
                      >
                        Open discussion
                        <i className="bi bi-arrow-right" />
                      </Link>

                      <button
                        type="button"
                        className="sv-liked-unlike-button"
                        onClick={() => handleUnlikeComment(comment.id)}
                        disabled={isProcessing}
                      >
                        {isProcessing ? (
                          <span className="spinner-border spinner-border-sm" />
                        ) : (
                          <i className="bi bi-heartbreak" />
                        )}

                        {isProcessing ? 'Removing...' : 'Unlike'}

                      </button>

                    </div>

                  </article>
                );
              })}

            </div>

          )}

        </section>

        {/* ==========================================
            COMMUNITY FOOTER MESSAGE
        ========================================== */}

        {totalLikes > 0 && (
          <section className="sv-liked-bottom">

            <div className="sv-liked-bottom__symbol">
              विद्या
            </div>

            <div>
              <h3>Good ideas deserve to be revisited.</h3>

              <p>
                Keep discovering new perspectives and celebrating
                thoughtful contributions from the community.
              </p>
            </div>

            <Link to="/posts">
              Discover more
              <i className="bi bi-arrow-up-right" />
            </Link>

          </section>
        )}

      </div>

    </div>
  );
};

export default LikedComments;
