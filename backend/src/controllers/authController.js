const { validationResult } = require('express-validator');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} = require('../utils/tokens');

const REFRESH_COOKIE_NAME = 'refreshToken';

function refreshCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    path: '/api/auth',
  };
}

function assertValid(req) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ApiError(400, 'Validation failed', errors.array().map((e) => e.msg));
  }
}

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  assertValid(req);
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !user.isActive) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const match = await user.comparePassword(password);
  if (!match) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, refreshCookieOptions());
  res.status(200).json({
    success: true,
    data: { user: user.toSafeJSON(), accessToken },
  });
});

// POST /api/auth/refresh - reads refresh token from httpOnly cookie
const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE_NAME];
  if (!token) {
    throw new ApiError(401, 'No refresh token provided');
  }

  let payload;
  try {
    payload = verifyRefreshToken(token);
  } catch (err) {
    throw new ApiError(401, 'Invalid or expired refresh token');
  }

  const user = await User.findById(payload.sub);
  if (!user || !user.isActive || payload.tv !== user.refreshTokenVersion) {
    throw new ApiError(401, 'Session no longer valid');
  }

  const accessToken = signAccessToken(user);
  res.status(200).json({ success: true, data: { accessToken } });
});

// POST /api/auth/logout
const logout = asyncHandler(async (req, res) => {
  res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/auth' });
  res.status(200).json({ success: true, data: { message: 'Logged out' } });
});

// GET /api/auth/me
const me = asyncHandler(async (req, res) => {
  res.status(200).json({ success: true, data: { user: req.user.toSafeJSON() } });
});

// POST /api/auth/users - admin-only creation of new team accounts
// (There is deliberately no public self-registration into the internal
// app; only the public lead-capture form is open to anonymous traffic.)
const createUser = asyncHandler(async (req, res) => {
  assertValid(req);
  const { name, email, password, role } = req.body;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new ApiError(409, 'A user with this email already exists');
  }

  const user = await User.create({ name, email, password, role });
  res.status(201).json({ success: true, data: { user: user.toSafeJSON() } });
});

// GET /api/auth/users - admin-only list (used to populate assignment dropdown)
const listUsers = asyncHandler(async (req, res) => {
  const users = await User.find({ isActive: true }).sort({ name: 1 });
  res.status(200).json({ success: true, data: { users: users.map((u) => u.toSafeJSON()) } });
});

module.exports = { login, refresh, logout, me, createUser, listUsers };
