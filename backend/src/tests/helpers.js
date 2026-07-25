const createApp = require('../app');
const User = require('../models/User');
const { signAccessToken } = require('../utils/tokens');

const app = createApp();

async function createUserWithToken({ name, email, password = 'Password@123', role = 'member' }) {
  const user = await User.create({ name, email, password, role });
  const token = signAccessToken(user);
  return { user, token };
}

module.exports = { app, createUserWithToken };
