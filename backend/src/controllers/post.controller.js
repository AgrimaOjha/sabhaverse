
const prisma = require('../utils/prisma');

// ==================================================
// GET ALL POSTS — SEARCH, FILTER, SORT & PAGINATION
// ==================================================

exports.getAllPosts = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      category,
      sortBy = 'createdAt',
      order = 'desc',
      search = ''
    } = req.query;

    // Validate pagination
    const currentPage = Math.max(1, parseInt(page, 10) || 1);
    const pageSize = Math.min(
      50,
      Math.max(1, parseInt(limit, 10) || 10)
    );

    // Allow only supported sorting fields
    const allowedSortFields = [
      'createdAt',
      'upvotes',
      'title'
    ];

    const safeSortBy = allowedSortFields.includes(sortBy)
      ? sortBy
      : 'createdAt';

    const safeOrder = order === 'asc' ? 'asc' : 'desc';

    // Prepare search term
    const searchTerm =
      typeof search === 'string' ? search.trim() : '';

    // Build database filters
    const where = {
      ...(category ? { category } : {}),

      ...(searchTerm
        ? {
            OR: [
              {
                title: {
                  contains: searchTerm
                }
              },
              {
                content: {
                  contains: searchTerm
                }
              }
            ]
          }
        : {})
    };

    // Fetch posts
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
          select: {
            comments: true
          }
        }
      },

      orderBy: {
        [safeSortBy]: safeOrder
      },

      skip: (currentPage - 1) * pageSize,
      take: pageSize
    });

    const total = await prisma.post.count({ where });

    res.json({
      posts,
      total,
      totalPages: Math.ceil(total / pageSize),
      currentPage
    });

  } catch (error) {
    console.error('Get all posts error:', error);

    res.status(500).json({
      message: 'Unable to fetch posts.'
    });
  }
};


// ==================================================
// GET SINGLE POST WITH NESTED COMMENTS AND VOTES
// ==================================================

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
          select: {
            comments: true
          }
        }
      }
    });

    if (!post) {
      return res.status(404).json({
        message: 'Post not found.'
      });
    }

    // Fetch all comments for this post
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

    // Reconstruct nested comment tree
    const commentMap = new Map();

    allComments.forEach((comment) => {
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

    commentMap.forEach((comment) => {
      if (
        comment.parentId &&
        commentMap.has(comment.parentId)
      ) {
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


// ==================================================
// CREATE NEW POST
// ==================================================

exports.createPost = async (req, res) => {
  try {
    const {
      title,
      content,
      category,
      imageUrl
    } = req.body;

    const authorId = req.user.id;

    if (
      !title?.trim() ||
      !content?.trim() ||
      !category
    ) {
      return res.status(400).json({
        message: 'Title, content and category are required.'
      });
    }

    const post = await prisma.post.create({
      data: {
        title: title.trim(),
        content: content.trim(),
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

    res.status(500).json({
      message: 'Unable to create post.'
    });
  }
};


// ==================================================
// UPDATE POST
// ==================================================

exports.updatePost = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      title,
      content,
      category,
      imageUrl
    } = req.body;

    const userId = req.user.id;

    const existingPost = await prisma.post.findUnique({
      where: { id },
      select: {
        authorId: true
      }
    });

    if (!existingPost) {
      return res.status(404).json({
        message: 'Post not found.'
      });
    }

    if (existingPost.authorId !== userId) {
      return res.status(403).json({
        message: 'Not authorized to update this post.'
      });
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

    res.status(500).json({
      message: 'Unable to update post.'
    });
  }
};


// ==================================================
// DELETE POST
// ==================================================


exports.deletePost = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const result = await prisma.$transaction(async (tx) => {
      const existingPost = await tx.post.findUnique({
        where: { id },
        select: { authorId: true },
      });

      if (!existingPost) {
        return 'not_found';
      }

      if (existingPost.authorId !== userId) {
        return 'forbidden';
      }

      // Find all comments belonging to this post.
      const comments = await tx.comment.findMany({
        where: { postId: id },
        select: { id: true },
      });

      const commentIds = comments.map((comment) => comment.id);

      // Remove comment votes before deleting comments.
      if (commentIds.length > 0) {
        await tx.commentVote.deleteMany({
          where: {
            commentId: { in: commentIds },
          },
        });
      }

      // Remove comments and nested replies.
      await tx.comment.deleteMany({
        where: { postId: id },
      });

      // Remove post votes.
      await tx.postVote.deleteMany({
        where: { postId: id },
      });

      // Remove saved-post records.
      await tx.savedPost.deleteMany({
        where: { postId: id },
      });

      // Finally remove the post.
      await tx.post.delete({
        where: { id },
      });

      return 'deleted';
    });

    if (result === 'not_found') {
      return res.status(404).json({
        message: 'Post not found.',
      });
    }

    if (result === 'forbidden') {
      return res.status(403).json({
        message: 'Not authorized to delete this post.',
      });
    }

    return res.status(200).json({
      message: 'Post and associated content deleted successfully.',
    });
  } catch (error) {
    console.error('Delete post error:', error);

    return res.status(500).json({
      message: 'Unable to delete post.',
    });
  }
};



// ==================================================
// TOGGLE POST UPVOTE
// ==================================================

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

        // Remove existing vote
        await tx.postVote.delete({
          where: {
            id: existingVote.id
          }
        });

        updatedPost = await tx.post.update({
          where: { id },

          data: {
            upvotes: {
              decrement: 1
            }
          }
        });

        // Update author reputation
        if (post.authorId !== userId) {
          await tx.user.update({
            where: {
              id: post.authorId
            },

            data: {
              reputation: {
                decrement: 1
              }
            }
          });
        }

        hasUpvoted = false;

      } else {

        // Create new vote
        await tx.postVote.create({
          data: {
            userId,
            postId: id
          }
        });

        updatedPost = await tx.post.update({
          where: { id },

          data: {
            upvotes: {
              increment: 1
            }
          }
        });

        // Update author reputation
        if (post.authorId !== userId) {
          await tx.user.update({
            where: {
              id: post.authorId
            },

            data: {
              reputation: {
                increment: 1
              }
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
        message: 'Post not found.'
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
      message: 'Unable to update post vote.'
    });
  }
};


// ==================================================
// GET POSTS LIKED BY LOGGED-IN USER
// ==================================================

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