const prisma = require('../utils/prisma');

// Get all posts 
exports.getAllPosts = async (req, res) => {
  try {
    const { page = 1, limit = 10, category, sortBy = 'createdAt', order = 'desc' } = req.query;
    const skip = (page - 1) * parseInt(limit);
    
    const where = category ? { category } : {};
    
    const posts = await prisma.post.findMany({
      where,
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
      },
      orderBy: {
        [sortBy]: order
      },
      skip,
      take: parseInt(limit)
    });
    
    const total = await prisma.post.count({ where });
    
    res.json({
      posts,
      totalPages: Math.ceil(total / parseInt(limit)),
      currentPage: parseInt(page)
    });
  } catch (error) {
    console.error('Get all posts error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};




exports.getPostById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    const post = await prisma.post.findUnique({
      where: { id },

      include: {
        author: {
          select: {
            id: true,
            name: true,
            profileImage: true,
            reputation: true
          }
        },

        ...(userId ? {
          votes: {
            where: { userId },
            select: { id: true }
          }
        } : {}),

        _count: {
          select: { comments: true }
        }
      }
    });

    if (!post) {
      return res.status(404).json({
        message: 'Post not found.'
      });
    }

    // Fetch all comments for this post in one query.
    const allComments = await prisma.comment.findMany({
      where: { postId: id },

      include: {
        author: {
          select: {
            id: true,
            name: true,
            profileImage: true
          }
        },

        ...(userId ? {
          votes: {
            where: { userId },
            select: { id: true }
          }
        } : {})
      },

      orderBy: {
        createdAt: 'asc'
      }
    });

    // Convert flat records into a nested comment tree.
    const commentMap = new Map();

    allComments.forEach(comment => {
      const {
        votes,
        ...commentData
      } = comment;

      commentMap.set(comment.id, {
        ...commentData,
        hasUpvoted: Boolean(votes?.length),
        replies: []
      });
    });

    const rootComments = [];

    commentMap.forEach(comment => {
      if (comment.parentId && commentMap.has(comment.parentId)) {
        commentMap
          .get(comment.parentId)
          .replies.push(comment);
      } else {
        rootComments.push(comment);
      }
    });

    const {
      votes: postVotes,
      ...postData
    } = post;

    res.json({
      ...postData,
      hasUpvoted: Boolean(postVotes?.length),
      comments: rootComments
    });

  } catch (error) {
    console.error('Get post by ID error:', error);

    res.status(500).json({
      message: 'Unable to load post.'
    });
  }
};



// Create a new post
exports.createPost = async (req, res) => {
  try {
    const { title, content, category, imageUrl } = req.body;
    const authorId = req.user.id;
    
    const post = await prisma.post.create({
      data: {
        title,
        content,
        category,
        imageUrl,
        author: {
          connect: { id: authorId }
        }
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            profileImage: true
          }
        }
      }
    });
    
    res.status(201).json(post);
  } catch (error) {
    console.error('Create post error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Update a post
exports.updatePost = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, content, category, imageUrl } = req.body;
    const userId = req.user.id;
   
    const existingPost = await prisma.post.findUnique({
      where: { id },
      select: { authorId: true }
    });
    
    if (!existingPost) {
      return res.status(404).json({ message: 'Post not found' });
    }
    
    if (existingPost.authorId !== userId) {
      return res.status(403).json({ message: 'Not authorized to update this post' });
    }
    
    const updatedPost = await prisma.post.update({
      where: { id },
      data: {
        title,
        content,
        category,
        imageUrl
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            profileImage: true
          }
        }
      }
    });
    
    res.json(updatedPost);
  } catch (error) {
    console.error('Update post error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Delete a post
exports.deletePost = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const existingPost = await prisma.post.findUnique({
      where: { id },
      select: { authorId: true }
    });
    
    if (!existingPost) {
      return res.status(404).json({ message: 'Post not found' });
    }
    
    if (existingPost.authorId !== userId) {
      return res.status(403).json({ message: 'Not authorized to delete this post' });
    }
    

    await prisma.comment.deleteMany({
      where: { postId: id }
    });
    

    await prisma.post.delete({
      where: { id }
    });
    
    res.json({ message: 'Post deleted successfully' });
  } catch (error) {
    console.error('Delete post error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Upvote a post
exports.upvotePost = async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  try {
    const result = await prisma.$transaction(async (tx) => {

      const post = await tx.post.findUnique({
        where: { id },
        select: {
          id: true,
          upvotes: true,
          authorId: true
        }
      });

      if (!post) {
        return null;
      }

      const existingVote = await tx.postVote.findUnique({
        where: {
          userId_postId: {
            userId,
            postId: id
          }
        }
      });

      let updatedPost;
      let hasUpvoted;

      if (existingVote) {

        await tx.postVote.delete({
          where: { id: existingVote.id }
        });

        updatedPost = await tx.post.update({
          where: { id },
          data: {
            upvotes: { decrement: 1 }
          }
        });

        if (post.authorId !== userId) {
          await tx.user.update({
            where: { id: post.authorId },
            data: {
              reputation: { decrement: 1 }
            }
          });
        }

        hasUpvoted = false;

      } else {

        await tx.postVote.create({
          data: {
            userId,
            postId: id
          }
        });

        updatedPost = await tx.post.update({
          where: { id },
          data: {
            upvotes: { increment: 1 }
          }
        });

        if (post.authorId !== userId) {
          await tx.user.update({
            where: { id: post.authorId },
            data: {
              reputation: { increment: 1 }
            }
          });
        }

        hasUpvoted = true;
      }

      return {
        upvotes: updatedPost.upvotes,
        hasUpvoted
      };
    });

    if (!result) {
      return res.status(404).json({
        message: 'Post not found'
      });
    }

    res.json(result);

  } catch (error) {
    console.error('Post vote error:', error);

    if (error.code === 'P2002') {
      return res.status(409).json({
        message: 'Vote changed concurrently. Please refresh and try again.'
      });
    }

    res.status(500).json({
      message: 'Unable to update post vote'
    });
  }
};
// Get posts upvoted by the logged-in user
exports.getLikedPosts = async (req, res) => {
  try {
    const votes = await prisma.postVote.findMany({
      where: {
        userId: req.user.id
      },
      orderBy: {
        createdAt: 'desc'
      },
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
              select: {
                comments: true
              }
            }
          }
        }
      }
    });

    const posts = votes
      .filter((vote) => vote.post)
      .map((vote) => ({
        ...vote.post,
        likedAt: vote.createdAt
      }));

    res.json({ posts });
  } catch (error) {
    console.error('Get liked posts error:', error);
    res.status(500).json({
      message: 'Unable to fetch liked posts.'
    });
  }
};