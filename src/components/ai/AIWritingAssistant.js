
import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { aiService } from '../../services/api';

const POST_ACTIONS = [
  {
    task: 'generate_title',
    label: 'Suggest a title',
    icon: 'bi-type',
    description: 'Create a compelling title from your draft.',
  },
  {
    task: 'improve_content',
    label: 'Improve my writing',
    icon: 'bi-pencil-square',
    description: 'Improve clarity, grammar and structure.',
  },
  {
    task: 'suggest_perspectives',
    label: 'Explore more perspectives',
    icon: 'bi-lightbulb',
    description: 'Discover additional angles worth considering.',
  },
];

const markdownToPlainText = (markdown) => {
  return String(markdown || '')
    .replace(/\r\n/g, '\n')

    // Remove fenced code block markers but preserve their contents.
    .replace(/```[^\n]*\n?/g, '')
    
    // Remove headings markers.
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')

    // Remove bold and italic formatting.
    .replace(/\*\*(.*?)\*\*/gs, '$1')
    .replace(/__(.*?)__/gs, '$1')
    .replace(/\*(.*?)\*/gs, '$1')
    .replace(/_(.*?)_/gs, '$1')

    // Remove strikethrough formatting.
    .replace(/~~(.*?)~~/gs, '$1')

    // Remove inline code markers.
    .replace(/`([^`]+)`/g, '$1')

    // Convert Markdown links into readable text.
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '$1 ($2)')

    // Remove blockquote markers.
    .replace(/^\s*>\s?/gm, '')

    // Preserve bullets as readable bullet characters.
    .replace(/^\s*[-*+]\s+/gm, '• ')

    // Remove horizontal rules.
    .replace(/^\s*([-*_]){3,}\s*$/gm, '')

    // Clean excessive blank lines.
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
};

const DEBATE_ACTIONS = [
  {
    task: 'generate_topic',
    label: 'Suggest a debate topic',
    icon: 'bi-chat-square-quote',
    description: 'Generate a focused proposition for your category.',
  },
  {
    task: 'improve_proposition',
    label: 'Improve my proposition',
    icon: 'bi-pencil-square',
    description: 'Make your debate question clearer and more balanced.',
  },
  {
    task: 'strengthen_description',
    label: 'Strengthen my description',
    icon: 'bi-journal-text',
    description: 'Improve the context and structure.',
  },
  {
    task: 'opposing_viewpoints',
    label: 'Explore opposing viewpoints',
    icon: 'bi-arrow-left-right',
    description: 'Discover possible counter-perspectives.',
  },
];

const AIWritingAssistant = ({
  mode,
  title,
  content,
  category,
  onApplyTitle,
  onApplyContent,
}) => {
  const [loadingTask, setLoadingTask] = useState('');
  const [suggestion, setSuggestion] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const actions = mode === 'debate' ? DEBATE_ACTIONS : POST_ACTIONS;

  const canRun = (task) => {
    if (loadingTask) return false;

    if (mode === 'post') {
      return Boolean(content?.trim() && content.trim().length >= 20);
    }

    if (task === 'generate_topic') {
      return true;
    }

    if (task === 'improve_proposition') {
      return Boolean(title?.trim() || content?.trim());
    }

    return Boolean(content?.trim() && content.trim().length >= 20);
  };

  const handleGenerate = async (task) => {
    if (loadingTask || !canRun(task)) return;

    setLoadingTask(task);
    setSuggestion(null);
    setError('');
    setNotice('');

    try {
      const response = await aiService.assistWriting({
        mode,
        task,
        title: title || '',
        content: content || '',
        category: category || '',
      });

      const data = response.data;

      if (!data?.suggestion || !data?.target) {
        throw new Error('Sabha AI returned an incomplete suggestion.');
      }

      setSuggestion({
        task,
        text: data.suggestion,
        target: data.target,
        applyMode: data.applyMode,
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          'Unable to generate a suggestion. Please try again.'
      );
    } finally {
      setLoadingTask('');
    }
  };

const handleApply = () => {
  if (!suggestion) return;

  const cleanSuggestion = markdownToPlainText(suggestion.text);

  if (!cleanSuggestion) return;

  if (suggestion.target === 'title') {
    if (typeof onApplyTitle !== 'function') return;

    onApplyTitle(cleanSuggestion);
    setNotice('The suggested title has been added to your draft.');

  } else if (suggestion.target === 'content') {
    if (typeof onApplyContent !== 'function') return;

    const nextContent =
      suggestion.applyMode === 'append' && content?.trim()
        ? `${content.trim()}\n\n${cleanSuggestion}`
        : cleanSuggestion;

    onApplyContent(nextContent);

    setNotice(
      suggestion.applyMode === 'append'
        ? 'The additional perspectives have been added to your draft.'
        : 'The improved draft has been applied.'
    );
  }

  setSuggestion(null);
};

  const applyLabel =
    suggestion?.target === 'title'
      ? 'Use this title'
      : suggestion?.applyMode === 'append'
        ? 'Add to my draft'
        : 'Apply to my draft';

  return (
    <section className="sv-ai-writing">
      <div className="sv-ai-writing__header">
        <div className="sv-ai-writing__icon">
          <i className="bi bi-stars" />
        </div>

        <div className="sv-ai-writing__heading">
          <span>POWERED BY SABHA AI</span>
          <h3>Writing Companion</h3>
          <p>
            {mode === 'debate'
              ? 'Develop a clearer proposition and explore different perspectives.'
              : 'Make your contribution clearer while keeping your own voice.'}
          </p>
        </div>
      </div>

      <div className="sv-ai-writing__actions">
        {actions.map((action) => (
          <button
            key={action.task}
            type="button"
            className="sv-ai-writing__action"
            onClick={() => handleGenerate(action.task)}
            disabled={!canRun(action.task)}
            title={action.description}
          >
            {loadingTask === action.task ? (
              <span className="spinner-border spinner-border-sm" />
            ) : (
              <i className={`bi ${action.icon}`} />
            )}

            <span>{action.label}</span>
            <i className="bi bi-arrow-right sv-ai-writing__arrow" />
          </button>
        ))}
      </div>

      {!content?.trim() && mode === 'post' && (
        <p className="sv-ai-writing__hint">
          Add your post draft first to unlock the writing tools.
        </p>
      )}

      {!content?.trim() && mode === 'debate' && (
        <p className="sv-ai-writing__hint">
          You can generate a topic now. Add a description to unlock the other tools.
        </p>
      )}

      {error && (
        <div className="sv-ai-writing__error" role="alert">
          <i className="bi bi-exclamation-circle" />
          {error}
        </div>
      )}

      {notice && (
        <div className="sv-ai-writing__success" role="status">
          <i className="bi bi-check-circle" />
          {notice}
        </div>
      )}

      {suggestion && (
        <div className="sv-ai-writing__result">
          <div className="sv-ai-writing__result-heading">
            <span>
              <i className="bi bi-stars" />
              SABHA AI SUGGESTION
            </span>

            <button
              type="button"
              onClick={() => setSuggestion(null)}
              aria-label="Dismiss suggestion"
            >
              <i className="bi bi-x-lg" />
            </button>
          </div>

          <div className="sv-ai-writing__result-content">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              skipHtml
            >
              {suggestion.text}
            </ReactMarkdown>
          </div>

          <div className="sv-ai-writing__result-footer">
            <span>
              Review the suggestion before adding it to your draft.
            </span>

            <button
              type="button"
              onClick={handleApply}
            >
              <i className="bi bi-check2" />
              {applyLabel}
            </button>
          </div>
        </div>
      )}

      <p className="sv-ai-writing__disclaimer">
        AI suggestions may contain errors. You remain the author
        and decide what belongs in your contribution.
      </p>
    </section>
  );
};

export default AIWritingAssistant;
