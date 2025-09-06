/**
 * Integration Test Teardown
 * Cleans up test containers and external service mocks
 */

import { mockServer, testContainers } from './integration.setup.js';

async function teardownIntegrationTests() {
  console.log('🧹 Starting integration test teardown...');
  
  // Stop mock API server
  if (mockServer) {
    mockServer.close();
    console.log('✅ Mock API server stopped');
  }
  
  // Stop test containers
  await stopTestContainers();
  
  // Clean up test database
  cleanupTestDatabase();
  
  console.log('✅ Integration test teardown completed');
}

async function stopTestContainers() {
  console.log('🔄 Stopping test containers...');
  
  try {
    // Stop Redis container
    if (testContainers.redis) {
      await testContainers.redis.stop();
      console.log('✅ Redis container stopped');
    }
    
    // Stop PostgreSQL container
    if (testContainers.postgres) {
      await testContainers.postgres.stop();
      console.log('✅ PostgreSQL container stopped');
    }
    
  } catch (error) {
    console.warn('⚠️ Error stopping test containers:', error.message);
  }
  
  // Clear environment variables
  delete process.env.REDIS_URL;
  delete process.env.DATABASE_URL;
}

function cleanupTestDatabase() {
  // Clear test database
  if (global.testDatabase) {
    global.testDatabase.clear();
    delete global.testDatabase;
  }
  
  // Clear integration test utils
  if (global.integrationTestUtils) {
    delete global.integrationTestUtils;
  }
  
  console.log('✅ Test database cleaned up');
}

export default teardownIntegrationTests;