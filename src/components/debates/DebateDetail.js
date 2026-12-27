
import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { debateService } from '../../services/api';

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

  // ---------------------------------------------
  // FETCH DEBATE FROM DATABASE
  // ---------------------------------------------

  useEffect(() => {
    let active = true;

    const fetchDebate = async () => {
      setLoading(true);
      setError('');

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

        setLoading(false);
        return;
      }

      const fetchedDebate = debateResult.value.data;

      setDebate(fetchedDebate);

      const debateList =
        results[1].status === 'fulfilled'
          ? results[1].value.data.debates || []
          : [];

      setRelatedDebates(
        debateList.filter(
          item =>
            item.category === fetchedDebate.category &&
            item.id !== fetchedDebate.id
        ).slice(0, 5)
      );

      setLoading(false);
    };

    fetchDebate();

    return () => {
      active = false;
    };
  }, [id]);

  // ---------------------------------------------
  // SUBMIT A DEBATE RESPONSE
  // ---------------------------------------------

  const handleSubmit = async (e) => {
    e.preventDefault();

    setSubmitError('');

    if (!content.trim()) {
      setSubmitError('Please write your argument before submitting.');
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
        throw new Error('Server did not confirm your response.');
      }

      setDebate(previous => ({
        ...previous,
        replies: [...(previous.replies || []), newReply]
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

  // ---------------------------------------------
  // LOADING STATE
  // ---------------------------------------------

  if (loading) {
    return (
      <div className="container text-center py-5">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
        <p className="text-muted mt-3">Loading debate...</p>
      </div>
    );
  }

  // ---------------------------------------------
  // ERROR STATE
  // ---------------------------------------------

  if (error || !debate) {
    return (
      <div className="container py-5">
        <div className="alert alert-danger">
          {error || 'Debate not found.'}
        </div>

        <Link to="/debates" className="btn btn-primary">
          Back to Debates
        </Link>
      </div>
    );
  }

  // ---------------------------------------------
  // DERIVED DATA
  // ---------------------------------------------

  const replies = debate.replies || [];

  const countByRole = (selectedRole) =>
    replies.filter(
      reply => reply.role === selectedRole
    ).length;

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  // ---------------------------------------------
  // MAIN UI
  // ---------------------------------------------

  return (
    <div className="container py-5">

      <div className="row">

        {/* MAIN DEBATE */}

        <div className="col-lg-8">

          {/* DEBATE HEADER */}

          <div className="mb-4">

            <div className="d-flex align-items-center mb-3">

              <Link
                to={`/category/${debate.category.toLowerCase()}`}
                className="badge me-2 text-decoration-none"
                style={{ backgroundColor: 'var(--saffron)' }}
              >
                {debate.category}
              </Link>

              <span className="text-muted">
                {formatDate(debate.createdAt)}
              </span>

            </div>

            <h1 style={{ color: 'var(--peacock-blue)' }}>
              {debate.title}
            </h1>

            <div className="d-flex align-items-center mt-3">

              <div
                className="rounded-circle d-flex align-items-center justify-content-center me-3"
                style={{
                  width: 44,
                  height: 44,
                  background: 'var(--silk-cream)',
                  color: 'var(--peacock-blue)',
                  fontWeight: 'bold'
                }}
              >
                {(debate.author?.name || '?').charAt(0).toUpperCase()}
              </div>

              <div>
                <strong>
                  {debate.author?.name || 'Community member'}
                </strong>

                <div className="small text-muted">
                  Debate creator
                  {typeof debate.author?.reputation === 'number' &&
                    ` · Reputation: ${debate.author.reputation}`}
                </div>
              </div>

            </div>

            <div className="indian-border p-4 mt-4">
              <p className="mb-0">{debate.description}</p>
            </div>

          </div>

          {/* DEBATE STATISTICS */}

          <div className="row mb-5">

            <div className="col-md-4 mb-3">
              <div className="card text-center h-100">
                <div className="card-body">
                  <h5 style={{ color: 'var(--india-green)' }}>
                    Proponents
                  </h5>
                  <p className="display-6 mb-0">
                    {countByRole('PROPONENT')}
                  </p>
                </div>
              </div>
            </div>

            <div className="col-md-4 mb-3">
              <div className="card text-center h-100">
                <div className="card-body">
                  <h5 style={{ color: 'var(--clay-red)' }}>
                    Opponents
                  </h5>
                  <p className="display-6 mb-0">
                    {countByRole('OPPONENT')}
                  </p>
                </div>
              </div>
            </div>

            <div className="col-md-4 mb-3">
              <div className="card text-center h-100">
                <div className="card-body">
                  <h5 style={{ color: 'var(--chakra-blue)' }}>
                    Neutral
                  </h5>
                  <p className="display-6 mb-0">
                    {countByRole('NEUTRAL')}
                  </p>
                </div>
              </div>
            </div>

          </div>

          {/* ADD ARGUMENT */}

          <section className="mb-5">

            <h3 className="mb-4">
              Join the Discussion
            </h3>

            <form
              onSubmit={handleSubmit}
              className="indian-border p-4 mb-4"
            >

              {submitError && (
                <div className="alert alert-danger">
                  {submitError}
                </div>
              )}

              <div className="mb-3">

                <label className="form-label fw-semibold">
                  Choose your stance
                </label>

                <div className="d-flex flex-wrap gap-4">

                  <div className="form-check">

                    <input
                      className="form-check-input"
                      type="radio"
                      name="role"
                      id="proponent"
                      value="PROPONENT"
                      checked={role === 'PROPONENT'}
                      onChange={e => setRole(e.target.value)}
                    />

                    <label
                      className="form-check-label"
                      htmlFor="proponent"
                      style={{ color: 'var(--india-green)' }}
                    >
                      Proponent
                    </label>

                  </div>

                  <div className="form-check">

                    <input
                      className="form-check-input"
                      type="radio"
                      name="role"
                      id="opponent"
                      value="OPPONENT"
                      checked={role === 'OPPONENT'}
                      onChange={e => setRole(e.target.value)}
                    />

                    <label
                      className="form-check-label"
                      htmlFor="opponent"
                      style={{ color: 'var(--clay-red)' }}
                    >
                      Opponent
                    </label>

                  </div>

                  <div className="form-check">

                    <input
                      className="form-check-input"
                      type="radio"
                      name="role"
                      id="neutral"
                      value="NEUTRAL"
                      checked={role === 'NEUTRAL'}
                      onChange={e => setRole(e.target.value)}
                    />

                    <label
                      className="form-check-label"
                      htmlFor="neutral"
                      style={{ color: 'var(--chakra-blue)' }}
                    >
                      Neutral
                    </label>

                  </div>

                </div>

              </div>

              <div className="mb-3">

                <label className="form-label fw-semibold">
                  Your argument
                </label>

                <textarea
                  className="form-control"
                  rows="5"
                  value={content}
                  onChange={e => setContent(e.target.value)}
                  placeholder="Explain your perspective and support it with reasoning or evidence..."
                  required
                />

              </div>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting}
              >
                {submitting
                  ? 'Submitting...'
                  : 'Submit Argument'}
              </button>

            </form>

          </section>

          {/* REAL DATABASE REPLIES */}

          <section>

            <div className="d-flex justify-content-between align-items-center mb-4">

              <h3 className="mb-0">
                Community Arguments
              </h3>

              <span className="badge bg-secondary">
                {replies.length} responses
              </span>

            </div>

            {replies.length === 0 ? (

              <div className="indian-border p-4 text-center">

                <i className="bi bi-chat-square-text display-4 text-muted"></i>

                <h5 className="mt-3">
                  Be the first to share a perspective
                </h5>

                <p className="text-muted mb-0">
                  Thoughtful arguments make meaningful debates.
                </p>

              </div>

            ) : (

              replies.map(reply => {

                const normalizedRole = String(reply.role || 'NEUTRAL').toUpperCase();

                const roleName =
                  normalizedRole.charAt(0) +
                  normalizedRole.slice(1).toLowerCase();

                const roleColor =
                  normalizedRole === 'PROPONENT'
                    ? 'var(--india-green)'
                    : normalizedRole === 'OPPONENT'
                      ? 'var(--clay-red)'
                      : 'var(--chakra-blue)';

                return (

                  <div
                    key={reply.id}
                    className="indian-border p-4 mb-3"
                  >

                    <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">

                      <div className="d-flex align-items-center gap-2">

                        <strong>
                          {reply.author?.name || 'Community member'}
                        </strong>

                        <span
                          className="badge"
                          style={{ backgroundColor: roleColor }}
                        >
                          {roleName}
                        </span>

                      </div>

                      <small className="text-muted">
                        {formatDate(reply.createdAt)}
                      </small>

                    </div>

                    <p className="mb-0" style={{ whiteSpace: 'pre-wrap' }}>
                      {reply.content}
                    </p>

                  </div>

                );

              })

            )}

          </section>

        </div>

        {/* SIDEBAR */}

        <div className="col-lg-4">

          <div className="indian-border p-4 mb-4">

            <h4 className="lotus-header">
              Debate Guidelines
            </h4>

            <ul className="list-group list-group-flush">

              <li className="list-group-item">
                Focus on ideas, not individuals.
              </li>

              <li className="list-group-item">
                Provide evidence for your claims.
              </li>

              <li className="list-group-item">
                Respect different viewpoints.
              </li>

              <li className="list-group-item">
                Avoid logical fallacies.
              </li>

              <li className="list-group-item">
                Acknowledge valid arguments from others.
              </li>

            </ul>

          </div>

          <div className="indian-border p-4">

            <h4 className="lotus-header">
              Related Debates
            </h4>

            {relatedDebates.length === 0 ? (

              <p className="text-muted mb-0">
                No related debates available yet.
              </p>

            ) : (

              <div className="list-group list-group-flush">

                {relatedDebates.map(item => (

                  <Link
                    key={item.id}
                    to={`/debate/${item.id}`}
                    className="list-group-item list-group-item-action"
                  >

                    <div className="fw-bold">
                      {item.title}
                    </div>

                    <small className="text-muted">
                      {item._count?.replies ?? 0} responses
                    </small>

                  </Link>

                ))}

              </div>

            )}

          </div>

        </div>

      </div>

    </div>
  );
};

export default DebateDetail;
