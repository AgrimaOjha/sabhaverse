
import React, { useState } from 'react';
import SabhaAIChat from './SabhaAIChat';

const SabhaAIWidget = ({ user }) => {
  const [isOpen, setIsOpen] = useState(false);

  // The chat endpoint requires an authenticated member.
  if (!user) return null;

  return (
    <div className="sv-ai-widget">
      {isOpen && (
        <div className="sv-ai-widget__panel">
          <SabhaAIChat
            compact
            onClose={() => setIsOpen(false)}
          />
        </div>
      )}

      <button
        type="button"
        className={`sv-ai-widget__launcher ${
          isOpen ? 'sv-ai-widget__launcher--open' : ''
        }`}
        onClick={() => setIsOpen((current) => !current)}
        aria-label={isOpen ? 'Close Sabha AI' : 'Open Sabha AI'}
        aria-expanded={isOpen}
        title="Talk to Sabha AI"
      >
        <i className={`bi ${isOpen ? 'bi-x-lg' : 'bi-stars'}`} />
        {!isOpen && <span>Ask Sabha AI</span>}
      </button>
    </div>
  );
};

export default SabhaAIWidget;
