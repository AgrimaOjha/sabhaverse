
import React from 'react';
import { Link } from 'react-router-dom';
import SabhaAIChat from '../components/ai/SabhaAIChat';
import '../components/ai/sabha-ai.css';

const SabhaAIPage = ({ user }) => {
  return (
    <main className="sv-ai-page">
      <div className="sv-ai-page__shell">
        <Link to="/" className="sv-ai-page__back">
          <i className="bi bi-arrow-left" />
          Back to SabhaVerse
        </Link>

        <header className="sv-ai-page__intro">
          <span className="sv-ai-page__eyebrow">
            <span />
            THE SABHAVERSE KNOWLEDGE COMPANION
          </span>

          <h1>
            Curiosity begins
            <em> with a question.</em>
          </h1>

          <p>
            Explore ideas, understand traditions and discover new
            perspectives through thoughtful conversation.
          </p>
        </header>

        {user ? (
          <SabhaAIChat />
        ) : (
          <section className="sv-ai-page__sign-in">
            <div className="sv-ai-page__sign-in-icon">
              <i className="bi bi-lock" />
            </div>

            <h2>Sign in to meet Sabha AI.</h2>

            <p>
              Sabha AI is available to registered SabhaVerse members.
              Sign in to start a conversation.
            </p>

            <Link to="/login" className="sv-ai-page__sign-in-button">
              Sign in
              <i className="bi bi-arrow-right" />
            </Link>
          </section>
        )}
      </div>
    </main>
  );
};

export default SabhaAIPage;
