const suite = process.env.STRYKER_SUITE || 'own';

const suites = {
  all: ['<rootDir>/tests/**/*.test.js'],
  own: ['<rootDir>/tests/services/cartService.test.js'],
  'model-raw': ['<rootDir>/model-tests/raw/cartService.model.raw.test.js'],
  'model-revised': ['<rootDir>/model-tests/revised/cartService.model.revised.test.js'],
};

module.exports = {
  testEnvironment: 'node',
  testMatch: suites[suite] || suites.all,
};
