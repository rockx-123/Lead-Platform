module.exports = {
  testEnvironment: 'node',
  setupFilesAfterEnv: ['./src/tests/setup.js'],
  testMatch: ['**/src/tests/**/*.test.js'],
  testTimeout: 30000,
  forceExit: true,
};
