
import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { postService } from '../../services/api';
import './create-post.css';
import AIWritingAssistant from '../ai/AIWritingAssistant';
// ==================================================
// POST CATEGORIES
// ==================================================

const CATEGORIES = [
  {
    value: 'philosophy',
    label: 'Philosophy',
    description: 'Ideas, schools of thought and the nature of existence.',
    icon: 'bi-book'
  },
  {
    value: 'ayurveda',
    label: 'Ayurveda',
    description: 'Traditional approaches to health and wellbeing.',
    icon: 'bi-heart-pulse'
  },
  {
    value: 'music',
    label: 'Music',
    description: 'Raga, rhythm, instruments and musical traditions.',
    icon: 'bi-music-note-beamed'
  },
  {
    value: 'history',
    label: 'History',
    description: 'Stories, texts and events that shaped India.',
    icon: 'bi-hourglass-split'
  },
  {
    value: 'yoga',
    label: 'Yoga',
    description: 'Movement, discipline, philosophy and awareness.',
    icon: 'bi-person'
  },
  {
    value: 'architecture',
    label: 'Architecture',
    description: 'India’s built heritage, design and spatial traditions.',
    icon: 'bi-building'
  },
  {
    value: 'literature',
    label: 'Literature',
    description: 'Classical texts, poetry and literary traditions.',
    icon: 'bi-journal-richtext'
  },
  {
    value: 'science',
    label: 'Science',
    description: 'Mathematics, astronomy and scientific discovery.',
    icon: 'bi-lightbulb'
  }
];

// ==================================================
// CREATE POST COMPONENT
// ==================================================

const CreatePost = ({ user }) => {
  const navigate = useNavigate();

  // Form state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('philosophy');
  const [content, setContent] = useState('');

  // Submission state
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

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
  // SELECTED CATEGORY DETAILS
  // ==================================================

  const selectedCategory = CATEGORIES.find(
    (item) => item.value === category
  );

  // ==================================================
  // FORM VALIDATION
  // ==================================================

  const validateForm = () => {
    if (!title.trim()) {
      return 'Please enter a title for your post.';
    }

    if (!content.trim()) {
      return 'Please write some content before publishing.';
    }

    if (title.trim().length < 5) {
      return 'Your title should contain at least 5 characters.';
    }

    if (content.trim().length < 20) {
      return 'Please expand your post to at least 20 characters.';
    }

    return '';
  };

  // ==================================================
  // SUBMIT POST
  // ==================================================

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (loading) return;

    setError('');

    const validationError = validateForm();

    if (validationError) {
      setError(validationError);
      return;
    }

    const token = localStorage.getItem('token');

    if (!token) {
      setError('Please log in before publishing.');
      navigate('/login');
      return;
    }

    setLoading(true);

    try {
      const response = await postService.createPost({
        title: title.trim(),
        content: content.trim(),
        category
      });

      if (!response?.data?.id) {
        throw new Error(
          'The server did not confirm post creation.'
        );
      }

      // Open the newly created database post.
      navigate(`/post/${response.data.id}`);

    } catch (err) {
      console.error('Post creation failed:', err);

      setError(
        err.response?.data?.message ||
        err.message ||
        'Unable to publish your post. Please try again.'
      );

    } finally {
      setLoading(false);
    }
  };

  // ==================================================
  // CANCEL
  // ==================================================

  const handleCancel = () => {
    if (loading) return;

    navigate(-1);
  };

  // ==================================================
  // RENDER
  // ==================================================

  return (
    <div className="sv-create-post">

      <div className="sv-create-post__container">

        {/* BREADCRUMB */}

        <div className="sv-create-post__breadcrumb">
          <button
            type="button"
            onClick={handleCancel}
            disabled={loading}
          >
            <i className="bi bi-arrow-left" />
            Back
          </button>

          <span>/</span>

          <span>Create a post</span>
        </div>

        {/* PAGE INTRODUCTION */}

        <header className="sv-create-post__intro">

          <span className="sv-create-post__eyebrow">
            <i className="bi bi-feather" />
            Your ideas belong here
          </span>

          <h1>Share what you know.</h1>

          <p>
            Every meaningful conversation begins with an idea.
            Share your knowledge, ask a question or introduce
            a perspective to the SabhaVerse community.
          </p>

        </header>

        {/* MAIN FORM LAYOUT */}

        <div className="sv-create-post__layout">

          <main className="sv-create-post__main">

            <form
              onSubmit={handleSubmit}
              className="sv-create-post__form"
            >

              {/* FORM HEADER */}

              <div className="sv-create-post__form-heading">

                <div className="sv-create-post__form-icon">
                  <i className="bi bi-journal-plus" />
                </div>

                <div>
                  <span>New contribution</span>
                  <h2>Create a discussion</h2>
                </div>

              </div>

              {/* ERROR MESSAGE */}

              {error && (
                <div
                  className="sv-create-post__alert"
                  role="alert"
                >
                  <i className="bi bi-exclamation-circle" />
                  <span>{error}</span>
                </div>
              )}

              {/* TITLE */}

              <div className="sv-create-post__field">

                <div className="sv-create-post__label-row">
                  <label htmlFor="sv-post-title">
                    Post title
                    <span className="sv-required">*</span>
                  </label>

                  <span>{title.length} characters</span>
                </div>

                <input
                  id="sv-post-title"
                  type="text"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Give your discussion a clear, meaningful title..."
                  required
                  disabled={loading}
                />

                <small>
                  Choose a title that helps readers understand your idea.
                </small>

              </div>

              {/* CATEGORY */}

              <div className="sv-create-post__field">

                <div className="sv-create-post__label-row">
                  <label htmlFor="sv-post-category">
                    Knowledge category
                    <span className="sv-required">*</span>
                  </label>
                </div>

                <select
                  id="sv-post-category"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  required
                  disabled={loading}
                >
                  {CATEGORIES.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>

                {selectedCategory && (
                  <div className="sv-create-post__category-info">

                    <span>
                      <i className={`bi ${selectedCategory.icon}`} />
                    </span>

                    <div>
                      <strong>{selectedCategory.label}</strong>
                      <small>{selectedCategory.description}</small>
                    </div>

                  </div>
                )}

              </div>

              {/* CONTENT */}

              <div className="sv-create-post__field">

                <div className="sv-create-post__label-row">
                  <label htmlFor="sv-post-content">
                    Your contribution
                    <span className="sv-required">*</span>
                  </label>

                  <span>{content.length} characters</span>
                </div>

                <textarea
                  id="sv-post-content"
                  rows="11"
                  value={content}
                  onChange={(event) => setContent(event.target.value)}
                  placeholder={
                    'Begin with your idea...\n\n' +
                    'Explain the context, share your reasoning, ' +
                    'and support your perspective with examples or evidence.'
                  }
                  required
                  disabled={loading}
                />

                <div className="sv-create-post__writing-tip">
                  <i className="bi bi-lightbulb" />

                  <span>
                    Thoughtful explanations and supporting evidence
                    make discussions more valuable.
                  </span>
                </div>

              </div>
              {/* SABHA AI WRITING COMPANION */}

<AIWritingAssistant
  mode="post"
  title={title}
  content={content}
  category={category}
  onApplyTitle={setTitle}
  onApplyContent={setContent}
/>

              {/* FORM FOOTER */}

              <div className="sv-create-post__footer">

                <div className="sv-create-post__footer-note">
                  <i className="bi bi-shield-check" />

                  <span>
                    Your contribution will be visible to the community.
                  </span>
                </div>

                <div className="sv-create-post__actions">

                  <button
                    type="button"
                    className="sv-create-post__cancel"
                    onClick={handleCancel}
                    disabled={loading}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="sv-create-post__publish"
                    disabled={
                      loading ||
                      !title.trim() ||
                      !content.trim()
                    }
                  >
                    {loading ? (
                      <>
                        <span
                          className="spinner-border spinner-border-sm"
                          aria-hidden="true"
                        />
                        Publishing...
                      </>
                    ) : (
                      <>
                        <i className="bi bi-send" />
                        Publish post
                      </>
                    )}
                  </button>

                </div>

              </div>

            </form>

          </main>

          {/* SIDEBAR */}

          <aside className="sv-create-post__sidebar">

            {/* WRITING GUIDE */}

            <section className="sv-create-post__sidebar-card">

              <div className="sv-create-post__sidebar-heading">
                <span>
                  <i className="bi bi-journal-check" />
                </span>

                <div>
                  <small>A little guidance</small>
                  <h3>Writing a good post</h3>
                </div>
              </div>

              <div className="sv-create-post__guide-list">

                <div>
                  <span>01</span>
                  <p>Start with one clear idea or question.</p>
                </div>

                <div>
                  <span>02</span>
                  <p>Organise your thoughts into meaningful paragraphs.</p>
                </div>

                <div>
                  <span>03</span>
                  <p>Use examples and evidence to support your ideas.</p>
                </div>

                <div>
                  <span>04</span>
                  <p>Keep your language respectful and constructive.</p>
                </div>

              </div>

            </section>

            {/* COMMUNITY NOTE */}

            <section className="sv-create-post__sidebar-card sv-create-post__community-card">

              <div className="sv-create-post__community-symbol">
                <span>विद्या</span>
              </div>

              <h3>Knowledge grows when it is shared.</h3>

              <p>
                Add your perspective to a living conversation
                around India's rich intellectual heritage.
              </p>

            </section>

            {/* RETURN LINK */}

            <Link
              to="/posts"
              className="sv-create-post__sidebar-link"
            >
              Explore community discussions
              <i className="bi bi-arrow-up-right" />
            </Link>

          </aside>

        </div>

      </div>

    </div>
  );
};

export default CreatePost;
