/** 
 * Jest Configuration for USD/JPY Tracker
 * Supports 100% coverage across all test types
 */

module.exports = {
  // Basic configuration
  testEnvironment: 'node',
  
  // Module configuration
  preset: null,
  transform: {
    '^.+\.js$': 'babel-jest'
  },
  
  // Test file patterns
  testMatch: [
    '**/__tests__/**/*.(test|spec).js',
    '**/*.(test|spec).js',
    '**/*.unit.test.js',
    '**/*.integration.test.js',
    '**/*.a11y.test.js',
    '**/*.performance.test.js',
    '**/*.security.test.js',
    '**/*.contract.test.js',
    '**/*.smoke.test.js'
  ],
  
  // Test environment setup
  setupFilesAfterEnv: [
    '<rootDir>/tests/setup/jest.setup.js',
    '<rootDir>/tests/setup/custom-matchers.js'
  ],
  
  // Coverage configuration - MANDATORY 100%
  collectCoverage: true,
  collectCoverageFrom: [
    'src/**/*.js',
    '!src/**/*.test.js',
    '!src/**/*.spec.js',
    '!src/coverage/**',
    '!src/node_modules/**',
    '!src/**/__tests__/**',
    '!src/test-utils/**'
  ],
  
  // CRITICAL: 100% coverage threshold - NO EXCEPTIONS
  coverageThreshold: {
    global: {
      branches: 100,
      functions: 100,
      lines: 100,
      statements: 100
    },
    // Per-file thresholds
    'src/**/*.js': {
      branches: 100,
      functions: 100,
      lines: 100,
      statements: 100
    }
  },
  
  // Coverage reporting
  coverageReporters: [
    'text',
    'text-summary',
    'html',
    'lcov',
    'json',
    'json-summary',
    'clover',
    'cobertura'
  ],
  
  coverageDirectory: 'coverage',
  
  // Test reporting
  reporters: [
    'default',
    ['jest-html-reporters', {
      publicPath: './coverage/html-report',
      filename: 'report.html',
      openReport: false
    }],
    ['jest-junit', {
      outputDirectory: './coverage',
      outputName: 'junit.xml',
      usePathForSuiteName: true
    }]
  ],
  
  // Test environments for different test types
  projects: [
    // Unit tests
    {
      displayName: 'Unit Tests',
      testEnvironment: 'node',
      testMatch: ['**/*.unit.test.js'],
      coveragePathIgnorePatterns: ['/node_modules/']
    },
    
    // Integration tests
    {
      displayName: 'Integration Tests',
      testEnvironment: 'node',
      testMatch: ['**/*.integration.test.js'],
      globalSetup: '<rootDir>/tests/setup/integration.setup.js',
      globalTeardown: '<rootDir>/tests/setup/integration.teardown.js'
    },
    
    // Accessibility tests
    {
      displayName: 'Accessibility Tests',
      testEnvironment: 'jsdom',
      testMatch: ['**/*.a11y.test.js'],
      setupFilesAfterEnv: ['<rootDir>/tests/setup/accessibility.setup.js']
    },
    
    // Performance tests
    {
      displayName: 'Performance Tests',
      testEnvironment: 'node',
      testMatch: ['**/*.performance.test.js'],
      testTimeout: 30000
    },
    
    // Security tests
    {
      displayName: 'Security Tests',
      testEnvironment: 'node',
      testMatch: ['**/*.security.test.js'],
      setupFilesAfterEnv: ['<rootDir>/tests/setup/security.setup.js']
    },
    
    // Contract tests
    {
      displayName: 'Contract Tests',
      testEnvironment: 'node',
      testMatch: ['**/*.contract.test.js'],
      setupFilesAfterEnv: ['<rootDir>/tests/setup/contract.setup.js']
    },
    
    // Smoke tests
    {
      displayName: 'Smoke Tests',
      testEnvironment: 'node',
      testMatch: ['**/*.smoke.test.js'],
      testTimeout: 10000
    }
  ],
  
  // Module mapping
  moduleNameMap: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^@tests/(.*)$': '<rootDir>/tests/$1'
  },
  
  // Global configuration
  verbose: true,
  silent: false,
  bail: false,
  maxWorkers: '75%',
  
  // Timeout settings
  testTimeout: 10000,
  
  // Mock configuration
  clearMocks: true,
  resetMocks: true,
  restoreMocks: true,
  
  // Error handling
  errorOnDeprecated: true,
  
  // Watch plugins
  watchPlugins: [
    'jest-watch-typeahead/filename',
    'jest-watch-typeahead/testname'
  ],
  
  // Custom matchers
  // setupFilesAfterEnv: [
  //   '<rootDir>/tests/setup/jest.setup.js',
  //   '<rootDir>/tests/setup/custom-matchers.js'
  // ],
  
  // File transformations
  moduleFileExtensions: ['js', 'json', 'jsx', 'ts', 'tsx', 'node'],
  
  // Cache configuration
  cacheDirectory: '<rootDir>/node_modules/.cache/jest',
  
  // Notification settings
  notify: true,
  notifyMode: 'failure-change',
  
  // Test result processor
  // testResultsProcessor: '<rootDir>/tests/setup/results-processor.js'
};
