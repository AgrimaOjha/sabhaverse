const express = require('express');
const cors = require('cors');

require('dotenv').config();

const authRoutes = require('./routes/auth.routes');
const postRoutes = require('./routes/post.routes');
const commentRoutes = require('./routes/comment.routes');
const debateRoutes = require('./routes/debate.routes');
const savedPostRoutes = require('./routes/savedPost.routes');
const aiRoutes = require('./routes/ai.routes');

const app = express();

// Render provides PORT at runtime. Keep 3000 as the local-development fallback.
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

app.use(cors({
  origin: [
    'http://localhost:3001',
    'https://sabhaverse.vercel.app',
  ],
  methods: 'GET,POST,PUT,DELETE',
  allowedHeaders: 'Content-Type, Authorization',
}));

app.use(express.json({ limit: '64kb' }));

app.use('/api/saved-posts', savedPostRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/debates', debateRoutes);
app.use('/api/ai', aiRoutes);

// Simple health endpoint for deployment checks and diagnostics.
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to SabhaVerse API',
  });
});

const server = app.listen(PORT, HOST, () => {
  console.log(`🚀 SabhaVerse API is listening on http://${HOST}:${PORT}`);
});

server.on('error', (error) => {
  console.error('SabhaVerse API server failed to start:', error);
  process.exit(1);
});
