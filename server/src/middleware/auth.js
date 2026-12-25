const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { User, SellerProfile, SellerApplication } = require('../models');
const { formatUser } = require('../utils/serialize');

function setAuthCookie(res, token) {
  res.cookie(env.COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

function clearAuthCookie(res) {
  res.clearCookie(env.COOKIE_NAME, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: 'lax',
    path: '/',
  });
}

function signToken(payload) {
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN });
}

function extractToken(req) {
  if (req.cookies && req.cookies[env.COOKIE_NAME]) {
    return req.cookies[env.COOKIE_NAME];
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7);
  }
  return null;
}

async function loadFullUser(userId) {
  const user = await User.findById(userId);
  if (!user) return null;
  let sellerProfile = null;
  let application = null;
  if (user.role === 'SELLER') {
    sellerProfile = await SellerProfile.findOne({ userId: user._id });
    if (sellerProfile) {
      application = await SellerApplication.findOne({ sellerProfileId: sellerProfile._id });
    }
  }
  return formatUser(user, sellerProfile, application);
}

async function optionalAuth(req, _res, next) {
  try {
    const token = extractToken(req);
    if (!token) return next();
    const decoded = jwt.verify(token, env.JWT_SECRET);
    const fullUser = await loadFullUser(decoded.sub);
    if (fullUser && fullUser.isActive) {
      req.user = fullUser;
    }
  } catch {
    // Ignore invalid optional token
  }
  next();
}

async function requireAuth(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      return res.status(401).json({ error: 'Authentication required. Please sign in.' });
    }
    const decoded = jwt.verify(token, env.JWT_SECRET);
    const fullUser = await loadFullUser(decoded.sub);
    if (!fullUser) {
      clearAuthCookie(res);
      return res.status(401).json({ error: 'Session is no longer valid. Please sign in again.' });
    }
    if (!fullUser.isActive) {
      clearAuthCookie(res);
      return res.status(403).json({ error: 'Your account has been deactivated. Contact support.' });
    }
    req.user = fullUser;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError' || err.name === 'JsonWebTokenError') {
      clearAuthCookie(res);
      return res.status(401).json({ error: 'Session expired. Please sign in again.' });
    }
    next(err);
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'You do not have permission to access this resource.' });
    }
    next();
  };
}

function requireApprovedSeller(req, res, next) {
  if (!req.user || req.user.role !== 'SELLER' || !req.user.sellerProfile) {
    return res.status(403).json({ error: 'Seller account required.' });
  }
  if (req.user.sellerProfile.approvalStatus !== 'APPROVED') {
    return res.status(403).json({
      error:
        req.user.sellerProfile.approvalStatus === 'REJECTED'
          ? 'Your seller application was rejected. Review feedback in your status panel.'
          : 'Your seller application is still pending admin approval.',
      approvalStatus: req.user.sellerProfile.approvalStatus,
    });
  }
  next();
}

module.exports = {
  setAuthCookie,
  clearAuthCookie,
  signToken,
  loadFullUser,
  optionalAuth,
  requireAuth,
  requireRole,
  requireApprovedSeller,
};
