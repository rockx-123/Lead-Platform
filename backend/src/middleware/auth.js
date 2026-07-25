const { verifyAccessToken } = require('../utils/tokens');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');

/**
 * Verifies the access token from the Authorization header, loads the user,
 * and attaches it to req.user. This is the single source of truth for
 * "who is making this request" - the frontend never gets to assert its
 * own identity or role.
 */
async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;

    if (!token) {
      throw new ApiError(401, 'Authentication required');
    }

    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch (err) {
      throw new ApiError(401, 'Invalid or expired token');
    }

    const user = await User.findById(payload.sub);
    if (!user || !user.isActive) {
      throw new ApiError(401, 'Account not found or disabled');
    }

    // If refreshTokenVersion has been bumped (logout-all / password change),
    // any access token minted before that point is rejected.
    if (payload.tv !== user.refreshTokenVersion) {
      throw new ApiError(401, 'Session has been invalidated');
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Restricts a route to specific roles. Always used AFTER requireAuth.
 * This is the server-side enforcement that mirrors (and is authoritative
 * over) whatever the client UI hides or disables.
 */
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required'));
    }
    if (!roles.includes(req.user.role)) {
      return next(new ApiError(403, 'You do not have permission to perform this action'));
    }
    return next();
  };
}

module.exports = { requireAuth, requireRole };
