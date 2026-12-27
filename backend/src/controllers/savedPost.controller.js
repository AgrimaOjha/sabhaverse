const prisma = require('../utils/prisma');

exports.getSavedPosts = async (req, res) => {
  try {
    const records = await prisma.savedPost.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      include: {
        post: {
          include: {
            author: {
              select: {
                id: true,
                name: true,
                profileImage: true
              }
            },
            _count: {
              select: { comments: true }
            }
          }
        }
      }
    });

    const savedPosts = records.map(record => ({
      ...record.post,
      bookmarkId: record.id,
      savedAt: record.createdAt
    }));

    res.json({
      savedPosts,
      total: savedPosts.length
    });

  } catch (error) {
    console.error('Get saved posts error:', error);
    res.status(500).json({
      message: 'Unable to retrieve saved posts.'
    });
  }
};

exports.savePost = async (req, res) => {
  try {
    const { postId } = req.params;
    const userId = req.user.id;

    const post = await prisma.post.findUnique({
      where: { id: postId },
      select: { id: true }
    });

    if (!post) {
      return res.status(404).json({ message: 'Post not found.' });
    }

    const savedPost = await prisma.savedPost.upsert({
      where: {
        userId_postId: { userId, postId }
      },
      update: {},
      create: { userId, postId }
    });

    res.json({
      message: 'Post saved successfully.',
      saved: true,
      postId: savedPost.postId
    });

  } catch (error) {
    console.error('Save post error:', error);
    res.status(500).json({
      message: 'Unable to save post.'
    });
  }
};

exports.removeSavedPost = async (req, res) => {
  try {
    const { postId } = req.params;

    const result = await prisma.savedPost.deleteMany({
      where: {
        userId: req.user.id,
        postId
      }
    });

    res.json({
      message: 'Bookmark removed successfully.',
      saved: false,
      removed: result.count > 0
    });

  } catch (error) {
    console.error('Remove saved post error:', error);
    res.status(500).json({
      message: 'Unable to remove bookmark.'
    });
  }
};
