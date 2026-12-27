const express = require('express');
const router = express.Router();

const savedPostController = require('../controllers/savedPost.controller');
const authMiddleware = require('../middleware/auth.middleware');

router.use(authMiddleware);

router.get('/', savedPostController.getSavedPosts);
router.post('/:postId', savedPostController.savePost);
router.delete('/:postId', savedPostController.removeSavedPost);

module.exports = router;
