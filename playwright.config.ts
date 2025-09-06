/**
 * Playwright Configuration for USD/JPY Tracker
 * Supports 100% coverage for browser, E2E, and visual regression tests
 */

import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  // Test directory
  testDir: './tests',
  
  // Global test configuration
  timeout: 30000,
  expect: {
    timeout: 10000,
    toHaveScreenshot: { 
      threshold: 0.1,
      mode: 'pixel'
    },
    toMatchScreenshot: { 
      threshold: 0.1,
      mode: 'pixel'
    }
  },
  
  // Test execution
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  
  // Test reporting - MANDATORY for coverage tracking
  reporter: [
    ['html', { 
      outputFolder: './coverage/playwright-report',
      open: 'never'
    }],
    ['json', { 
      outputFile: './coverage/playwright-results.json'
    }],
    ['junit', { 
      outputFile: './coverage/playwright-junit.xml'
    }],
    ['list'],
    ['dot'],
    ['github']
  ],
  
  // Global test setup
  globalSetup: require.resolve('./tests/setup/global.setup.js'),
  globalTeardown: require.resolve('./tests/setup/global.teardown.js'),
  
  // Test configuration
  use: {
    // Browser context
    actionTimeout: 10000,
    navigationTimeout: 30000,
    
    // Screenshots and videos for debugging
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'retain-on-failure',
    
    // Base URL for testing
    baseURL: 'http://localhost:3000',
    
    // Browser settings
    ignoreHTTPSErrors: true,
    acceptDownloads: true,
    
    // Viewport settings
    viewport: { width: 1280, height: 720 },
    
    // Locale and timezone
    locale: 'en-US',
    timezoneId: 'America/New_York'
  },
  
  // Browser projects for cross-browser testing - 100% COVERAGE REQUIRED
  projects: [
    // Desktop browsers
    {
      name: 'chromium-desktop',
      use: { 
        ...devices['Desktop Chrome'],
        channel: 'chrome'
      },
      testMatch: ['**/*.spec.ts', '**/*.browser.test.js']
    },
    {
      name: 'firefox-desktop',
      use: { ...devices['Desktop Firefox'] },
      testMatch: ['**/*.spec.ts', '**/*.browser.test.js']
    },
    {
      name: 'webkit-desktop',
      use: { ...devices['Desktop Safari'] },
      testMatch: ['**/*.spec.ts', '**/*.browser.test.js']
    },
    
    // Mobile browsers
    {
      name: 'mobile-chrome',
      use: { ...devices['Pixel 5'] },
      testMatch: ['**/*.mobile.test.js', '**/*.responsive.test.js']
    },
    {
      name: 'mobile-safari',
      use: { ...devices['iPhone 12'] },
      testMatch: ['**/*.mobile.test.js', '**/*.responsive.test.js']
    },
    
    // Tablet browsers
    {
      name: 'tablet-chrome',
      use: { ...devices['Galaxy Tab S4'] },
      testMatch: ['**/*.tablet.test.js', '**/*.responsive.test.js']
    },
    {
      name: 'tablet-safari',
      use: { ...devices['iPad Pro'] },
      testMatch: ['**/*.tablet.test.js', '**/*.responsive.test.js']
    },
    
    // Visual regression testing
    {
      name: 'visual-regression',
      use: { 
        ...devices['Desktop Chrome'],
        screenshot: 'only-on-failure'
      },
      testMatch: ['**/*.visual.test.js'],
      expect: {
        toHaveScreenshot: { 
          threshold: 0.1,
          mode: 'pixel',
          animations: 'disabled'
        }
      }
    },
    
    // Accessibility testing
    {
      name: 'accessibility',
      use: { 
        ...devices['Desktop Chrome'],
        reducedMotion: 'reduce',
        forcedColors: 'none'
      },
      testMatch: ['**/*.a11y.playwright.test.js']
    },
    
    // Performance testing
    {
      name: 'performance',
      use: { 
        ...devices['Desktop Chrome'],
        launchOptions: {
          args: [
            '--enable-precise-memory-info',
            '--enable-logging',
            '--log-level=0'
          ]
        }
      },
      testMatch: ['**/*.performance.playwright.test.js']
    },
    
    // Security testing
    {
      name: 'security',
      use: { 
        ...devices['Desktop Chrome'],
        ignoreHTTPSErrors: false
      },
      testMatch: ['**/*.security.playwright.test.js']
    },
    
    // API testing
    {
      name: 'api',
      testMatch: ['**/*.api.test.js'],
      use: {
        baseURL: 'http://localhost:3000/api'
      }
    }
  ],
  
  // Web server configuration
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 30000,
    stdout: 'ignore',
    stderr: 'pipe'
  },
  
  // Output directories
  outputDir: './coverage/playwright-artifacts',
  
  // Test metadata
  metadata: {
    project: 'USD/JPY Tracker',
    version: '1.0.0',
    testTypes: [
      'E2E',
      'Browser',
      'Visual Regression', 
      'Accessibility',
      'Performance',
      'Security',
      'API',
      'Mobile',
      'Tablet',
      'Cross-browser'
    ],
    coverageTarget: '100%'
  },
  
  // Test filtering
  testIgnore: [
    '**/node_modules/**',
    '**/coverage/**',
    '**/dist/**'
  ],
  
  // Grep patterns for test organization
  grep: process.env.PLAYWRIGHT_GREP || undefined,
  grepInvert: process.env.PLAYWRIGHT_GREP_INVERT || undefined,
  
  // Shard configuration for parallel execution
  shard: process.env.SHARD ? {
    current: parseInt(process.env.SHARD.split('/')[0]),
    total: parseInt(process.env.SHARD.split('/')[1])
  } : null,
  
  // Update snapshots
  updateSnapshots: process.env.UPDATE_SNAPSHOTS === 'true' ? 'all' : 'missing',
  
  // Custom test fixtures
  testSetup: './tests/setup/playwright.setup.js',
  
  // Error handling
  maxFailures: process.env.CI ? 1 : undefined,
  
  // Development mode optimizations
  ...(process.env.NODE_ENV === 'development' && {
    workers: 1,
    retries: 0,
    reporter: [['list'], ['html', { open: 'on-failure' }]]
  })
};
