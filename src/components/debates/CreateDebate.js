
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { debateService } from '../../services/api';
import './create-debate.css';
import AIWritingAssistant from '../ai/AIWritingAssistant';
// ==================================================
// DEBATE CATEGORIES
// Preserve the existing database category values.
// ==================================================

const CATEGORIES = [
  {
    value: 'Philosophy',
    description: 'Explore ideas, ethics, knowledge and the nature of existence.',
    icon: 'bi-book'
  },
  {
    value: 'Education',
    description: 'Discuss learning, academic systems and the future of education.',
    icon: 'bi-mortarboard'
  },
  {
    value: 'Mathematics',
    description: 'Explore mathematical ideas, methods and their applications.',
    icon: 'bi-calculator'
  },
  {
    value: 'Science',
    description: 'Examine scientific discoveries, evidence and innovation.',
    icon: 'bi-lightbulb'
  },
  {
    value: 'Culture',
    description: 'Discuss traditions, identity, values and cultural change.',
    icon: 'bi-globe-asia-australia'
  },
  {
    value: 'Politics',
    description: 'Explore governance, public policy and civic perspectives.',
    icon: 'bi-bank'
  },
  {
    value: 'Religion',
    description: 'Discuss belief systems, philosophy and spiritual traditions.',
    icon: 'bi-flower1'
  },
  {
    value: 'Technology',
    description: 'Examine emerging technologies and their impact on society.',
    icon: 'bi-cpu'
  },
  {
    value: 'Arts',
    description: 'Explore artistic expression, aesthetics and creativity.',
    icon: 'bi-palette'
  },
  {
    value: 'General',
    description: 'Start a thoughtful discussion on any other subject.',
    icon: 'bi-chat-square-text'
  }
];

// ==================================================
// DEBATE GUIDELINES
// ==================================================

const GUIDELINES = [
  'Frame your debate as a clear question or proposition.',
  'Choose a specific topic rather than something too broad.',
  'Provide enough context in the description.',
  'Select the most appropriate category.',
  'Be respectful and open to different viewpoints.'
];

// ==================================================
// CREATE DEBATE COMPONENT
// ==================================================

const CreateDebate = () => {
  const navigate = useNavigate();

  // Form fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Philosophy');

  // Submission state
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Selected category information
  const selectedCategory = CATEGORIES.find(
    (item) => item.value === category
  );

  // ==================================================
  // FORM VALIDATION
  // ==================================================

  const validateForm = () => {
    if (!title.trim()) {
      return 'Please enter a title for your debate.';
    }

    if (!description.trim()) {
      return 'Please provide a description for your debate.';
    }

    if (title.trim().length < 5) {
      return 'Your debate title should contain at least 5 characters.';
    }

    if (description.trim().length < 20) {
      return 'Please provide a little more context in your description.';
    }

    if (!CATEGORIES.some((item) => item.value === category)) {
      return 'Please select a valid debate category.';
    }

    return '';
  };

  // ==================================================
  // CREATE DEBATE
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
      navigate('/login');
      return;
    }

    setLoading(true);

    try {
      const response = await debateService.createDebate({
        title: title.trim(),
        description: description.trim(),
        category
      });

      const createdDebate = response.data;

      if (!createdDebate?.id) {
        throw new Error(
          'The server did not confirm debate creation.'
        );
      }

      // Open the newly created database debate.
      navigate(`/debate/${createdDebate.id}`);

    } catch (err) {
      console.error('Debate creation failed:', err);

      setError(
        err.response?.data?.message ||
        err.message ||
        'Unable to create debate. Please try again.'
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
    <div className="sv-create-debate">

      <div className="sv-create-debate__container">

        {/* BREADCRUMB */}

        <div className="sv-create-debate__breadcrumb">

          <button
            type="button"
            onClick={handleCancel}
            disabled={loading}
          >
            <i className="bi bi-arrow-left" />
            Back
          </button>

          <span>/</span>

          <Link to="/debates">
            Debates
          </Link>

          <span>/</span>

          <span>Create a debate</span>

        </div>

        {/* INTRODUCTION */}

        <header className="sv-create-debate__intro">

          <span className="sv-create-debate__eyebrow">
            <i className="bi bi-chat-square-quote" />
            Many perspectives, one Sabha
          </span>

          <h1>Start a conversation.</h1>

          <p>
            Great debates begin with meaningful questions.
            Introduce a proposition, provide its context and
            invite the community to explore different perspectives.
          </p>

        </header>

        {/* MAIN LAYOUT */}

        <div className="sv-create-debate__layout">

          {/* ==========================================
              DEBATE FORM
          ========================================== */}

          <main className="sv-create-debate__main">

            <form
              className="sv-create-debate__form"
              onSubmit={handleSubmit}
            >

              {/* FORM HEADING */}

              <div className="sv-create-debate__form-heading">

                <span className="sv-create-debate__form-icon">
                  <i className="bi bi-chat-square-text" />
                </span>

                <div>
                  <small>New community debate</small>
                  <h2>Frame the question</h2>
                </div>

              </div>

              <p className="sv-create-debate__form-intro">
                Give participants enough context to understand
                the question and develop their own positions.
              </p>

              {/* ERROR */}

              {error && (
                <div
                  className="sv-create-debate__alert"
                  role="alert"
                >
                  <i className="bi bi-exclamation-circle" />
                  <span>{error}</span>
                </div>
              )}

              {/* TITLE */}

              <div className="sv-create-debate__field">

                <div className="sv-create-debate__label-row">

                  <label htmlFor="sv-debate-title">
                    Debate title
                    <span className="sv-required">*</span>
                  </label>

                  <span>{title.length}/200</span>

                </div>

                <input
                  id="sv-debate-title"
                  type="text"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Enter a clear, concise title for your debate..."
                  maxLength={200}
                  required
                  disabled={loading}
                />

                <small>
                  A focused question makes it easier for people to participate.
                </small>

              </div>

              {/* DESCRIPTION */}

              <div className="sv-create-debate__field">

                <div className="sv-create-debate__label-row">

                  <label htmlFor="sv-debate-description">
                    Debate description
                    <span className="sv-required">*</span>
                  </label>

                  <span>{description.length} characters</span>

                </div>

                <textarea
                  id="sv-debate-description"
                  rows="8"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder={
                    'Introduce the topic...\n\n' +
                    'Explain the context, why the question matters ' +
                    'and what different sides might consider.'
                  }
                  required
                  disabled={loading}
                />

                <div className="sv-create-debate__writing-tip">
                  <i className="bi bi-lightbulb" />

                  <span>
                    Provide context without giving away the answer.
                    Leave room for meaningful disagreement.
                  </span>
                </div>

              </div>
              {/* SABHA AI WRITING COMPANION */}

<AIWritingAssistant
  mode="debate"
  title={title}
  content={description}
  category={category}
  onApplyTitle={setTitle}
  onApplyContent={setDescription}
/>

              {/* CATEGORY */}

              <div className="sv-create-debate__field">

                <div className="sv-create-debate__label-row">

                  <label htmlFor="sv-debate-category">
                    Knowledge category
                    <span className="sv-required">*</span>
                  </label>

                </div>

                <select
                  id="sv-debate-category"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  required
                  disabled={loading}
                >
                  {CATEGORIES.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.value}
                    </option>
                  ))}
                </select>

                {selectedCategory && (
                  <div className="sv-create-debate__category-info">

                    <span>
                      <i className={`bi ${selectedCategory.icon}`} />
                    </span>

                    <div>
                      <strong>{selectedCategory.value}</strong>
                      <small>{selectedCategory.description}</small>
                    </div>

                  </div>
                )}

              </div>

              {/* FORM FOOTER */}

              <div className="sv-create-debate__footer">

                <div className="sv-create-debate__footer-note">
                  <i className="bi bi-shield-check" />

                  <span>
                    Encourage respectful, evidence-based discussion.
                  </span>
                </div>

                <div className="sv-create-debate__actions">

                  <button
                    type="button"
                    className="sv-create-debate__cancel"
                    onClick={handleCancel}
                    disabled={loading}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="sv-create-debate__submit"
                    disabled={
                      loading ||
                      !title.trim() ||
                      !description.trim()
                    }
                  >
                    {loading ? (
                      <>
                        <span
                          className="spinner-border spinner-border-sm"
                          aria-hidden="true"
                        />
                        Creating...
                      </>
                    ) : (
                      <>
                        <i className="bi bi-send" />
                        Create debate
                      </>
                    )}
                  </button>

                </div>

              </div>

            </form>

          </main>

          {/* ==========================================
              SIDEBAR
          ========================================== */}

          <aside className="sv-create-debate__sidebar">

            {/* GUIDELINES */}

            <section className="sv-create-debate__sidebar-card">

              <div className="sv-create-debate__sidebar-heading">

                <span>
                  <i className="bi bi-journal-check" />
                </span>

                <div>
                  <small>A little guidance</small>
                  <h3>Debate guidelines</h3>
                </div>

              </div>

              <div className="sv-create-debate__guidelines">

                {GUIDELINES.map((guideline, index) => (
                  <div key={guideline}>

                    <span>
                      {String(index + 1).padStart(2, '0')}
                    </span>

                    <p>{guideline}</p>

                  </div>
                ))}

              </div>

            </section>

            {/* WHAT HAPPENS NEXT */}

            <section className="sv-create-debate__sidebar-card">

              <div className="sv-create-debate__sidebar-heading">

                <span>
                  <i className="bi bi-diagram-3" />
                </span>

                <div>
                  <small>After publishing</small>
                  <h3>Let the discussion begin</h3>
                </div>

              </div>

              <div className="sv-create-debate__steps">

                <div>
                  <span className="sv-create-debate__step-number">
                    01
                  </span>

                  <div>
                    <strong>Community joins</strong>
                    <p>
                      Participants read your proposition and choose a stance.
                    </p>
                  </div>
                </div>

                <div>
                  <span className="sv-create-debate__step-number">
                    02
                  </span>

                  <div>
                    <strong>Arguments emerge</strong>
                    <p>
                      Proponents, opponents and neutral voices share ideas.
                    </p>
                  </div>
                </div>

                <div>
                  <span className="sv-create-debate__step-number">
                    03
                  </span>

                  <div>
                    <strong>Perspectives connect</strong>
                    <p>
                      The community explores different ways of thinking.
                    </p>
                  </div>
                </div>

              </div>

            </section>

            {/* COMMUNITY MESSAGE */}

            <section className="sv-create-debate__community-card">

              <div className="sv-create-debate__community-symbol">
                विद्या
              </div>

              <h3>Different perspectives. Deeper understanding.</h3>

              <p>
                A good debate does not simply seek agreement.
                It creates space to question, learn and grow.
              </p>

            </section>

            {/* BACK LINK */}

            <Link
              to="/debates"
              className="sv-create-debate__sidebar-link"
            >
              Explore existing debates
              <i className="bi bi-arrow-up-right" />
            </Link>

          </aside>

        </div>

      </div>

    </div>
  );
};

export default CreateDebate;
