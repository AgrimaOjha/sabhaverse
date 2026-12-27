
import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import {
  postService,
  commentService,
  savedPostService
} from '../../services/api';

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

const getStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem('user') || 'null');
  } catch {
    return null;
  }
};

const normalizeComment = (comment) => ({
  ...comment,
  upvotes: Number(comment.upvotes || 0),
  hasUpvoted: Boolean(comment.hasUpvoted),
  replies: (comment.replies || []).map(normalizeComment)
});

const countComments = (items = []) => {
  return items.reduce(
    (total, item) => total + 1 + countComments(item.replies || []),
    0
  );
};

const updateCommentTree = (items, targetId, updater) => {
  return items.map(item => {
    if (item.id === targetId) {
      return updater(item);
    }

    return {
      ...item,
      replies: updateCommentTree(item.replies || [], targetId, updater)
    };
  });
};

const appendReplyToTree = (items, parentId, newReply) => {
  return items.map(item => {
    if (item.id === parentId) {
      return {
        ...item,
        replies: [...(item.replies || []), newReply]
      };
    }

    return {
      ...item,
      replies: appendReplyToTree(item.replies || [], parentId, newReply)
    };
  });
};

const removeCommentFromTree = (items, targetId) => {
  return items
    .filter(item => item.id !== targetId)
    .map(item => ({
      ...item,
      replies: removeCommentFromTree(item.replies || [], targetId)
    }));
};

// ==================================================
// RECURSIVE COMMENT COMPONENT
// ==================================================

const CommentThread = ({
  comment,
  depth,
  currentUserId,
  votingCommentIds,
  editingCommentId,
  editingText,
  savingComment,
  deletingCommentId,
  replyingToId,
  replyText,
  replySubmittingId,
  onVote,
  onEdit,
  onEditTextChange,
  onSaveEdit,
  onCancelEdit,
  onDelete,
  onReply,
  onReplyTextChange,
  onSubmitReply,
  onCancelReply
}) => {

  const isOwner = Boolean(
    currentUserId &&
    comment.author?.id &&
    String(currentUserId) === String(comment.author.id)
  );

  const isEditing = editingCommentId === comment.id;
  const isReplying = replyingToId === comment.id;

  const isVoting = votingCommentIds.has(comment.id);
  const isSaving = savingComment && isEditing;
  const isDeleting = deletingCommentId === comment.id;
  const isSubmittingReply = replySubmittingId === comment.id;

  const replies = comment.replies || [];
  const [showReplies, setShowReplies] = useState(true);

  const authorName = comment.author?.name || 'Community member';

  const indentation = Math.min(depth, 5) * 18;

  return (

    <div
      className="comment-thread"
      style={{
        marginLeft: `${indentation}px`,
        borderLeft: depth > 0 ? '3px solid var(--saffron)' : 'none',
        paddingLeft: depth > 0 ? '14px' : '0',
        marginTop: '14px'
      }}
    >

      <article className="indian-border p-3 p-md-4 mb-2">

        {/* AUTHOR */}

        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">

          <div className="d-flex align-items-center gap-2">

            {comment.author?.profileImage ? (

              <img
                src={comment.author.profileImage}
                alt={authorName}
                width="38"
                height="38"
                className="rounded-circle"
                style={{ objectFit: 'cover' }}
              />

            ) : (

              <div
                className="rounded-circle d-flex align-items-center justify-content-center"
                style={{
                  width: '38px',
                  height: '38px',
                  background: 'var(--silk-cream)',
                  color: 'var(--peacock-blue)',
                  fontWeight: 'bold'
                }}
              >
                {authorName.charAt(0).toUpperCase()}
              </div>

            )}

            <div>

              <strong>{authorName}</strong>

              {depth > 0 && (
                <small className="d-block text-muted">
                  Reply
                </small>
              )}

            </div>

          </div>

          <small className="text-muted">
            {formatDate(comment.createdAt)}
          </small>

        </div>

        {/* CONTENT OR EDIT FORM */}

        {isEditing ? (

          <form onSubmit={e => onSaveEdit(e, comment.id)}>

            <textarea
              className="form-control mb-3"
              rows="4"
              value={editingText}
              onChange={e => onEditTextChange(e.target.value)}
              disabled={isSaving}
              required
            />

            <div className="d-flex gap-2">

              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={isSaving}
              >
                {isSaving ? 'Saving...' : 'Save Changes'}
              </button>

              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={onCancelEdit}
                disabled={isSaving}
              >
                Cancel
              </button>

            </div>

          </form>

        ) : (

          <p
            className="mb-3"
            style={{
              whiteSpace: 'pre-wrap',
              overflowWrap: 'anywhere',
              lineHeight: '1.7'
            }}
          >
            {comment.content}
          </p>

        )}

        {/* ACTIONS */}

        {!isEditing && (

          <div className="d-flex flex-wrap align-items-center gap-2">

            <button
              type="button"
              className={`btn btn-sm ${
                comment.hasUpvoted ? 'btn-primary' : 'btn-outline-primary'
              }`}
              onClick={() => onVote(comment.id)}
              disabled={isVoting}
              aria-pressed={comment.hasUpvoted}
            >

              <i
                className={`bi ${
                  comment.hasUpvoted
                    ? 'bi-hand-thumbs-up-fill'
                    : 'bi-hand-thumbs-up'
                } me-1`}
              ></i>

              {isVoting ? 'Updating...' : comment.upvotes ?? 0}

            </button>

            <button
              type="button"
              className="btn btn-sm btn-outline-secondary"
              onClick={() => isReplying ? onCancelReply() : onReply(comment.id)}
              disabled={Boolean(replyingToId && !isReplying)}
            >
              <i className="bi bi-reply me-1"></i>
              {isReplying ? 'Cancel Reply' : 'Reply'}
            </button>

            {isOwner && (

              <>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary"
                  onClick={() => onEdit(comment)}
                  disabled={isDeleting || isVoting}
                >
                  <i className="bi bi-pencil me-1"></i>
                  Edit
                </button>

                <button
                  type="button"
                  className="btn btn-sm btn-outline-danger"
                  onClick={() => onDelete(comment.id)}
                  disabled={isDeleting}
                >
                  <i className="bi bi-trash me-1"></i>
                  {isDeleting ? 'Deleting...' : 'Delete'}
                </button>
              </>

            )}

          </div>

        )}

        {/* REPLY FORM */}

        {isReplying && (

          <form
            onSubmit={e => onSubmitReply(e, comment.id)}
            className="mt-3 p-3 rounded"
            style={{ background: 'var(--silk-cream)' }}
          >

            <label className="form-label fw-semibold">
              Write your reply
            </label>

            <textarea
              className="form-control mb-2"
              rows="3"
              value={replyText}
              onChange={e => onReplyTextChange(e.target.value)}
              placeholder={`Reply to ${authorName}...`}
              disabled={isSubmittingReply}
              required
            />

            <div className="d-flex gap-2">

              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={isSubmittingReply}
              >
                {isSubmittingReply ? 'Posting...' : 'Post Reply'}
              </button>

              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={onCancelReply}
                disabled={isSubmittingReply}
              >
                Cancel
              </button>

            </div>

          </form>

        )}

      </article>

      {/* CHILD COMMENTS */}


{/* SHOW / HIDE REPLIES */}

{replies.length > 0 && (
  <button
    type="button"
    className="btn btn-sm btn-outline-secondary mt-2 mb-2"
    onClick={() => setShowReplies(previous => !previous)}
    aria-expanded={showReplies}
  >
    <i
      className={`bi ${
        showReplies ? 'bi-chevron-up' : 'bi-chevron-down'
      } me-2`}
    />

    {showReplies
      ? `Hide ${replies.length} ${
          replies.length === 1 ? 'reply' : 'replies'
        }`
      : `Show ${replies.length} ${
          replies.length === 1 ? 'reply' : 'replies'
        }`}
  </button>
)}

{/* NESTED CHILD COMMENTS */}

{showReplies && replies.length > 0 && (
  <div className="nested-replies">
    {replies.map(reply => (
      <CommentThread
        key={reply.id}
        comment={reply}
        depth={depth + 1}
        currentUserId={currentUserId}
        votingCommentIds={votingCommentIds}
        editingCommentId={editingCommentId}
        editingText={editingText}
        savingComment={savingComment}
        deletingCommentId={deletingCommentId}
        replyingToId={replyingToId}
        replyText={replyText}
        replySubmittingId={replySubmittingId}
        onVote={onVote}
        onEdit={onEdit}
        onEditTextChange={onEditTextChange}
        onSaveEdit={onSaveEdit}
        onCancelEdit={onCancelEdit}
        onDelete={onDelete}
        onReply={onReply}
        onReplyTextChange={onReplyTextChange}
        onSubmitReply={onSubmitReply}
        onCancelReply={onCancelReply}
      />
    ))}
  </div>
)}


    </div>
  );
};

// ==================================================
// MAIN POST DETAIL COMPONENT
// ==================================================

const PostDetail = () => {

  const { id } = useParams();
  const navigate = useNavigate();

  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [relatedPosts, setRelatedPosts] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Voting
  const [voteLoading, setVoteLoading] = useState(false);
  const [voteError, setVoteError] = useState('');

  const [votingCommentIds, setVotingCommentIds] = useState(
    () => new Set()
  );

  // Root comments
  const [commentText, setCommentText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [commentError, setCommentError] = useState('');
  const [commentSuccess, setCommentSuccess] = useState('');

  // Editing
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editingText, setEditingText] = useState('');
  const [savingComment, setSavingComment] = useState(false);

  // Deleting
  const [deletingCommentId, setDeletingCommentId] = useState(null);
  const [actionError, setActionError] = useState('');

  // Nested replies
  const [replyingToId, setReplyingToId] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [replySubmittingId, setReplySubmittingId] = useState(null);

  // Persistent bookmarks
  const [isSaved, setIsSaved] = useState(false);
  const [bookmarkLoading, setBookmarkLoading] = useState(false);
  const [bookmarkError, setBookmarkError] = useState('');

  // Sharing
  const [shareMessage, setShareMessage] = useState('');

  const currentUser = getStoredUser();
  const currentUserId = currentUser?.id;

  // ------------------------------------------------
  // FETCH POST
  // ------------------------------------------------

  useEffect(() => {
    let active = true;

    const fetchPost = async () => {
      setLoading(true);
      setError('');

      const [postResult, relatedResult] = await Promise.allSettled([
        postService.getPostById(id),
        postService.getAllPosts(1, 10)
      ]);

      if (!active) return;

      if (postResult.status === 'rejected') {
        setError(getErrorMessage(postResult.reason));
        setPost(null);
        setComments([]);
        setRelatedPosts([]);
        setLoading(false);
        return;
      }

      const fetchedPost = postResult.value.data;

      if (!fetchedPost?.id) {
        setError('Post not found.');
        setPost(null);
        setLoading(false);
        return;
      }

      setPost({
        ...fetchedPost,
        upvotes: Number(fetchedPost.upvotes || 0),
        hasUpvoted: Boolean(fetchedPost.hasUpvoted)
      });

      setComments(
        (fetchedPost.comments || []).map(normalizeComment)
      );

      if (relatedResult.status === 'fulfilled') {
        const allPosts = relatedResult.value.data.posts || [];

        setRelatedPosts(
          allPosts.filter(item =>
            item.id !== fetchedPost.id &&
            item.category === fetchedPost.category
          ).slice(0, 5)
        );
      } else {
        setRelatedPosts([]);
      }

      setLoading(false);
    };

    fetchPost();

    return () => {
      active = false;
    };
  }, [id]);

  // ------------------------------------------------
  // FETCH BOOKMARK STATUS FROM TIDB
  // ------------------------------------------------

  useEffect(() => {
    let active = true;

    const checkBookmark = async () => {
      setBookmarkError('');

      if (!localStorage.getItem('token')) {
        setIsSaved(false);
        return;
      }

      try {
        const response = await savedPostService.getSavedPosts();

        const saved = response.data.savedPosts || [];

        if (active) {
          setIsSaved(
            saved.some(item => String(item.id) === String(id))
          );
        }

      } catch (err) {
        console.error('Bookmark status check failed:', err);

        if (active) {
          setBookmarkError(
            'Unable to check saved status. Please refresh.'
          );
        }
      }
    };

    checkBookmark();

    return () => {
      active = false;
    };
  }, [id]);

  // ------------------------------------------------
  // TOGGLE POST VOTE
  // ------------------------------------------------

  const handleTogglePostVote = async () => {
    if (!post || voteLoading) return;

    if (!localStorage.getItem('token')) {
      navigate('/login');
      return;
    }

    setVoteLoading(true);
    setVoteError('');

    try {
      const response = await postService.upvotePost(post.id);

      const { upvotes, hasUpvoted } = response.data;

      if (
        typeof upvotes !== 'number' ||
        typeof hasUpvoted !== 'boolean'
      ) {
        throw new Error('Invalid voting response.');
      }

      setPost(previous => ({
        ...previous,
        upvotes,
        hasUpvoted
      }));

    } catch (err) {
      setVoteError(getErrorMessage(err));
    } finally {
      setVoteLoading(false);
    }
  };

  // ------------------------------------------------
  // TOGGLE COMMENT VOTE
  // ------------------------------------------------

  const handleToggleCommentVote = async (commentId) => {
    if (votingCommentIds.has(commentId)) return;

    if (!localStorage.getItem('token')) {
      navigate('/login');
      return;
    }

    setVoteError('');

    setVotingCommentIds(previous => {
      const next = new Set(previous);
      next.add(commentId);
      return next;
    });

    try {
      const response = await commentService.upvoteComment(commentId);

      const { upvotes, hasUpvoted } = response.data;

      if (
        typeof upvotes !== 'number' ||
        typeof hasUpvoted !== 'boolean'
      ) {
        throw new Error('Invalid comment voting response.');
      }

      setComments(previous =>
        updateCommentTree(previous, commentId, comment => ({
          ...comment,
          upvotes,
          hasUpvoted
        }))
      );

    } catch (err) {
      setVoteError(getErrorMessage(err));
    } finally {
      setVotingCommentIds(previous => {
        const next = new Set(previous);
        next.delete(commentId);
        return next;
      });
    }
  };

  // ------------------------------------------------
  // CREATE ROOT COMMENT
  // ------------------------------------------------

  const handleCommentSubmit = async (e) => {
    e.preventDefault();

    setCommentError('');
    setCommentSuccess('');

    const content = commentText.trim();

    if (!content) {
      setCommentError('Please enter a comment.');
      return;
    }

    if (!localStorage.getItem('token')) {
      navigate('/login');
      return;
    }

    setSubmitting(true);

    try {
      const response = await commentService.createComment({
        postId: id,
        content
      });

      const newComment = response.data;

      if (!newComment?.id) {
        throw new Error('Server did not confirm comment creation.');
      }

      setComments(previous => [
        normalizeComment({
          ...newComment,
          replies: []
        }),
        ...previous
      ]);

      setCommentText('');
      setCommentSuccess('Comment published successfully!');

    } catch (err) {
      setCommentError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  // ------------------------------------------------
  // NESTED REPLIES
  // ------------------------------------------------

  const handleOpenReply = (commentId) => {
    if (!localStorage.getItem('token')) {
      navigate('/login');
      return;
    }

    setActionError('');
    setReplyingToId(commentId);
    setReplyText('');
  };

  const handleCancelReply = () => {
    setReplyingToId(null);
    setReplyText('');
  };

  const handleSubmitReply = async (e, parentId) => {
    e.preventDefault();

    const content = replyText.trim();

    if (!content) {
      setActionError('Please enter a reply.');
      return;
    }

    if (!localStorage.getItem('token')) {
      navigate('/login');
      return;
    }

    setReplySubmittingId(parentId);
    setActionError('');

    try {
      const response = await commentService.createComment({
        postId: id,
        parentId,
        content
      });

      const newReply = response.data;

      if (!newReply?.id) {
        throw new Error('Server did not confirm reply creation.');
      }

      const normalizedReply = normalizeComment({
        ...newReply,
        replies: []
      });

      setComments(previous =>
        appendReplyToTree(previous, parentId, normalizedReply)
      );

      setReplyingToId(null);
      setReplyText('');
      setCommentSuccess('Reply published successfully!');

    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setReplySubmittingId(null);
    }
  };

  // ------------------------------------------------
  // COMMENT OWNERSHIP
  // ------------------------------------------------

  const canManageComment = (comment) => {
    return Boolean(
      currentUserId &&
      comment.author?.id &&
      String(currentUserId) === String(comment.author.id)
    );
  };

  // ------------------------------------------------
  // EDIT COMMENT
  // ------------------------------------------------

  const handleStartEdit = (comment) => {
    if (!canManageComment(comment)) return;

    setEditingCommentId(comment.id);
    setEditingText(comment.content);
    setActionError('');
    setCommentSuccess('');
  };

  const handleCancelEdit = () => {
    setEditingCommentId(null);
    setEditingText('');
    setActionError('');
  };

  const handleSaveEdit = async (e, commentId) => {
    e.preventDefault();

    const content = editingText.trim();

    if (!content) {
      setActionError('Comment cannot be empty.');
      return;
    }

    if (!localStorage.getItem('token')) {
      navigate('/login');
      return;
    }

    setSavingComment(true);
    setActionError('');

    try {
      const response = await commentService.updateComment(
        commentId,
        { content }
      );

      const updatedComment = response.data;

      if (!updatedComment?.id) {
        throw new Error('Server did not confirm the update.');
      }

      setComments(previous =>
        updateCommentTree(previous, commentId, comment => ({
          ...comment,
          ...updatedComment,
          replies: comment.replies || []
        }))
      );

      setEditingCommentId(null);
      setEditingText('');
      setCommentSuccess('Comment updated successfully!');

    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setSavingComment(false);
    }
  };

  // ------------------------------------------------
  // DELETE COMMENT AND ITS REPLIES
  // ------------------------------------------------

  const handleDeleteComment = async (commentId) => {
    if (!localStorage.getItem('token')) {
      navigate('/login');
      return;
    }

    const confirmed = window.confirm(
      'Delete this comment and all its nested replies? This cannot be undone.'
    );

    if (!confirmed) return;

    setDeletingCommentId(commentId);
    setActionError('');
    setCommentSuccess('');

    try {
      await commentService.deleteComment(commentId);

      setComments(previous =>
        removeCommentFromTree(previous, commentId)
      );

      setCommentSuccess('Comment and its replies deleted.');

      if (editingCommentId === commentId) {
        setEditingCommentId(null);
        setEditingText('');
      }

      if (replyingToId === commentId) {
        setReplyingToId(null);
        setReplyText('');
      }

    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setDeletingCommentId(null);
    }
  };

  // ------------------------------------------------
  // PERSISTENT BOOKMARK TOGGLE
  // ------------------------------------------------

  const handleToggleSave = async () => {
    if (!post || bookmarkLoading) return;

    if (!localStorage.getItem('token')) {
      navigate('/login');
      return;
    }

    setBookmarkLoading(true);
    setBookmarkError('');

    try {
      if (isSaved) {
        await savedPostService.removeSavedPost(post.id);
        setIsSaved(false);
      } else {
        await savedPostService.savePost(post.id);
        setIsSaved(true);
      }

    } catch (err) {
      console.error('Bookmark operation failed:', err);

      setBookmarkError(
        getErrorMessage(err)
      );
    } finally {
      setBookmarkLoading(false);
    }
  };

  // ------------------------------------------------
  // SHARE POST
  // ------------------------------------------------

  const handleShare = async () => {
    const shareData = {
      title: post.title,
      text: `Read this discussion on SabhaVerse: ${post.title}`,
      url: window.location.href
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(shareData.url);
        setShareMessage('Post link copied!');
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        setShareMessage('Unable to share this post.');
      }
    }
  };

  // ==================================================
  // LOADING STATE
  // ==================================================

  if (loading) {
    return (
      <div className="container py-5 text-center">

        <div
          className="spinner-border"
          role="status"
          style={{ color: 'var(--peacock-blue)' }}
        >
          <span className="visually-hidden">Loading...</span>
        </div>

        <p className="text-muted mt-3">
          Loading discussion...
        </p>

      </div>
    );
  }

  // ==================================================
  // ERROR STATE
  // ==================================================

  if (error || !post) {
    return (
      <div className="container py-5">

        <div className="alert alert-danger">
          {error || 'Post not found.'}
        </div>

        <Link to="/posts" className="btn btn-primary">
          Back to Discussions
        </Link>

      </div>
    );
  }

  // ==================================================
  // DERIVED DATA
  // ==================================================

  const authorName = post.author?.name || 'Community member';
  const totalComments = countComments(comments);

  // ==================================================
  // MAIN UI
  // ==================================================

  return (

    <div className="container py-5">

      <div className="row">

        {/* ==========================================
            MAIN POST
        ========================================== */}

        <div className="col-lg-8">

          {/* HEADER */}

          <div className="mb-4">

            <div className="d-flex align-items-center mb-3 flex-wrap gap-2">

              <Link
                to={`/category/${(post.category || 'general').toLowerCase()}`}
                className="badge text-decoration-none"
                style={{
                  backgroundColor: 'var(--saffron)',
                  color: 'white'
                }}
              >
                {post.category || 'General'}
              </Link>

              <span className="text-muted">
                {formatDate(post.createdAt)}
              </span>

            </div>

            <h1 style={{ color: 'var(--peacock-blue)' }}>
              {post.title}
            </h1>

            <div className="d-flex align-items-center gap-3 mt-3">

              {post.author?.profileImage ? (

                <img
                  src={post.author.profileImage}
                  alt={authorName}
                  width="44"
                  height="44"
                  className="rounded-circle"
                  style={{ objectFit: 'cover' }}
                />

              ) : (

                <div
                  className="rounded-circle d-flex align-items-center justify-content-center"
                  style={{
                    width: '44px',
                    height: '44px',
                    background: 'var(--silk-cream)',
                    color: 'var(--peacock-blue)',
                    fontWeight: 'bold'
                  }}
                >
                  {authorName.charAt(0).toUpperCase()}
                </div>

              )}

              <div>

                <strong style={{ color: 'var(--peacock-blue)' }}>
                  {authorName}
                </strong>

                <div className="small text-muted">
                  Contributor
                  {typeof post.author?.reputation === 'number' &&
                    ` · Reputation: ${post.author.reputation}`}
                </div>

              </div>

            </div>

          </div>

          {/* POST BODY */}

          <article className="indian-border mb-4">

            <div
              className="sabha-card-body"
              style={{
                whiteSpace: 'pre-wrap',
                overflowWrap: 'anywhere',
                lineHeight: '1.8',
                fontSize: '1.05rem'
              }}
            >
              {post.content}
            </div>

          </article>

          {/* POST ACTION ERRORS */}

          {voteError && (
            <div className="alert alert-danger">
              {voteError}
            </div>
          )}

          {bookmarkError && (
            <div className="alert alert-danger">
              {bookmarkError}
            </div>
          )}

          {/* POST ACTIONS */}

          <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-5">

            <div className="d-flex gap-2 flex-wrap">

              {/* UPVOTE */}

              <button
                type="button"
                className={`btn ${
                  post.hasUpvoted
                    ? 'btn-primary'
                    : 'btn-outline-primary'
                }`}
                onClick={handleTogglePostVote}
                disabled={voteLoading}
                aria-pressed={post.hasUpvoted}
              >

                <i
                  className={`bi ${
                    post.hasUpvoted
                      ? 'bi-hand-thumbs-up-fill'
                      : 'bi-hand-thumbs-up'
                  } me-1`}
                ></i>

                {voteLoading
                  ? 'Updating...'
                  : `${post.upvotes ?? 0} Upvotes`}

              </button>

              {/* DATABASE BOOKMARK */}

              <button
                type="button"
                className={`btn ${
                  isSaved
                    ? 'btn-secondary'
                    : 'btn-outline-secondary'
                }`}
                onClick={handleToggleSave}
                disabled={bookmarkLoading}
                aria-pressed={isSaved}
              >

                <i
                  className={`bi ${
                    isSaved
                      ? 'bi-bookmark-fill'
                      : 'bi-bookmark'
                  } me-1`}
                ></i>

                {bookmarkLoading
                  ? 'Updating...'
                  : isSaved ? 'Saved' : 'Save'}

              </button>

            </div>

            {/* SHARE */}

            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={handleShare}
            >
              <i className="bi bi-share me-1"></i>
              Share
            </button>

          </div>

          {shareMessage && (
            <p className="small text-success">
              {shareMessage}
            </p>
          )}

          {/* ==========================================
              COMMUNITY DISCUSSION
          ========================================== */}

          <section className="mb-5">

            <div className="d-flex justify-content-between align-items-center mb-4">

              <h3 className="mb-0">
                Community Discussion
              </h3>

              <span className="badge bg-secondary">
                {totalComments} comments
              </span>

            </div>

            {/* ROOT COMMENT FORM */}

            {localStorage.getItem('token') ? (

              <form
                onSubmit={handleCommentSubmit}
                className="indian-border p-4 mb-4"
              >

                <h5 className="mb-3">
                  Share your thoughts
                </h5>

                {commentError && (
                  <div className="alert alert-danger">
                    {commentError}
                  </div>
                )}

                {commentSuccess && (
                  <div className="alert alert-success">
                    {commentSuccess}
                  </div>
                )}

                <textarea
                  className="form-control mb-3"
                  rows="4"
                  value={commentText}
                  onChange={e => setCommentText(e.target.value)}
                  placeholder="Add a thoughtful comment to this discussion..."
                  disabled={submitting}
                  required
                />

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Publishing...' : 'Post Comment'}
                </button>

              </form>

            ) : (

              <div className="indian-border p-4 mb-4 text-center">

                <p>Join the conversation by signing in.</p>

                <Link to="/login" className="btn btn-primary">
                  Login to Comment
                </Link>

              </div>

            )}

            {actionError && (
              <div className="alert alert-danger">
                {actionError}
              </div>
            )}

            {/* COMMENT TREE */}

            {comments.length === 0 ? (

              <div className="indian-border p-4 text-center">

                <i className="bi bi-chat-square-text display-4 text-muted"></i>

                <h5 className="mt-3">
                  Be the first to comment!
                </h5>

                <p className="text-muted mb-0">
                  Start a meaningful conversation.
                </p>

              </div>

            ) : (

              <div className="comment-list">

                {comments.map(comment => (

                  <CommentThread
                    key={comment.id}
                    comment={comment}
                    depth={0}
                    currentUserId={currentUserId}
                    votingCommentIds={votingCommentIds}
                    editingCommentId={editingCommentId}
                    editingText={editingText}
                    savingComment={savingComment}
                    deletingCommentId={deletingCommentId}
                    replyingToId={replyingToId}
                    replyText={replyText}
                    replySubmittingId={replySubmittingId}
                    onVote={handleToggleCommentVote}
                    onEdit={handleStartEdit}
                    onEditTextChange={setEditingText}
                    onSaveEdit={handleSaveEdit}
                    onCancelEdit={handleCancelEdit}
                    onDelete={handleDeleteComment}
                    onReply={handleOpenReply}
                    onReplyTextChange={setReplyText}
                    onSubmitReply={handleSubmitReply}
                    onCancelReply={handleCancelReply}
                  />

                ))}

              </div>

            )}

          </section>

        </div>

        {/* ==========================================
            SIDEBAR
        ========================================== */}

        <div className="col-lg-4">

          <div className="indian-border mb-4">

            <h4 className="lotus-header">
              Related Discussions
            </h4>

            <div className="list-group list-group-flush">

              {relatedPosts.length === 0 ? (

                <div className="list-group-item text-muted">
                  No related discussions available yet.
                </div>

              ) : (

                relatedPosts.map(item => (

                  <Link
                    key={item.id}
                    to={`/post/${item.id}`}
                    className="list-group-item list-group-item-action"
                  >

                    <div className="fw-bold">
                      {item.title}
                    </div>

                    <small className="text-muted">
                      By {item.author?.name || 'Community member'}
                    </small>

                  </Link>

                ))

              )}

            </div>

          </div>

          <div className="indian-border p-4">

            <h4 className="lotus-header">
              Continue the Conversation
            </h4>

            <p className="text-muted">
              Have a different perspective? Start a structured debate and invite the community to explore both sides.
            </p>

            <Link
              to="/create-debate"
              className="btn btn-primary w-100"
            >
              <i className="bi bi-chat-square-text me-2"></i>
              Create a Debate
            </Link>

          </div>

        </div>

      </div>

    </div>
  );
};

export default PostDetail;
