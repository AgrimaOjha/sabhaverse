
import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { aiService } from '../../services/api';

const DiscussionIntelligence = ({ type, discussionId }) => {
  const [analysis, setAnalysis] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState(false);

  const isPost = type === 'post';

  const handleAnalyze = async () => {
    if (!discussionId || loading) return;

    setLoading(true);
    setError('');
    setAnalysis('');
    setExpanded(true);

    try {
      const response = isPost
        ? await aiService.analyzePost(discussionId)
        : await aiService.analyzeDebate(discussionId);

      const result = response.data?.analysis;

      if (!result) {
        throw new Error('No analysis was returned.');
      }

      setAnalysis(result);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to analyse this discussion right now.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="sv-discussion-ai">
      <div className="sv-discussion-ai__intro">
        <div className="sv-discussion-ai__icon">
          <i className="bi bi-stars" />
        </div>

        <div>
          <span>POWERED BY SABHA AI</span>
          <h3>Discussion Intelligence</h3>
          <p>
            Explore the ideas, reasoning and perspectives
            within this {isPost ? 'discussion' : 'debate'}.
          </p>
        </div>
      </div>

      <button
        type="button"
        className="sv-discussion-ai__button"
        onClick={handleAnalyze}
        disabled={loading || !discussionId}
      >
        {loading ? (
          <>
            <span className="spinner-border spinner-border-sm" />
            Analysing discussion...
          </>
        ) : (
          <>
            <i className="bi bi-stars" />
            {analysis ? 'Regenerate analysis' : 'Analyse with Sabha AI'}
          </>
        )}
      </button>

      {error && (
        <div className="sv-discussion-ai__error" role="alert">
          <i className="bi bi-exclamation-circle" />
          {error}
        </div>
      )}

      {expanded && analysis && (
        <div className="sv-discussion-ai__result">
          <div className="sv-discussion-ai__result-header">
            <span>
              <i className="bi bi-lightbulb" />
              AI-GENERATED ANALYSIS
            </span>

            <button
              type="button"
              onClick={() => setExpanded(false)}
              aria-label="Collapse analysis"
            >
              <i className="bi bi-chevron-up" />
            </button>
          </div>

          <div className="sv-discussion-ai__markdown">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              skipHtml
            >
              {analysis}
            </ReactMarkdown>
          </div>

          <p className="sv-discussion-ai__disclaimer">
            AI-generated interpretation of the supplied discussion.
            Verify important claims and consider the original content.
          </p>
        </div>
      )}

      {expanded && !analysis && !loading && !error && (
        <p className="sv-discussion-ai__empty">
          No analysis is available yet.
        </p>
      )}
    </section>
  );
};

export default DiscussionIntelligence;
