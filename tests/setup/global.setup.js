/**
 * Global Test Setup - Runs once before all tests
 * Initializes test environment and dependencies
 */

import { spawn } from 'child_process';
import waitOn from 'wait-on';

async function globalSetup() {
  console.log('🚀 Starting global test setup...');
  
  // Set test environment variables
  process.env.NODE_ENV = 'test';
  process.env.PORT = process.env.TEST_PORT || '3001';
  process.env.API_URL = process.env.TEST_API_URL || 'http://localhost:3001';
  
  // Start test server
  console.log('🔄 Starting test server...');
  
  const serverProcess = spawn('npm', ['run', 'dev'], {
    env: { ...process.env, PORT: process.env.PORT },
    stdio: 'pipe'
  });
  
  // Wait for server to be ready
  await waitOn({
    resources: [`http://localhost:${process.env.PORT}`],
    timeout: 30000,
    interval: 1000
  });
  
  console.log(`✅ Test server started on port ${process.env.PORT}`);
  
  // Store server process for cleanup
  global.__TEST_SERVER_PROCESS__ = serverProcess;
  
  // Initialize test database
  await setupTestData();
  
  console.log('✅ Global test setup completed');
}

async function setupTestData() {
  // Mock data for testing
  global.testFixtures = {
    exchangeRates: [
      {
        id: '1',
        rate: 149.50,
        timestamp: '2024-01-01T12:00:00Z',
        source: 'test-api',
        currency_pair: 'USD/JPY'
      },
      {
        id: '2', 
        rate: 148.75,
        timestamp: '2024-01-01T11:00:00Z',
        source: 'test-api',
        currency_pair: 'USD/JPY'
      }
    ],
    apiResponses: {
      success: {
        status: 'success',
        data: {
          rate: 149.50,
          timestamp: '2024-01-01T12:00:00Z'
        }
      },
      error: {
        status: 'error',
        message: 'API rate limit exceeded'
      }
    }
  };
}

export default globalSetup;