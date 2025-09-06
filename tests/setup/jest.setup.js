/**
 * Jest Global Setup Configuration
 * Initializes test environment with 100% coverage requirements
 */

import '@testing-library/jest-dom';
import 'jest-extended';
import { configure } from '@testing-library/dom';

// Configure testing library
configure({
  testIdAttribute: 'data-testid',
  asyncUtilTimeout: 5000,
  computedStyleSupportsPseudoElements: true
});

// Global test configuration
global.testConfig = {
  timeout: 10000,
  coverageThreshold: 100,
  retries: process.env.CI ? 2 : 0,
  parallel: !process.env.CI
};

// Mock console methods in test environment
if (process.env.NODE_ENV === 'test') {
  // Store original methods
  const originalConsole = { ...console };
  
  // Override console methods for testing
  global.console = {
    ...originalConsole,
    // Keep error and warn for debugging
    error: jest.fn(originalConsole.error),
    warn: jest.fn(originalConsole.warn),
    // Suppress log, info, debug in tests unless specifically needed
    log: jest.fn(),
    info: jest.fn(),
    debug: jest.fn()
  };
}

// Global beforeEach setup
beforeEach(() => {
  // Clear all mocks
  jest.clearAllMocks();
  
  // Reset any global state
  if (global.testState) {
    global.testState = {};
  }
});

// Global afterEach cleanup
afterEach(() => {
  // Cleanup any test artifacts
  jest.restoreAllMocks();
});

// Global test utilities
global.testUtils = {
  // Generate test data
  generateMockExchangeRate: () => ({
    rate: Math.random() * (150 - 140) + 140, // Random rate between 140-150
    timestamp: new Date().toISOString(),
    source: 'test-api',
    currency_pair: 'USD/JPY'
  }),
  
  // Create mock server response
  createMockResponse: (data, status = 200) => ({
    ok: status >= 200 && status < 300,
    status,
    json: async () => data,
    text: async () => JSON.stringify(data)
  }),
  
  // Wait for async operations
  waitFor: (ms) => new Promise(resolve => setTimeout(resolve, ms)),
  
  // Coverage validation helper
  validateCoverage: (coverage) => {
    const required = ['lines', 'functions', 'branches', 'statements'];
    return required.every(metric => coverage[metric] >= 100);
  }
};

// Error handling for unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Coverage reporting setup
if (process.env.COLLECT_COVERAGE === 'true') {
  afterAll(() => {
    console.log('Coverage collection completed');
  });
}