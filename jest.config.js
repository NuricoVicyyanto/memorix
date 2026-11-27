/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  roots: ['<rootDir>/tests'],
  testTimeout: 60000,
  testMatch: ['**/*.test.ts', '**/*.test.tsx'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  setupFiles: ['<rootDir>/tests/setup.ts'],
  collectCoverageFrom: ['src/algorithms/**/*.ts', 'src/utils/**/*.ts', 'src/services/**/*.ts', 'src/database/**/*.ts'],
  clearMocks: true,
};
