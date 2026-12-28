
import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import DiscussionIntelligence from '../ai/DiscussionIntelligence';
import {
  postService,
  commentService,
  savedPostService
} from '../../services/api';

import './post-detail.css';

// ==================================================
// CONSTANTS
// ==================================================

const POST_CATEGORIES = [
  { value: 'philosophy', label: 'Philosophy' },
  { value: 'ayurveda', label: 'Ayurveda' },
  { value: 'music', label: 'Music' },
  { value: 'history', label: 'History' },
  { value: 'yoga', label: 'Yoga' },
  { value: 'architecture', label: 'Architecture' },
  { value: 'literature', label: 'Literature' },
  { value: 'science', label: 'Science' }
];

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

const countComments = (items = []) => (
  items.reduce(
    (total, item) => total + 1 + countComments(item.replies || []),
    0
  )
);

const updateCommentTree = (items, targetId, updater) => (
  items.map((item) => {
    if (item.id === targetId) {
      return updater(item);
    }

    return {
      ...item,
      replies: updateCommentTree(
        item.replies || [],
        targetId,
        updater
      )
    };
  })
);

const appendReplyToTree = (items, parentId, newReply) => (
  items.map((item) => {
    if (item.id === parentId) {
      return {
        ...item,
        replies: [...(item.replies || []), newReply]
      };
    }

    return {
      ...item,
      replies: appendReplyToTree(
        item.replies || [],
        parentId,
        newReply
      )
    };
  })
);

const removeCommentFromTree = (items, targetId) => (
  items
    .filter((item) => item.id !== targetId)
    .map((item) => ({
      ...item,
      replies: removeCommentFromTree(
        item.replies || [],
        targetId
      )
    }))
);

// ==================================================
// COMMENT THREAD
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

  const authorName = comment.author?.name || 'Community member';

  const indentation = Math.min(depth, 5) * 18;

  const [showReplies, setShowReplies] = useState(true);

  return (
    <div
      className={`sv-comment-thread ${
        depth > 0 ? 'sv-comment-thread--nested' : ''
      }`}
      style={{
        marginLeft: `${indentation}px`,
        '--comment-depth': depth
      }}
    >

      <article className="sv-comment-card">

        {/* AUTHOR */}

        <div className="sv-comment-card__header">

          <div className="sv-comment-author">

            {comment.author?.profileImage ? (
              <img
                src={comment.author.profileImage}
                alt={authorName}
                width="40"
                height="40"
                className="sv-comment-avatar-image"
              />
            ) : (
              <div className="sv-comment-avatar">
                {authorName.charAt(0).toUpperCase()}
              </div>
            )}

            <div className="sv-comment-author__details">
              <strong>{authorName}</strong>

              {depth > 0 && <span>Reply</span>}
            </div>

          </div>

          <time dateTime={comment.createdAt}>
            {formatDate(comment.createdAt)}
          </time>

        </div>

        {/* COMMENT CONTENT OR EDIT FORM */}

        {isEditing ? (

          <form
            onSubmit={(event) => onSaveEdit(event, comment.id)}
            className="sv-comment-edit-form"
          >

            <label htmlFor={`edit-comment-${comment.id}`}>
              Edit your comment
            </label>

            <textarea
              id={`edit-comment-${comment.id}`}
              rows="4"
              value={editingText}
              onChange={(event) => onEditTextChange(event.target.value)}
              disabled={isSaving}
              required
            />

            <div className="sv-comment-form-actions">

              <button
                type="submit"
                className="sv-small-button sv-small-button--primary"
                disabled={isSaving}
              >
                {isSaving ? 'Saving...' : 'Save changes'}
              </button>

              <button
                type="button"
                className="sv-small-button sv-small-button--secondary"
                onClick={onCancelEdit}
                disabled={isSaving}
              >
                Cancel
              </button>

            </div>

          </form>

        ) : (

          <p className="sv-comment-card__content">
            {comment.content}
          </p>

        )}

        {/* COMMENT ACTIONS */}

        {!isEditing && (

          <div className="sv-comment-actions">

            <button
              type="button"
              className={`sv-small-button ${
                comment.hasUpvoted
                  ? 'sv-small-button--voted'
                  : 'sv-small-button--secondary'
              }`}
              onClick={() => onVote(comment.id)}
              disabled={isVoting}
              aria-pressed={comment.hasUpvoted}
            >
              <i className={`bi ${
                comment.hasUpvoted
                  ? 'bi-hand-thumbs-up-fill'
                  : 'bi-hand-thumbs-up'
              }`} />

              {isVoting ? 'Updating...' : comment.upvotes ?? 0}
            </button>

            <button
              type="button"
              className="sv-small-button sv-small-button--secondary"
              onClick={() => (
                isReplying ? onCancelReply() : onReply(comment.id)
              )}
              disabled={Boolean(replyingToId && !isReplying)}
            >
              <i className="bi bi-reply" />
              {isReplying ? 'Cancel reply' : 'Reply'}
            </button>

            {isOwner && (
              <>

                <button
                  type="button"
                  className="sv-small-button sv-small-button--secondary"
                  onClick={() => onEdit(comment)}
                  disabled={isDeleting || isVoting}
                >
                  <i className="bi bi-pencil" />
                  Edit
                </button>

                <button
                  type="button"
                  className="sv-small-button sv-small-button--danger"
                  onClick={() => onDelete(comment.id)}
                  disabled={isDeleting}
                >
                  <i className="bi bi-trash" />
                  {isDeleting ? 'Deleting...' : 'Delete'}
                </button>

              </>
            )}

          </div>

        )}

        {/* REPLY FORM */}

        {isReplying && (

          <form
            onSubmit={(event) => onSubmitReply(event, comment.id)}
            className="sv-inline-reply-form"
          >

            <label htmlFor={`reply-${comment.id}`}>
              Reply to {authorName}
            </label>

            <textarea
              id={`reply-${comment.id}`}
              rows="3"
              value={replyText}
              onChange={(event) => onReplyTextChange(event.target.value)}
              placeholder="Write a thoughtful response..."
              disabled={isSubmittingReply}
              required
            />

            <div className="sv-comment-form-actions">

              <button
                type="submit"
                className="sv-small-button sv-small-button--primary"
                disabled={isSubmittingReply}
              >
                {isSubmittingReply ? 'Posting...' : 'Post reply'}
              </button>

              <button
                type="button"
                className="sv-small-button sv-small-button--secondary"
                onClick={onCancelReply}
                disabled={isSubmittingReply}
              >
                Cancel
              </button>

            </div>

          </form>

        )}

      </article>

      {/* SHOW / HIDE REPLIES */}

      {replies.length > 0 && (
        <button
          type="button"
          className="sv-replies-toggle"
          onClick={() => setShowReplies((previous) => !previous)}
          aria-expanded={showReplies}
        >
          <i className={`bi ${
            showReplies ? 'bi-chevron-up' : 'bi-chevron-down'
          }`} />

          {showReplies
            ? `Hide ${replies.length} ${replies.length === 1 ? 'reply' : 'replies'}`
            : `Show ${replies.length} ${replies.length === 1 ? 'reply' : 'replies'}`}
        </button>
      )}

      {/* RECURSIVE NESTED COMMENTS */}

      {showReplies && replies.length > 0 && (
        <div className="sv-nested-replies">

          {replies.map((reply) => (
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

  // Post editing
  const [isEditingPost, setIsEditingPost] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState('philosophy');
  const [editContent, setEditContent] = useState('');
  const [postSaving, setPostSaving] = useState(false);
  const [postEditError, setPostEditError] = useState('');
  const [postEditSuccess, setPostEditSuccess] = useState('');

  // Post deletion
  const [postDeleting, setPostDeleting] = useState(false);
  const [postDeleteError, setPostDeleteError] = useState('');

  // Post voting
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

  // Comment editing
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editingText, setEditingText] = useState('');
  const [savingComment, setSavingComment] = useState(false);

  // Comment deletion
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

  const isAuthenticated = Boolean(localStorage.getItem('token'));

  // Only the author of this post can edit it.
  const isPostOwner = Boolean(
    currentUserId &&
    post?.author?.id &&
    String(currentUserId) === String(post.author.id)
  );

  // ==================================================
  // FETCH POST
  // ==================================================

  useEffect(() => {
    let active = true;

    const fetchPost = async () => {
      setLoading(true);
      setError('');

      setIsEditingPost(false);
      setPostEditError('');
      setPostEditSuccess('');
      setPostDeleteError('');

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
        setComments([]);
        setRelatedPosts([]);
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
          allPosts
            .filter((item) =>
              item.id !== fetchedPost.id &&
              item.category === fetchedPost.category
            )
            .slice(0, 5)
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

  // ==================================================
  // FETCH BOOKMARK STATUS
  // ==================================================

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
            saved.some((item) => String(item.id) === String(id))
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

  // ==================================================
  // START EDITING POST
  // ==================================================

  const handleStartPostEdit = () => {
    if (!isPostOwner || !post) return;

    setEditTitle(post.title || '');
    setEditCategory(post.category || 'philosophy');
    setEditContent(post.content || '');

    setPostEditError('');
    setPostEditSuccess('');
    setIsEditingPost(true);
  };

  // ==================================================
  // CANCEL POST EDIT
  // ==================================================

  const handleCancelPostEdit = () => {
    if (postSaving) return;

    setIsEditingPost(false);
    setEditTitle('');
    setEditCategory('philosophy');
    setEditContent('');
    setPostEditError('');
  };

  // ==================================================
  // SAVE POST EDIT
  // ==================================================

  const handleSavePostEdit = async (event) => {
    event.preventDefault();

    if (!isPostOwner || !post || postSaving) return;

    const cleanTitle = editTitle.trim();
    const cleanContent = editContent.trim();

    if (!cleanTitle || !cleanContent) {
      setPostEditError('Title and content are required.');
      return;
    }

    if (cleanTitle.length < 5) {
      setPostEditError('The title must contain at least 5 characters.');
      return;
    }

    if (cleanContent.length < 20) {
      setPostEditError('The content must contain at least 20 characters.');
      return;
    }

    if (!localStorage.getItem('token')) {
      navigate('/login');
      return;
    }

    setPostSaving(true);
    setPostEditError('');
    setPostEditSuccess('');

    try {
      const response = await postService.updatePost(post.id, {
        title: cleanTitle,
        content: cleanContent,
        category: editCategory
      });

      const updatedPost = response.data;

      if (!updatedPost?.id) {
        throw new Error('The server did not confirm the post update.');
      }

      // Update the displayed post immediately.
      setPost((previous) => ({
        ...previous,
        ...updatedPost,
        title: updatedPost.title || cleanTitle,
        content: updatedPost.content || cleanContent,
        category: updatedPost.category || editCategory,
        upvotes: previous.upvotes,
        hasUpvoted: previous.hasUpvoted
      }));

      setIsEditingPost(false);
      setPostEditSuccess('Your post has been updated successfully!');

    } catch (err) {
      console.error('Post update failed:', err);
      setPostEditError(getErrorMessage(err));
    } finally {
      setPostSaving(false);
    }
  };

const handleDeletePost = async () => {
  if (!isPostOwner || !post || postDeleting) return;

  const confirmed = window.confirm(
    `Delete "${post.title}"?\n\nThis will permanently delete the post, its comments, votes and bookmarks. This action cannot be undone.`
  );

  if (!confirmed) return;

  if (!localStorage.getItem('token')) {
    navigate('/login');
    return;
  }

  setPostDeleting(true);
  setPostDeleteError('');

  try {
    await postService.deletePost(post.id);

    navigate('/posts', { replace: true });
  } catch (err) {
    setPostDeleteError(getErrorMessage(err));
  } finally {
    setPostDeleting(false);
  }
};

  // ==================================================
  // TOGGLE POST VOTE
  // ==================================================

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

      setPost((previous) => ({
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

  // ==================================================
  // TOGGLE COMMENT VOTE
  // ==================================================

  const handleToggleCommentVote = async (commentId) => {
    if (votingCommentIds.has(commentId)) return;

    if (!localStorage.getItem('token')) {
      navigate('/login');
      return;
    }

    setVoteError('');

    setVotingCommentIds((previous) => {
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

      setComments((previous) =>
        updateCommentTree(previous, commentId, (comment) => ({
          ...comment,
          upvotes,
          hasUpvoted
        }))
      );

    } catch (err) {
      setVoteError(getErrorMessage(err));
    } finally {
      setVotingCommentIds((previous) => {
        const next = new Set(previous);
        next.delete(commentId);
        return next;
      });
    }
  };

  // ==================================================
  // CREATE ROOT COMMENT
  // ==================================================

  const handleCommentSubmit = async (event) => {
    event.preventDefault();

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

      setComments((previous) => [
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

  // ==================================================
  // NESTED REPLIES
  // ==================================================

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

  const handleSubmitReply = async (event, parentId) => {
    event.preventDefault();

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

      setComments((previous) =>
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

  // ==================================================
  // COMMENT OWNERSHIP
  // ==================================================

  const canManageComment = (comment) => (
    Boolean(
      currentUserId &&
      comment.author?.id &&
      String(currentUserId) === String(comment.author.id)
    )
  );

  // ==================================================
  // EDIT COMMENT
  // ==================================================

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

  const handleSaveEdit = async (event, commentId) => {
    event.preventDefault();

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

      setComments((previous) =>
        updateCommentTree(previous, commentId, (comment) => ({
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

  // ==================================================
  // DELETE COMMENT AND NESTED REPLIES
  // ==================================================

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

      setComments((previous) =>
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

  // ==================================================
  // PERSISTENT BOOKMARK TOGGLE
  // ==================================================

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
      setBookmarkError(getErrorMessage(err));
    } finally {
      setBookmarkLoading(false);
    }
  };

  // ==================================================
  // SHARE POST
  // ==================================================

  const handleShare = async () => {
    if (!post) return;

    const shareData = {
      title: post.title,
      text: `Read this discussion on SabhaVerse: ${post.title}`,
      url: window.location.href
    };

    setShareMessage('');

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareData.url);
        setShareMessage('Post link copied to clipboard!');
      } else {
        setShareMessage('Sharing is not available in this browser.');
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
      <div className="sv-post-detail">
        <div className="sv-post-loading">
          <div className="spinner-border" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>

          <p>Preparing the discussion...</p>
        </div>
      </div>
    );
  }

  // ==================================================
  // ERROR STATE
  // ==================================================

  if (error || !post) {
    return (
      <div className="sv-post-detail">
        <div className="sv-post-container">

          <div className="sv-post-error">

            <span>
              <i className="bi bi-exclamation-circle" />
            </span>

            <h2>We couldn't open this discussion</h2>

            <p>{error || 'Post not found.'}</p>

            <Link to="/posts" className="sv-post-button">
              <i className="bi bi-arrow-left" />
              Back to discussions
            </Link>

          </div>

        </div>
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
    <div className="sv-post-detail">

      <div className="sv-post-container">

        {/* BREADCRUMB */}

        <div className="sv-post-breadcrumb">

          <Link to="/posts">
            <i className="bi bi-arrow-left" />
            All discussions
          </Link>

          <span>/</span>

          <Link
            to={`/category/${(post.category || 'general').toLowerCase()}`}
          >
            {post.category || 'General'}
          </Link>

        </div>

        <div className="sv-post-layout">

          {/* ==========================================
              MAIN POST CONTENT
          ========================================== */}

          <main className="sv-post-main">

            {/* POST HEADER */}

            <header className="sv-post-header">

              <div className="sv-post-header__meta">

                <Link
                  to={`/category/${(post.category || 'general').toLowerCase()}`}
                  className="sv-post-category"
                >
                  {post.category || 'General'}
                </Link>

                <time dateTime={post.createdAt}>
                  {formatDate(post.createdAt)}
                </time>

              </div>

              <span className="sv-post-eyebrow">
                <i className="bi bi-journal-text" />
                From the SabhaVerse community
              </span>

              <h1>{post.title}</h1>

              <div className="sv-post-author">

                {post.author?.profileImage ? (
                  <img
                    src={post.author.profileImage}
                    alt={authorName}
                    width="46"
                    height="46"
                    className="sv-post-author__image"
                  />
                ) : (
                  <div className="sv-post-author__avatar">
                    {authorName.charAt(0).toUpperCase()}
                  </div>
                )}

                <div className="sv-post-author__details">
                  <strong>{authorName}</strong>

                  <span>
                    Contributor

                    {typeof post.author?.reputation === 'number' &&
                      ` · Reputation: ${post.author.reputation}`}
                  </span>
                </div>

                <span className="sv-post-author__label">
                  <i className="bi bi-patch-check" />
                  Community contribution
                </span>

              </div>

              {/* AUTHOR-ONLY POST ACTIONS */}

              {isPostOwner && !isEditingPost && (
                <div className="sv-post-owner-actions">
                  <span>
                    <i className="bi bi-person-check" />
                    Your post
                  </span>

                  <div className="sv-post-owner-actions__buttons">
                    <button
                      type="button"
                      className="sv-post-edit-trigger"
                      onClick={handleStartPostEdit}
                      disabled={postDeleting || postSaving}
                    >
                      <i className="bi bi-pencil-square" />
                      Edit post
                    </button>

                    <button
                      type="button"
                      className="sv-post-delete-trigger"
                      onClick={handleDeletePost}
                      disabled={postDeleting || postSaving}
                    >
                      <i className="bi bi-trash3" />
                      {postDeleting ? 'Deleting...' : 'Delete post'}
                    </button>
                  </div>
                </div>
              )}

              {isPostOwner && postDeleteError && (
                <div className="sv-post-alert" role="alert">
                  <i className="bi bi-exclamation-circle" />
                  {postDeleteError}
                </div>
              )}

            </header>

            {/* POST EDIT SUCCESS */}

            {postEditSuccess && (
              <div className="sv-post-success" role="status">
                <i className="bi bi-check-circle" />
                {postEditSuccess}
              </div>
            )}

            {/* ==========================================
                EDIT POST FORM
            ========================================== */}

            {isEditingPost ? (

              <form
                onSubmit={handleSavePostEdit}
                className="sv-post-edit-form"
              >

                <div className="sv-post-edit-form__heading">

                  <span>
                    <i className="bi bi-pencil-square" />
                  </span>

                  <div>
                    <small>Author controls</small>
                    <h2>Edit your discussion</h2>
                  </div>

                </div>

                {postEditError && (
                  <div className="sv-post-alert" role="alert">
                    <i className="bi bi-exclamation-circle" />
                    {postEditError}
                  </div>
                )}

                <div className="sv-post-edit-field">

                  <div className="sv-post-edit-field__label">
                    <label htmlFor="sv-edit-post-title">
                      Post title
                    </label>

                    <span>{editTitle.length} characters</span>
                  </div>

                  <input
                    id="sv-edit-post-title"
                    type="text"
                    value={editTitle}
                    onChange={(event) => setEditTitle(event.target.value)}
                    required
                    disabled={postSaving}
                  />

                </div>

                <div className="sv-post-edit-field">

                  <label htmlFor="sv-edit-post-category">
                    Category
                  </label>

                  <select
                    id="sv-edit-post-category"
                    value={editCategory}
                    onChange={(event) => setEditCategory(event.target.value)}
                    required
                    disabled={postSaving}
                  >
                    {POST_CATEGORIES.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>

                </div>

                <div className="sv-post-edit-field">

                  <div className="sv-post-edit-field__label">
                    <label htmlFor="sv-edit-post-content">
                      Post content
                    </label>

                    <span>{editContent.length} characters</span>
                  </div>

                  <textarea
                    id="sv-edit-post-content"
                    rows="12"
                    value={editContent}
                    onChange={(event) => setEditContent(event.target.value)}
                    required
                    disabled={postSaving}
                  />

                </div>

                <div className="sv-post-edit-form__footer">

                  <span>
                    <i className="bi bi-shield-check" />
                    Only you can edit this contribution.
                  </span>

                  <div>

                    <button
                      type="button"
                      className="sv-post-edit-cancel"
                      onClick={handleCancelPostEdit}
                      disabled={postSaving}
                    >
                      Cancel
                    </button>

                    <button
                      type="submit"
                      className="sv-post-button"
                      disabled={
                        postSaving ||
                        !editTitle.trim() ||
                        !editContent.trim()
                      }
                    >
                      {postSaving ? (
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

                </div>

              </form>

            ) : (

              /* ==========================================
                  NORMAL POST CONTENT
              ========================================== */

              <article className="sv-post-content">

                <div className="sv-post-content__label">
                  The discussion
                </div>

                <div className="sv-post-content__text">
                  {post.content}
                </div>

              </article>

            )}

            {/* POST ACTION ERRORS */}

            {(voteError || bookmarkError) && (
              <div className="sv-post-alert" role="alert">
                <i className="bi bi-exclamation-circle" />
                {voteError || bookmarkError}
              </div>
            )}

            {/* POST ACTIONS */}

            {!isEditingPost && (
              <div className="sv-post-actions">

                <div className="sv-post-actions__primary">

                  {/* UPVOTE */}

                  <button
                    type="button"
                    className={`sv-post-action-button ${
                      post.hasUpvoted ? 'is-active' : ''
                    }`}
                    onClick={handleTogglePostVote}
                    disabled={voteLoading}
                    aria-pressed={post.hasUpvoted}
                  >
                    <i className={`bi ${
                      post.hasUpvoted
                        ? 'bi-hand-thumbs-up-fill'
                        : 'bi-hand-thumbs-up'
                    }`} />

                    {voteLoading ? 'Updating...' : post.upvotes ?? 0}

                    <span>
                      {post.upvotes === 1 ? 'Upvote' : 'Upvotes'}
                    </span>
                  </button>

                  {/* DATABASE BOOKMARK */}

                  <button
                    type="button"
                    className={`sv-post-action-button ${
                      isSaved ? 'is-saved' : ''
                    }`}
                    onClick={handleToggleSave}
                    disabled={bookmarkLoading}
                    aria-pressed={isSaved}
                  >
                    <i className={`bi ${
                      isSaved ? 'bi-bookmark-fill' : 'bi-bookmark'
                    }`} />

                    {bookmarkLoading
                      ? 'Updating...'
                      : isSaved ? 'Saved' : 'Save'}
                  </button>

                </div>

                {/* SHARE */}

                <button
                  type="button"
                  className="sv-post-action-button sv-post-action-button--share"
                  onClick={handleShare}
                >
                  <i className="bi bi-share" />
                  Share
                </button>

              </div>
            )}

            {shareMessage && (
              <p className="sv-share-message" role="status">
                <i className="bi bi-check-circle" />
                {shareMessage}
              </p>
            )}
            {/* SABHA AI — DISCUSSION INTELLIGENCE */}

<DiscussionIntelligence
  type="post"
  discussionId={post.id}
/>

            {/* ==========================================
                COMMUNITY DISCUSSION
            ========================================== */}

            <section className="sv-post-discussion">

              <div className="sv-post-section-heading">

                <div>
                  <span className="sv-post-section-eyebrow">
                    Join the conversation
                  </span>

                  <h2>Community discussion</h2>

                  <p>
                    Share a thought, respond to an idea or add another perspective.
                  </p>
                </div>

                <span className="sv-post-comment-count">
                  {totalComments}{' '}
                  {totalComments === 1 ? 'comment' : 'comments'}
                </span>

              </div>

              {/* ROOT COMMENT FORM */}

              {isAuthenticated ? (

                <form
                  onSubmit={handleCommentSubmit}
                  className="sv-comment-composer"
                >

                  <div className="sv-comment-composer__heading">

                    <span className="sv-comment-composer__icon">
                      <i className="bi bi-pencil-square" />
                    </span>

                    <div>
                      <h3>Share your thoughts</h3>
                      <p>Your perspective adds to the discussion.</p>
                    </div>

                  </div>

                  {commentError && (
                    <div className="sv-post-alert" role="alert">
                      <i className="bi bi-exclamation-circle" />
                      {commentError}
                    </div>
                  )}

                  {commentSuccess && (
                    <div className="sv-post-success" role="status">
                      <i className="bi bi-check-circle" />
                      {commentSuccess}
                    </div>
                  )}

                  <textarea
                    value={commentText}
                    onChange={(event) => setCommentText(event.target.value)}
                    placeholder="Add a thoughtful comment to this discussion..."
                    rows="5"
                    disabled={submitting}
                    required
                  />

                  <div className="sv-comment-composer__footer">

                    <span>
                      <i className="bi bi-chat-quote" />
                      Keep the conversation constructive.
                    </span>

                    <button
                      type="submit"
                      className="sv-post-button"
                      disabled={submitting || !commentText.trim()}
                    >
                      {submitting ? (
                        <>
                          <span className="spinner-border spinner-border-sm" />
                          Publishing...
                        </>
                      ) : (
                        <>
                          Post comment
                          <i className="bi bi-arrow-up-right" />
                        </>
                      )}
                    </button>

                  </div>

                </form>

              ) : (

                <div className="sv-comment-login">

                  <div className="sv-comment-login__icon">
                    <i className="bi bi-chat-square-text" />
                  </div>

                  <h3>Join the conversation</h3>

                  <p>
                    Sign in to share your thoughts and respond to the community.
                  </p>

                  <Link to="/login" className="sv-post-button">
                    Login to comment
                    <i className="bi bi-arrow-right" />
                  </Link>

                </div>

              )}

              {/* COMMENT ACTION ERRORS */}

              {actionError && (
                <div className="sv-post-alert" role="alert">
                  <i className="bi bi-exclamation-circle" />
                  {actionError}
                </div>
              )}

              {/* COMMENT TREE */}

              {comments.length === 0 ? (

                <div className="sv-comments-empty">

                  <span>
                    <i className="bi bi-chat-left-text" />
                  </span>

                  <h3>Be the first to comment.</h3>

                  <p>
                    Meaningful conversations begin with a single thought.
                  </p>

                </div>

              ) : (

                <div className="sv-comments-list">

                  {comments.map((comment) => (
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

          </main>

          {/* ==========================================
              SIDEBAR
          ========================================== */}

          <aside className="sv-post-sidebar">

            {/* RELATED DISCUSSIONS */}

            <section className="sv-post-sidebar-card">

              <div className="sv-post-sidebar-card__heading">

                <span>
                  <i className="bi bi-collection" />
                </span>

                <div>
                  <small>Continue exploring</small>
                  <h3>Related discussions</h3>
                </div>

              </div>

              {relatedPosts.length === 0 ? (

                <div className="sv-related-posts-empty">
                  <p>No related discussions available yet.</p>

                  <Link to="/posts">
                    Explore all discussions
                    <i className="bi bi-arrow-right" />
                  </Link>
                </div>

              ) : (

                <div className="sv-related-posts-list">

                  {relatedPosts.map((item) => (
                    <Link
                      key={item.id}
                      to={`/post/${item.id}`}
                      className="sv-related-post-item"
                    >

                      <span>{item.category || 'General'}</span>

                      <strong>{item.title}</strong>

                      <small>
                        By {item.author?.name || 'Community member'}
                      </small>

                      <i className="bi bi-arrow-up-right" />

                    </Link>
                  ))}

                </div>

              )}

            </section>

            {/* CREATE DEBATE */}

            <section className="sv-post-sidebar-card sv-post-create-debate">

              <div className="sv-post-sidebar-card__heading">

                <span>
                  <i className="bi bi-chat-square-quote" />
                </span>

                <div>
                  <small>Explore another perspective</small>
                  <h3>Continue the conversation</h3>
                </div>

              </div>

              <p>
                Have a different perspective? Start a structured debate
                and invite the community to explore both sides.
              </p>

              <Link
                to="/create-debate"
                className="sv-post-button sv-post-button--full"
              >
                Create a debate
                <i className="bi bi-arrow-up-right" />
              </Link>

            </section>

            {/* BACK TO POSTS */}

            <Link
              to="/posts"
              className="sv-post-sidebar-back"
            >
              <i className="bi bi-arrow-left" />
              Browse all discussions
            </Link>

          </aside>

        </div>

      </div>

    </div>
  );
};

export default PostDetail;