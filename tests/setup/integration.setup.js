/**
 * Integration Test Setup
 * Configures test containers and external service mocks
 */

import { GenericContainer, TestContainer } from 'testcontainers';
import { setupServer } from 'msw/node';
import { rest } from 'msw';

// Mock API server setup
const mockApiHandlers = [
  // Mock exchange rate API
  rest.get('https://api.exchangerate-api.com/v4/latest/USD', (req, res, ctx) => {
    return res(
      ctx.status(200),
      ctx.json({
        base: 'USD',
        date: new Date().toISOString().split('T')[0],
        rates: {
          JPY: 149.50
        }
      })
    );
  }),
  
  // Mock fallback API
  rest.get('https://api.fixer.io/latest', (req, res, ctx) => {
    return res(
      ctx.status(200),
      ctx.json({
        success: true,
        base: 'USD',
        date: new Date().toISOString().split('T')[0],
        rates: {
          JPY: 148.75
        }
      })
    );
  }),
  
  // Mock error scenarios
  rest.get('https://api.test-error.com/*', (req, res, ctx) => {
    return res(
      ctx.status(500),
      ctx.json({
        error: 'Internal Server Error',
        message: 'API temporarily unavailable'
      })
    );
  }),
  
  // Mock rate limiting
  rest.get('https://api.test-ratelimit.com/*', (req, res, ctx) => {
    return res(
      ctx.status(429),
      ctx.json({
        error: 'Rate Limit Exceeded',
        message: 'Too many requests'
      })
    );
  })
];

const mockServer = setupServer(...mockApiHandlers);

// Test containers configuration
let testContainers = {};

async function setupIntegrationTests() {
  console.log('🔄 Setting up integration test environment...');
  
  // Start mock API server
  mockServer.listen({
    onUnhandledRequest: 'error'
  });
  
  console.log('✅ Mock API server started');
  
  // Setup test containers if needed
  await setupTestContainers();
  
  // Initialize test database
  await setupTestDatabase();
  
  console.log('✅ Integration test setup completed');
}

async function setupTestContainers() {
  try {
    // Redis container for caching tests
    testContainers.redis = await new GenericContainer('redis:7-alpine')
      .withExposedPorts(6379)
      .withEnvironment({
        'REDIS_PASSWORD': 'testpassword'
      })
      .start();
    
    const redisPort = testContainers.redis.getMappedPort(6379);
    process.env.REDIS_URL = `redis://:testpassword@localhost:${redisPort}`;
    
    console.log(`✅ Redis container started on port ${redisPort}`);
    
    // PostgreSQL container for database tests (if needed)
    if (process.env.USE_DATABASE === 'true') {
      testContainers.postgres = await new GenericContainer('postgres:15-alpine')
        .withExposedPorts(5432)
        .withEnvironment({
          'POSTGRES_DB': 'testdb',
          'POSTGRES_USER': 'testuser',
          'POSTGRES_PASSWORD': 'testpass'
        })
        .start();
      
      const pgPort = testContainers.postgres.getMappedPort(5432);
      process.env.DATABASE_URL = `postgresql://testuser:testpass@localhost:${pgPort}/testdb`;
      
      console.log(`✅ PostgreSQL container started on port ${pgPort}`);
    }
    
  } catch (error) {
    console.warn('⚠️ Could not start test containers:', error.message);
    console.warn('Tests will run with mocked services only');
  }
}

async function setupTestDatabase() {
  // Mock database operations for testing
  global.testDatabase = {
    exchangeRates: [
      {
        id: 1,
        rate: 149.50,
        timestamp: new Date(),
        source: 'api-test',
        currency_pair: 'USD/JPY'
      },
      {
        id: 2,
        rate: 148.75,
        timestamp: new Date(Date.now() - 60000),
        source: 'api-test',
        currency_pair: 'USD/JPY'
      }
    ],
    
    // Database operation mocks
    async save(record) {
      const id = this.exchangeRates.length + 1;
      const newRecord = { ...record, id };
      this.exchangeRates.push(newRecord);
      return newRecord;
    },
    
    async findById(id) {
      return this.exchangeRates.find(r => r.id === id);
    },
    
    async findLatest() {
      return this.exchangeRates
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))[0];
    },
    
    async findByDateRange(startDate, endDate) {
      return this.exchangeRates.filter(r => {
        const timestamp = new Date(r.timestamp);
        return timestamp >= startDate && timestamp <= endDate;
      });
    },
    
    async clear() {
      this.exchangeRates = [];
    }
  };
}

// Test utilities for integration tests
global.integrationTestUtils = {
  // Mock external API
  mockExchangeRateAPI: (rate, status = 200) => {
    mockServer.use(
      rest.get('*', (req, res, ctx) => {
        if (status !== 200) {
          return res(ctx.status(status));
        }
        return res(
          ctx.status(200),
          ctx.json({
            base: 'USD',
            rates: { JPY: rate },
            date: new Date().toISOString()
          })
        );
      })
    );
  },
  
  // Reset all mocks
  resetMocks: () => {
    mockServer.resetHandlers();
    global.testDatabase.clear();
  },
  
  // Wait for async operations
  waitFor: (condition, timeout = 5000) => {
    return new Promise((resolve, reject) => {
      const startTime = Date.now();
      
      const check = () => {
        if (condition()) {
          resolve(true);
        } else if (Date.now() - startTime > timeout) {
          reject(new Error(`Condition not met within ${timeout}ms`));
        } else {
          setTimeout(check, 100);
        }
      };
      
      check();
    });
  },
  
  // Test HTTP endpoints
  testEndpoint: async (url, method = 'GET', body = null) => {
    const options = {
      method,
      headers: {
        'Content-Type': 'application/json'
      }
    };
    
    if (body) {
      options.body = JSON.stringify(body);
    }
    
    const response = await fetch(url, options);
    const data = response.headers.get('content-type')?.includes('application/json')
      ? await response.json()
      : await response.text();
    
    return {
      status: response.status,
      headers: response.headers,
      data
    };
  },
  
  // Test WebSocket connections
  testWebSocket: (url) => {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(url);
      const messages = [];
      
      ws.onopen = () => {
        resolve({
          ws,
          messages,
          send: (data) => ws.send(JSON.stringify(data)),
          close: () => ws.close()
        });
      };
      
      ws.onmessage = (event) => {
        try {
          messages.push(JSON.parse(event.data));
        } catch (e) {
          messages.push(event.data);
        }
      };
      
      ws.onerror = reject;
      
      setTimeout(() => reject(new Error('WebSocket connection timeout')), 5000);
    });
  }
};

export default setupIntegrationTests;
export { mockServer, testContainers };