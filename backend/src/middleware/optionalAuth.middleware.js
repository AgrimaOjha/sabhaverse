const jwt = require('jsonwebtoken');
const prisma = require('../utils/prisma');

const optionalAuth = async (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');

  if (!token) {
    req.user = null;
    return next();
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true }
    });

    req.user = user ? { id: user.id } : null;
  } catch (error) {
    req.user = null;
  }

  next();
};

module.exports = optionalAuth;
