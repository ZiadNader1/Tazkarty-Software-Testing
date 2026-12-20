/**
 * Jest configuration for the CSC411 test suite.
 *
 * The SUT backend is an ES-module Node application, so Jest runs in ESM mode
 * (NODE_OPTIONS=--experimental-vm-modules). Each project maps to one test level
 * required by the brief: component, integration, system, acceptance and BDD.
 */
export default {
  testEnvironment: 'node',
  transform: {},
  verbose: true,
  testTimeout: 60000,
  collectCoverageFrom: [
    '../backend/src/**/*.js',
    '!../backend/src/routes/**',
    '!../backend/node_modules/**',
  ],
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'text-summary', 'html', 'json-summary', 'lcov'],
  projects: [
    {
      displayName: 'component',
      testEnvironment: 'node',
      transform: {},
      testMatch: ['<rootDir>/component/**/*.test.mjs'],
      collectCoverageFrom: ['../backend/src/**/*.js', '!../backend/src/routes/**'],
      coverageDirectory: 'coverage',
      coverageReporters: ['text', 'text-summary', 'html', 'json-summary', 'lcov'],

    },
    {
      displayName: 'integration',
      testEnvironment: 'node',
      transform: {},
      testMatch: ['<rootDir>/integration/**/*.test.mjs'],
      collectCoverageFrom: ['../backend/src/**/*.js', '!../backend/src/routes/**'],
      coverageDirectory: 'coverage',
      coverageReporters: ['text', 'text-summary', 'html', 'json-summary', 'lcov'],

    },
    {
      displayName: 'system',
      testEnvironment: 'node',
      transform: {},
      testMatch: ['<rootDir>/system/**/*.test.mjs'],
    },
    {
      displayName: 'acceptance',
      testEnvironment: 'node',
      transform: {},
      testMatch: ['<rootDir>/acceptance/**/*.test.mjs'],
    },
  ],
};
