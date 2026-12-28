
const GroqPackage = require('groq-sdk');

const Groq =
  GroqPackage.default ||
  GroqPackage.Groq ||
  GroqPackage;

let groqClient = null;

const getGroqClient = () => {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey || !apiKey.trim()) {
    const error = new Error('Groq API key is not configured.');
    error.code = 'AI_NOT_CONFIGURED';
    throw error;
  }

  if (!groqClient) {
    groqClient = new Groq({
      apiKey,
      timeout: 30000,
      maxRetries: 1,
    });
  }

  return groqClient;
};

const getModel = () =>
  process.env.GROQ_MODEL || 'openai/gpt-oss-120b';

const generateChatReply = async (messages, options = {}) => {
  const client = getGroqClient();
  const model = getModel();

  const completion = await client.chat.completions.create({
    model,
    messages,
    temperature: options.temperature ?? 0.6,
    max_completion_tokens: options.max_completion_tokens ?? 800,
  });

  const reply = completion.choices?.[0]?.message?.content;

  if (typeof reply !== 'string' || !reply.trim()) {
    throw new Error('The AI provider returned an empty response.');
  }

  return {
    reply: reply.trim(),
    model,
  };
};

module.exports = {
  generateChatReply,
  getModel,
};
