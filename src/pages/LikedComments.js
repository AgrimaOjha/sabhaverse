import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { postService, commentService } from '../services/api';

const LikedComments = () => {
  const [likedPosts, setLikedPosts] = useState([]);
  const [likedComments, setLikedComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [processing, setProcessing] = useState(null);

  useEffect(() => {
    let active = true;

    const loadLikes = async () => {
      try {
        setLoading(true);
        setError('');

        const [postsResponse, commentsResponse] = await Promise.all([
          postService.getLikedPosts(),
          commentService.getLikedComments()
        ]);

        if (!active) return;

        setLikedPosts(
          Array.isArray(postsResponse.data?.posts)
            ? postsResponse.data.posts
            : []
        );

        setLikedComments(
          Array.isArray(commentsResponse.data?.comments)
            ? commentsResponse.data.comments
            : []
        );
      } catch (err) {
        if (!active) return;

        if (err.response?.status === 401) {
          setError('Please log in to see your liked posts and comments.');
        } else {
          setError(
            err.response?.data?.message ||
            'Unable to load your likes. Please try again.'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadLikes();

    return () => {
      active = false;
    };
  }, []);

  const handleUnlikePost = async (postId) => {
    try {
      setProcessing(`post-${postId}`);
      setError('');

      await postService.upvotePost(postId);

      setLikedPosts((previous) =>
        previous.filter((post) => String(post.id) !== String(postId))
      );
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to unlike this post.'
      );
    } finally {
      setProcessing(null);
    }
  };

  const handleUnlikeComment = async (commentId) => {
    try {
      setProcessing(`comment-${commentId}`);
      setError('');

      await commentService.upvoteComment(commentId);

      setLikedComments((previous) =>
        previous.filter(
          (comment) => String(comment.id) !== String(commentId)
        )
      );
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to unlike this comment.'
      );
    } finally {
      setProcessing(null);
    }
  };

  const formatDate = (date) => {
    if (!date) return '';
    return new Date(date).toLocaleDateString();
  };

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
        <p className="mt-3 text-muted">Loading your likes...</p>
      </div>
    );
  }

  return (
    <div className="container py-5">

      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-3">
        <h1 className="lotus-header">Likes</h1>

        <Link to="/posts" className="btn btn-outline-primary">
          Browse Posts
        </Link>
      </div>

      {error && (
        <div className="alert alert-warning" role="alert">
          {error}
          {error.includes('log in') && (
            <Link to="/login" className="ms-2">
              Login
            </Link>
          )}
        </div>
      )}

      {/* LIKED POSTS */}

      <section className="mb-5">
        <h2 className="mb-3" style={{ color: 'var(--peacock-blue)' }}>
          Liked Posts
          <span className="badge bg-secondary ms-2">
            {likedPosts.length}
          </span>
        </h2>

        {likedPosts.length === 0 ? (
          <div className="sabha-card p-4 text-center">
            <i className="bi bi-heart fs-2 text-muted"></i>
            <p className="mt-3 mb-2">You haven't liked any posts yet.</p>
            <Link to="/posts" className="btn btn-outline-primary btn-sm">
              Discover Posts
            </Link>
          </div>
        ) : (
          <div className="row g-3">
            {likedPosts.map((post) => (
              <div key={post.id} className="col-md-6 col-lg-4">
                <div className="sabha-card h-100">

                  <div className="sabha-card-header d-flex justify-content-between align-items-center">
                    <span
                      className="badge"
                      style={{ backgroundColor: 'var(--saffron)' }}
                    >
                      {post.category || 'General'}
                    </span>
                    <small>{formatDate(post.createdAt)}</small>
                  </div>

                  <div className="sabha-card-body">
                    <h5 className="card-title">
                      <Link
                        to={`/post/${post.id}`}
                        className="text-decoration-none"
                        style={{ color: 'var(--peacock-blue)' }}
                      >
                        {post.title}
                      </Link>
                    </h5>

                    {post.content && (
                      <p className="card-text text-muted">
                        {post.content.length > 180
                          ? `${post.content.slice(0, 180)}...`
                          : post.content}
                      </p>
                    )}

                    <div className="d-flex justify-content-between mt-3">
                      <span>
                        <i className="bi bi-hand-thumbs-up me-1"></i>
                        {post.upvotes || 0}
                      </span>

                      <span>
                        <i className="bi bi-chat-dots me-1"></i>
                        {post._count?.comments || 0}
                      </span>
                    </div>

                    <small className="text-muted d-block mt-2">
                      By {post.author?.name || 'Anonymous'}
                    </small>
                  </div>

                  <div className="p-3 d-flex justify-content-between align-items-center">
                    <Link
                      to={`/post/${post.id}`}
                      className="btn btn-outline-primary btn-sm"
                    >
                      Open Post
                    </Link>

                    <button
                      className="btn btn-outline-secondary btn-sm"
                      disabled={processing === `post-${post.id}`}
                      onClick={() => handleUnlikePost(post.id)}
                    >
                      {processing === `post-${post.id}`
                        ? 'Removing...'
                        : 'Unlike'}
                    </button>
                  </div>

                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* LIKED COMMENTS */}

      <section>
        <h2 className="mb-3" style={{ color: 'var(--peacock-blue)' }}>
          Liked Comments
          <span className="badge bg-secondary ms-2">
            {likedComments.length}
          </span>
        </h2>

        {likedComments.length === 0 ? (
          <div className="sabha-card p-4 text-center">
            <i className="bi bi-chat-heart fs-2 text-muted"></i>
            <p className="mt-3 mb-2">You haven't liked any comments yet.</p>
            <Link to="/posts" className="btn btn-outline-primary btn-sm">
              Explore Discussions
            </Link>
          </div>
        ) : (
          <div className="row g-3">
            {likedComments.map((comment) => (
              <div key={comment.id} className="col-md-6 col-lg-4">
                <div className="indian-border h-100 d-flex flex-column">

                  <div className="sabha-card-body">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <span
                        className="badge"
                        style={{ backgroundColor: 'var(--peacock-blue)' }}
                      >
                        Comment
                      </span>

                      <small className="text-muted">
                        {formatDate(comment.createdAt)}
                      </small>
                    </div>

                    <div className="fw-bold mb-2">
                      {comment.author?.name || 'Anonymous'}
                    </div>

                    <p className="mb-3">{comment.content}</p>

                    <div className="small text-muted">
                      On: {comment.post?.title || 'Post discussion'}
                    </div>
                  </div>

                  <div className="mt-auto p-3 d-flex justify-content-between align-items-center">
                    <Link
                      to={`/post/${comment.postId}`}
                      className="btn btn-outline-primary btn-sm"
                    >
                      Open Discussion
                    </Link>

                    <button
                      className="btn btn-outline-secondary btn-sm"
                      disabled={processing === `comment-${comment.id}`}
                      onClick={() => handleUnlikeComment(comment.id)}
                    >
                      {processing === `comment-${comment.id}`
                        ? 'Removing...'
                        : 'Unlike'}
                    </button>
                  </div>

                </div>
              </div>
            ))}
          </div>
        )}
      </section>

    </div>
  );
};

export default LikedComments;