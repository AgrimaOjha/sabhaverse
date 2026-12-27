
const prisma = require('../utils/prisma');

// --------------------------------------------------
// CREATE COMMENT OR NESTED REPLY
// --------------------------------------------------

exports.createComment = async (req, res) => {
  try {
    const { postId, content, parentId = null } = req.body;
    const authorId = req.user.id;

    if (!postId || !content?.trim()) {
      return res.status(400).json({
        message: 'Post ID and comment content are required.'
      });
    }

    // Verify the target post exists.
    const post = await prisma.post.findUnique({
      where: { id: postId },
      select: { id: true }
    });

    if (!post) {
      return res.status(404).json({
        message: 'Post not found.'
      });
    }

    // If this is a reply, verify its parent.
    if (parentId) {
      const parent = await prisma.comment.findUnique({
        where: { id: parentId },
        select: {
          id: true,
          postId: true
        }
      });

      if (!parent) {
        return res.status(404).json({
          message: 'Parent comment not found.'
        });
      }

      if (parent.postId !== postId) {
        return res.status(400).json({
          message: 'You cannot reply to a comment from another post.'
        });
      }
    }

    const comment = await prisma.comment.create({
      data: {
        content: content.trim(),
        authorId,
        postId,
        parentId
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

    res.status(201).json({
      ...comment,
      replies: [],
      hasUpvoted: false
    });

  } catch (error) {
    console.error('Create comment error:', error);

    res.status(500).json({
      message: 'Unable to create comment.'
    });
  }
};

// --------------------------------------------------
// UPDATE COMMENT
// --------------------------------------------------

exports.updateComment = async (req, res) => {
  try {
    const { id } = req.params;
    const { content } = req.body;
    const userId = req.user.id;

    if (!content?.trim()) {
      return res.status(400).json({
        message: 'Comment content cannot be empty.'
      });
    }

    const existingComment = await prisma.comment.findUnique({
      where: { id },
      select: { authorId: true }
    });

    if (!existingComment) {
      return res.status(404).json({
        message: 'Comment not found.'
      });
    }

    if (existingComment.authorId !== userId) {
      return res.status(403).json({
        message: 'You are not authorized to edit this comment.'
      });
    }

    const updatedComment = await prisma.comment.update({
      where: { id },
      data: {
        content: content.trim()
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

    res.json(updatedComment);

  } catch (error) {
    console.error('Update comment error:', error);

    res.status(500).json({
      message: 'Unable to update comment.'
    });
  }
};

// --------------------------------------------------
// DELETE COMMENT
// --------------------------------------------------

exports.deleteComment = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const existingComment = await prisma.comment.findUnique({
      where: { id },
      select: { authorId: true }
    });

    if (!existingComment) {
      return res.status(404).json({
        message: 'Comment not found.'
      });
    }

    if (existingComment.authorId !== userId) {
      return res.status(403).json({
        message: 'You are not authorized to delete this comment.'
      });
    }

    // The self-referencing Cascade relation removes
    // descendant replies when their parent is deleted.
    await prisma.comment.delete({
      where: { id }
    });

    res.json({
      message: 'Comment and its replies deleted successfully.'
    });

  } catch (error) {
    console.error('Delete comment error:', error);

    res.status(500).json({
      message: 'Unable to delete comment.'
    });
  }
};

// --------------------------------------------------
// TOGGLE COMMENT UPVOTE
// --------------------------------------------------

exports.upvoteComment = async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  try {
    const result = await prisma.$transaction(async (tx) => {

      const comment = await tx.comment.findUnique({
        where: { id },
        select: {
          id: true,
          upvotes: true,
          authorId: true
        }
      });

      if (!comment) return null;

      const existingVote = await tx.commentVote.findUnique({
        where: {
          userId_commentId: {
            userId,
            commentId: id
          }
        }
      });

      let updatedComment;
      let hasUpvoted;

      if (existingVote) {

        await tx.commentVote.delete({
          where: { id: existingVote.id }
        });

        updatedComment = await tx.comment.update({
          where: { id },
          data: {
            upvotes: { decrement: 1 }
          }
        });

        hasUpvoted = false;

        if (comment.authorId !== userId) {
          await tx.user.update({
            where: { id: comment.authorId },
            data: {
              reputation: { decrement: 1 }
            }
          });
        }

      } else {

        await tx.commentVote.create({
          data: {
            userId,
            commentId: id
          }
        });

        updatedComment = await tx.comment.update({
          where: { id },
          data: {
            upvotes: { increment: 1 }
          }
        });

        hasUpvoted = true;

        if (comment.authorId !== userId) {
          await tx.user.update({
            where: { id: comment.authorId },
            data: {
              reputation: { increment: 1 }
            }
          });
        }
      }

      return {
        upvotes: updatedComment.upvotes,
        hasUpvoted
      };
    });

    if (!result) {
      return res.status(404).json({
        message: 'Comment not found.'
      });
    }

    res.json(result);

  } catch (error) {
    console.error('Comment voting error:', error);

    if (error.code === 'P2002') {
      return res.status(409).json({
        message: 'Vote changed concurrently. Please try again.'
      });
    }

    res.status(500).json({
      message: 'Unable to update comment vote.'
    });
  }
};
// Get comments upvoted by the logged-in user
exports.getLikedComments = async (req, res) => {
  try {
    const votes = await prisma.commentVote.findMany({
      where: {
        userId: req.user.id
      },
      orderBy: {
        createdAt: 'desc'
      },
      include: {
        comment: {
          include: {
            author: {
              select: {
                id: true,
                name: true,
                profileImage: true
              }
            },
            post: {
              select: {
                id: true,
                title: true
              }
            }
          }
        }
      }
    });

    const comments = votes
      .filter((vote) => vote.comment)
      .map((vote) => ({
        ...vote.comment,
        likedAt: vote.createdAt
      }));

    res.json({ comments });
  } catch (error) {
    console.error('Get liked comments error:', error);
    res.status(500).json({
      message: 'Unable to fetch liked comments.'
    });
  }
};