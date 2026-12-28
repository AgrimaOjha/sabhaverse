const prisma = require('../utils/prisma');

// Get all debates
exports.getAllDebates = async (req, res) => {
  try {
    const { page = 1, limit = 10, category, sortBy = 'createdAt', order = 'desc' } = req.query;
    const skip = (page - 1) * parseInt(limit);

    const where = category ? { category } : {};

    const debates = await prisma.debate.findMany({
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
          select: { replies: true }
        }
      },
      orderBy: {
        [sortBy]: order
      },
      skip,
      take: parseInt(limit)
    });

    const total = await prisma.debate.count({ where });

    res.json({
      debates,
      totalPages: Math.ceil(total / parseInt(limit)),
      currentPage: parseInt(page)
    });
  } catch (error) {
    console.error('Get all debates error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get debate by ID
exports.getDebateById = async (req, res) => {
  try {
    const { id } = req.params;

    const debate = await prisma.debate.findUnique({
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
        replies: {
          include: {
            author: {
              select: {
                id: true,
                name: true,
                profileImage: true
              }
            }
          },
          orderBy: {
            createdAt: 'asc'
          }
        }
      }
    });

    if (!debate) {
      return res.status(404).json({ message: 'Debate not found' });
    }

    res.json(debate);
  } catch (error) {
    console.error('Get debate by ID error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Create a new debate
exports.createDebate = async (req, res) => {
  try {
    const { title, description, category, imageUrl } = req.body;
    const authorId = req.user.id;

    const debate = await prisma.debate.create({
      data: {
        title,
        description,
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

    res.status(201).json(debate);
  } catch (error) {
    console.error('Create debate error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Update a debate
exports.updateDebate = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, category, imageUrl } = req.body;
    const userId = req.user.id;

    const existingDebate = await prisma.debate.findUnique({
      where: { id },
      select: { authorId: true }
    });

    if (!existingDebate) {
      return res.status(404).json({ message: 'Debate not found' });
    }

    if (existingDebate.authorId !== userId) {
      return res.status(403).json({ message: 'Not authorized to update this debate' });
    }

    const updatedDebate = await prisma.debate.update({
      where: { id },
      data: {
        title,
        description,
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

    res.json(updatedDebate);
  } catch (error) {
    console.error('Update debate error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Delete a debate and its replies in one transaction.
exports.deleteDebate = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const result = await prisma.$transaction(async (tx) => {
      const existingDebate = await tx.debate.findUnique({
        where: { id },
        select: { authorId: true }
      });

      if (!existingDebate) {
        return 'not_found';
      }

      if (existingDebate.authorId !== userId) {
        return 'forbidden';
      }

      await tx.debateReply.deleteMany({
        where: { debateId: id }
      });

      await tx.debate.delete({
        where: { id }
      });

      return 'deleted';
    });

    if (result === 'not_found') {
      return res.status(404).json({
        message: 'Debate not found.'
      });
    }

    if (result === 'forbidden') {
      return res.status(403).json({
        message: 'Not authorized to delete this debate.'
      });
    }

    return res.status(200).json({
      message: 'Debate and its replies deleted successfully.'
    });
  } catch (error) {
    console.error('Delete debate error:', error);
    return res.status(500).json({
      message: 'Unable to delete debate.'
    });
  }
};

exports.addReply = async (req, res) => {
  try {
    const { debateId } = req.params;
    const { content, role } = req.body;
    const authorId = req.user.id;

    const debate = await prisma.debate.findUnique({
      where: { id: debateId }
    });

    if (!debate) {
      return res.status(404).json({ message: 'Debate not found' });
    }

    const reply = await prisma.debateReply.create({
      data: {
        content,
        role,
        author: {
          connect: { id: authorId }
        },
        debate: {
          connect: { id: debateId }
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

    res.status(201).json(reply);
  } catch (error) {
    console.error('Add reply error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Upvote a debate
exports.upvoteDebate = async (req, res) => {
  try {
    const { id } = req.params;

    const debate = await prisma.debate.findUnique({
      where: { id },
      select: { upvotes: true, authorId: true }
    });

    if (!debate) {
      return res.status(404).json({ message: 'Debate not found' });
    }

    const updatedDebate = await prisma.debate.update({
      where: { id },
      data: {
        upvotes: debate.upvotes + 1
      }
    });

    await prisma.user.update({
      where: { id: debate.authorId },
      data: {
        reputation: {
          increment: 2
        }
      }
    });

    res.json(updatedDebate);
  } catch (error) {
    console.error('Upvote debate error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};