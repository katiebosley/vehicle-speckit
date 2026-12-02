/** @type {import('jest').Config} */
export default {
  testEnvironment: "node",
  transform: {},
  testMatch: ["**/tests/**/*.test.js"],
  setupFiles: ["./tests/setup.js"],
  modulePathIgnorePatterns: ["<rootDir>/deploy/"],
  maxWorkers: 1,
  forceExit: true,
  verbose: true,
  // Full-schema force sync against MySQL regularly exceeds Jest's 5s default.
  testTimeout: 30000,
};
