const express = require('express');
const router = express.Router();

const postController = require('../controllers/post.controller');
const authMiddleware = require('../middleware/auth.middleware');
const optionalAuth = require('../middleware/optionalAuth.middleware');

// Public routes
router.get('/', postController.getAllPosts);

// Authenticated likes route — must come before /:id
router.get('/liked', authMiddleware, postController.getLikedPosts);

router.get('/:id', optionalAuth, postController.getPostById);

// Protected post actions
router.post('/', authMiddleware, postController.createPost);
router.put('/:id', authMiddleware, postController.updatePost);
router.delete('/:id', authMiddleware, postController.deletePost);
router.post('/:id/upvote', authMiddleware, postController.upvotePost);

module.exports = router;