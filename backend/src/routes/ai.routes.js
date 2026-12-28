
const express = require('express');
const { rateLimit } = require('express-rate-limit');

const authMiddleware = require('../middleware/auth.middleware');
const aiController = require('../controllers/ai.controller');
const discussionAIController = require('../controllers/discussionAI.controller');

const router = express.Router();

const aiRateLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'You have reached the Sabha AI message limit. Please try again later.',
  },
});

// General assistant
router.post(
  '/chat',
  authMiddleware,
  aiRateLimiter,
  aiController.chat
);

// AI Writing Companion
router.post(
  '/writing',
  authMiddleware,
  aiRateLimiter,
  aiController.assistWriting
);

// Discussion Intelligence — posts
router.post(
  '/analyze/post/:id',
  authMiddleware,
  aiRateLimiter,
  discussionAIController.analyzePost
);

// Discussion Intelligence — debates
router.post(
  '/analyze/debate/:id',
  authMiddleware,
  aiRateLimiter,
  discussionAIController.analyzeDebate
);

module.exports = router;
