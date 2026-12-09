module.exports = {
  testEnvironment: 'node',
  testMatch: ['<rootDir>/test/kicksharing.e2e-spec.ts'],
  extensionsToTreatAsEsm: ['.ts'],
  transform: {
    '^.+\\.tsx?$': ['ts-jest', { useESM: true }],
  },
  moduleNameMapper: {
    '^(\\.{1,2}/.*)\\.js$': '$1',
  },
  setupFiles: ['<rootDir>/test/e2e-setup.ts'],
  verbose: true,
};
