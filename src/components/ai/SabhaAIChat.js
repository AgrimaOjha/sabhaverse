
import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { aiService } from '../../services/api';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
const SUGGESTED_PROMPTS = [
  'What are Indian Knowledge Systems?',
  'Explain the Nyaya school of philosophy.',
  'How can I develop a stronger argument?',
];

const SabhaAIChat = ({ compact = false, onClose }) => {
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'end',
    });
  }, [messages, loading, error]);

  const sendMessage = async (rawMessage) => {
    const message = rawMessage.trim();

    if (!message || loading || message.length > 4000) {
      return;
    }

    const history = messages
      .slice(-10)
      .map(({ role, content }) => ({ role, content }));

    setMessages((current) => [
      ...current,
      { role: 'user', content: message },
    ]);

    setDraft('');
    setError('');
    setLoading(true);

    try {
      const response = await aiService.sendMessage(message, history);
      const reply = response.data?.reply;

      if (!reply || typeof reply !== 'string') {
        throw new Error('Sabha AI returned an empty response.');
      }

      setMessages((current) => [
        ...current,
        { role: 'assistant', content: reply },
      ]);
    } catch (err) {
      const status = err.response?.status;
      const messageText =
        err.response?.data?.message ||
        err.message ||
        'Something went wrong. Please try again.';

      setError(
        status === 401
          ? 'Your session may have expired. Please sign in again.'
          : messageText
      );
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    sendMessage(draft);
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSubmit(event);
    }
  };

  const handlePromptClick = (prompt) => {
    sendMessage(prompt);
  };

  return (
    <section
      className={`sv-ai-chat ${compact ? 'sv-ai-chat--compact' : ''}`}
      aria-label="Sabha AI conversation"
    >
      <header className="sv-ai-chat__header">
        <div className="sv-ai-chat__identity">
          <div className="sv-ai-chat__mark">
            <span>स</span>
          </div>

          <div>
            <span className="sv-ai-chat__eyebrow">
              SABHAVERSE INTELLIGENCE
            </span>
            <h2>Sabha AI</h2>
            <p>Your companion for thoughtful exploration</p>
          </div>
        </div>

        <div className="sv-ai-chat__header-actions">
          {compact && (
            <Link
              to="/ai"
              className="sv-ai-chat__expand"
              title="Open full assistant"
              aria-label="Open full assistant"
            >
              <i className="bi bi-arrows-fullscreen" />
            </Link>
          )}

          {onClose && (
            <button
              type="button"
              className="sv-ai-chat__close"
              onClick={onClose}
              aria-label="Close Sabha AI"
            >
              <i className="bi bi-x-lg" />
            </button>
          )}
        </div>
      </header>

      <div className="sv-ai-chat__messages" aria-live="polite">
        {messages.length === 0 && (
          <div className="sv-ai-chat__welcome">
            <div className="sv-ai-chat__welcome-symbol">
              <span>विद्या</span>
            </div>

            <span className="sv-ai-chat__eyebrow">
              A SPACE FOR CURIOSITY
            </span>

            <h3>What shall we explore today?</h3>

            <p>
              Ask about Indian Knowledge Systems, philosophy, history,
              science or ideas that inspire meaningful discussion.
            </p>

            <div className="sv-ai-chat__suggestions">
              <span>START A CONVERSATION</span>

              {SUGGESTED_PROMPTS.map((prompt) => (
                <button
                  type="button"
                  key={prompt}
                  onClick={() => handlePromptClick(prompt)}
                  disabled={loading}
                >
                  {prompt}
                  <i className="bi bi-arrow-up-right" />
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((message, index) => (
          <div
            className={`sv-ai-message sv-ai-message--${message.role}`}
            key={`${message.role}-${index}`}
          >
            <div className="sv-ai-message__avatar">
              {message.role === 'assistant' ? (
                <span>स</span>
              ) : (
                <i className="bi bi-person-fill" />
              )}
            </div>

            <div className="sv-ai-message__content">
              <span className="sv-ai-message__name">
                {message.role === 'assistant' ? 'Sabha AI' : 'You'}
              </span>

              <div className="sv-ai-message__bubble">
  {message.role === 'assistant' ? (
    <ReactMarkdown
  remarkPlugins={[remarkGfm]}
  skipHtml
  components={{
    table: ({ children, className }) => (
      <div className="sv-ai-markdown-table-wrap">
        <table className={className}>
          {children}
        </table>
      </div>
    ),
  }}
>
  {message.content}
</ReactMarkdown>
  ) : (
    message.content
  )}
</div>
            </div>
          </div>
        ))}

        {loading && (
          <div className="sv-ai-message sv-ai-message--assistant">
            <div className="sv-ai-message__avatar">
              <span>स</span>
            </div>

            <div className="sv-ai-message__content">
              <span className="sv-ai-message__name">Sabha AI</span>

              <div className="sv-ai-message__bubble sv-ai-thinking">
                <span />
                <span />
                <span />
                <small>Thinking through your question...</small>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="sv-ai-chat__error" role="alert">
            <i className="bi bi-exclamation-circle" />
            <span>{error}</span>
            {error.includes('sign in') && (
              <Link to="/login">Sign in</Link>
            )}
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      <form className="sv-ai-chat__composer" onSubmit={handleSubmit}>
        <textarea
          ref={inputRef}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask Sabha AI anything..."
          rows={2}
          maxLength={4000}
          disabled={loading}
          aria-label="Your message"
        />

        <div className="sv-ai-chat__composer-bottom">
          <span>
            AI responses can make mistakes. Verify important information.
          </span>

          <button
            type="submit"
            disabled={loading || !draft.trim()}
            aria-label="Send message"
          >
            <i className="bi bi-arrow-up" />
          </button>
        </div>
      </form>
    </section>
  );
};

export default SabhaAIChat;
