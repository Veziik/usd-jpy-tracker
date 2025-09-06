/**
 * Playwright Global Setup
 * Initializes browser testing environment with comprehensive coverage
 */

import { chromium, firefox, webkit } from 'playwright';
import { injectAxe, checkA11y } from 'axe-playwright';
import lighthouse from 'lighthouse';

// Global test server configuration
const TEST_SERVER = {
  url: process.env.TEST_URL || 'http://localhost:3000',
  timeout: 30000,
  retries: 3
};

/**
 * Global setup function - runs before all tests
 */
async function globalSetup() {
  console.log('🚀 Starting Playwright global setup...');
  
  // Start test server if not running
  await startTestServer();
  
  // Initialize browsers
  const browsers = await initializeBrowsers();
  
  // Setup test database
  await setupTestDatabase();
  
  // Initialize monitoring
  await initializeTestMonitoring();
  
  console.log('✅ Playwright global setup completed');
  
  return {
    browsers,
    testServer: TEST_SERVER
  };
}

/**
 * Start test server
 */
async function startTestServer() {
  const { spawn } = await import('child_process');
  const waitOn = await import('wait-on');
  
  console.log('🔄 Starting test server...');
  
  // Start server process
  const serverProcess = spawn('npm', ['run', 'dev'], {
    stdio: 'pipe',
    detached: false
  });
  
  // Wait for server to be ready
  try {
    await waitOn({
      resources: [TEST_SERVER.url],
      timeout: TEST_SERVER.timeout,
      interval: 1000
    });
    console.log(`✅ Test server started at ${TEST_SERVER.url}`);
  } catch (error) {
    console.error('❌ Failed to start test server:', error.message);
    throw error;
  }
  
  // Store process for cleanup
  global.__TEST_SERVER_PROCESS__ = serverProcess;
}

/**
 * Initialize browsers for testing
 */
async function initializeBrowsers() {
  console.log('🔄 Initializing browsers...');
  
  const browsers = {};
  
  try {
    // Chromium
    browsers.chromium = await chromium.launch({
      headless: process.env.CI !== 'false',
      args: [
        '--disable-web-security',
        '--disable-features=VizDisplayCompositor',
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage'
      ]
    });
    
    // Firefox
    browsers.firefox = await firefox.launch({
      headless: process.env.CI !== 'false'
    });
    
    // WebKit (Safari)
    browsers.webkit = await webkit.launch({
      headless: process.env.CI !== 'false'
    });
    
    console.log('✅ All browsers initialized');
  } catch (error) {
    console.error('❌ Failed to initialize browsers:', error.message);
    throw error;
  }
  
  return browsers;
}

/**
 * Setup test database
 */
async function setupTestDatabase() {
  console.log('🔄 Setting up test database...');
  
  try {
    // Initialize test data
    global.testData = {
      exchangeRates: [
        { rate: 149.50, timestamp: new Date().toISOString(), source: 'test' },
        { rate: 148.75, timestamp: new Date(Date.now() - 60000).toISOString(), source: 'test' },
        { rate: 150.25, timestamp: new Date(Date.now() - 120000).toISOString(), source: 'test' }
      ],
      users: [
        { id: 1, username: 'testuser', email: 'test@example.com' }
      ]
    };
    
    console.log('✅ Test database setup completed');
  } catch (error) {
    console.error('❌ Failed to setup test database:', error.message);
    throw error;
  }
}

/**
 * Initialize test monitoring
 */
async function initializeTestMonitoring() {
  console.log('🔄 Initializing test monitoring...');
  
  // Performance monitoring
  global.testMetrics = {
    startTime: Date.now(),
    testResults: {
      passed: 0,
      failed: 0,
      skipped: 0
    },
    performance: {
      pageLoads: [],
      apiCalls: [],
      memoryUsage: []
    },
    accessibility: {
      violations: [],
      checks: 0
    },
    security: {
      vulnerabilities: [],
      scans: 0
    }
  };
  
  console.log('✅ Test monitoring initialized');
}

/**
 * Enhanced page setup with comprehensive testing tools
 */
async function setupTestPage(page) {
  // Inject accessibility testing
  await injectAxe(page);
  
  // Setup console monitoring
  page.on('console', message => {
    if (message.type() === 'error') {
      global.testMetrics.performance.errors = global.testMetrics.performance.errors || [];
      global.testMetrics.performance.errors.push({
        message: message.text(),
        timestamp: new Date().toISOString(),
        url: page.url()
      });
    }
  });
  
  // Setup request monitoring
  page.on('request', request => {
    global.testMetrics.performance.apiCalls.push({
      url: request.url(),
      method: request.method(),
      timestamp: new Date().toISOString()
    });
  });
  
  // Setup response monitoring
  page.on('response', response => {
    const request = response.request();
    const responseTime = Date.now();
    
    global.testMetrics.performance.pageLoads.push({
      url: request.url(),
      status: response.status(),
      responseTime,
      timestamp: new Date().toISOString()
    });
  });
  
  // Setup memory monitoring
  const memoryUsage = await page.evaluate(() => {
    if (performance.memory) {
      return {
        usedJSHeapSize: performance.memory.usedJSHeapSize,
        totalJSHeapSize: performance.memory.totalJSHeapSize,
        jsHeapSizeLimit: performance.memory.jsHeapSizeLimit
      };
    }
    return null;
  });
  
  if (memoryUsage) {
    global.testMetrics.performance.memoryUsage.push({
      ...memoryUsage,
      timestamp: new Date().toISOString(),
      url: page.url()
    });
  }
  
  return page;
}

/**
 * Performance testing utilities
 */
const performanceUtils = {
  // Lighthouse performance audit
  runLighthouseAudit: async (page) => {
    const url = page.url();
    const { lhr } = await lighthouse(url, {
      port: 9222,
      onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'],
      settings: {
        maxWaitForFcp: 15 * 1000,
        maxWaitForLoad: 35 * 1000
      }
    });
    
    return {
      performance: lhr.categories.performance.score * 100,
      accessibility: lhr.categories.accessibility.score * 100,
      bestPractices: lhr.categories['best-practices'].score * 100,
      seo: lhr.categories.seo.score * 100,
      metrics: {
        firstContentfulPaint: lhr.audits['first-contentful-paint'].numericValue,
        largestContentfulPaint: lhr.audits['largest-contentful-paint'].numericValue,
        firstInputDelay: lhr.audits['max-potential-fid']?.numericValue || 0,
        cumulativeLayoutShift: lhr.audits['cumulative-layout-shift'].numericValue,
        speedIndex: lhr.audits['speed-index'].numericValue
      }
    };
  },
  
  // Core Web Vitals measurement
  measureCoreWebVitals: async (page) => {
    return await page.evaluate(() => {
      return new Promise((resolve) => {
        const vitals = {};
        
        // Largest Contentful Paint
        new PerformanceObserver((list) => {
          const entries = list.getEntries();
          const lastEntry = entries[entries.length - 1];
          vitals.lcp = lastEntry.startTime;
        }).observe({ entryTypes: ['largest-contentful-paint'] });
        
        // First Input Delay
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            vitals.fid = entry.processingStart - entry.startTime;
            break;
          }
        }).observe({ entryTypes: ['first-input'] });
        
        // Cumulative Layout Shift
        let clsValue = 0;
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (!entry.hadRecentInput) {
              clsValue += entry.value;
            }
          }
          vitals.cls = clsValue;
        }).observe({ entryTypes: ['layout-shift'] });
        
        // First Contentful Paint
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (entry.name === 'first-contentful-paint') {
              vitals.fcp = entry.startTime;
              break;
            }
          }
        }).observe({ entryTypes: ['paint'] });
        
        setTimeout(() => resolve(vitals), 1000);
      });
    });
  }
};

// Export utilities
global.playwrightSetup = {
  setupTestPage,
  performanceUtils,
  testServer: TEST_SERVER
};

export default globalSetup;
export { setupTestPage, performanceUtils, TEST_SERVER };