/**
 * Global Test Teardown - Runs once after all tests
 * Cleans up test environment and generates reports
 */

async function globalTeardown() {
  console.log('🧹 Starting global test teardown...');
  
  // Stop test server
  if (global.__TEST_SERVER_PROCESS__) {
    console.log('🔄 Stopping test server...');
    global.__TEST_SERVER_PROCESS__.kill('SIGTERM');
    
    // Wait for graceful shutdown
    await new Promise(resolve => {
      global.__TEST_SERVER_PROCESS__.on('exit', resolve);
      setTimeout(resolve, 5000); // Force kill after 5 seconds
    });
    
    console.log('✅ Test server stopped');
  }
  
  // Generate test reports
  await generateTestReports();
  
  // Cleanup test data
  await cleanupTestData();
  
  console.log('✅ Global test teardown completed');
}

async function generateTestReports() {
  console.log('📊 Generating test reports...');
  
  // Generate coverage report summary
  if (global.testMetrics) {
    const metrics = global.testMetrics;
    const endTime = Date.now();
    const duration = endTime - metrics.startTime;
    
    const report = {
      duration: `${Math.round(duration / 1000)}s`,
      testResults: metrics.testResults,
      performance: {
        totalPageLoads: metrics.performance.pageLoads.length,
        totalApiCalls: metrics.performance.apiCalls.length,
        averageResponseTime: calculateAverageResponseTime(metrics.performance.pageLoads),
        errors: metrics.performance.errors?.length || 0
      },
      accessibility: {
        totalChecks: metrics.accessibility.checks,
        violations: metrics.accessibility.violations.length
      },
      security: {
        totalScans: metrics.security.scans,
        vulnerabilities: metrics.security.vulnerabilities.length
      }
    };
    
    console.log('📊 Test Summary:', JSON.stringify(report, null, 2));
  }
}

function calculateAverageResponseTime(pageLoads) {
  if (pageLoads.length === 0) return 0;
  
  const responseTimes = pageLoads
    .map(load => load.responseTime)
    .filter(time => typeof time === 'number');
    
  if (responseTimes.length === 0) return 0;
  
  return Math.round(responseTimes.reduce((sum, time) => sum + time, 0) / responseTimes.length);
}

async function cleanupTestData() {
  // Clean up any test files or temporary data
  console.log('🧹 Cleaning up test data...');
  
  // Reset global test state
  if (global.testData) {
    delete global.testData;
  }
  
  if (global.testFixtures) {
    delete global.testFixtures;
  }
  
  if (global.testMetrics) {
    delete global.testMetrics;
  }
  
  console.log('✅ Test data cleanup completed');
}

export default globalTeardown;