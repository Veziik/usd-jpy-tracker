/**
 * Contract Testing Setup
 * Configures Pact.js for API contract testing
 */

import { Pact } from '@pact-foundation/pact';
import path from 'path';

// Pact configuration
const pactConfig = {
  consumer: 'usd-jpy-tracker-frontend',
  provider: 'exchange-rate-api',
  port: 1234,
  log: path.resolve(process.cwd(), 'logs', 'mockserver-integration.log'),
  dir: path.resolve(process.cwd(), 'coverage', 'pacts'),
  spec: 2,
  logLevel: 'INFO',
  pactfileWriteMode: 'update'
};

// Initialize Pact provider
let pactProvider;

async function setupContractTests() {
  console.log('🔄 Setting up contract tests...');
  
  try {
    pactProvider = new Pact(pactConfig);
    await pactProvider.setup();
    
    console.log('✅ Pact provider started');
    
    // Setup contract test utilities
    setupContractTestUtils();
    
  } catch (error) {
    console.error('❌ Failed to setup contract tests:', error.message);
    throw error;
  }
}

function setupContractTestUtils() {
  global.contractTestUtils = {
    // Exchange rate API contract expectations
    exchangeRateContract: {
      // Successful rate fetch
      successfulRateFetch: {
        state: 'exchange rate exists for USD/JPY',
        uponReceiving: 'a request for USD/JPY exchange rate',
        withRequest: {
          method: 'GET',
          path: '/v4/latest/USD',
          headers: {
            'Accept': 'application/json'
          }
        },
        willRespondWith: {
          status: 200,
          headers: {
            'Content-Type': 'application/json; charset=utf-8'
          },
          body: {
            base: 'USD',
            date: '2024-01-01',
            rates: {
              JPY: 149.50
            }
          }
        }
      },
      
      // API error response
      apiErrorResponse: {
        state: 'API is temporarily unavailable',
        uponReceiving: 'a request when API is down',
        withRequest: {
          method: 'GET',
          path: '/v4/latest/USD',
          headers: {
            'Accept': 'application/json'
          }
        },
        willRespondWith: {
          status: 500,
          headers: {
            'Content-Type': 'application/json; charset=utf-8'
          },
          body: {
            error: 'Internal Server Error',
            message: 'API temporarily unavailable'
          }
        }
      },
      
      // Rate limiting response
      rateLimitResponse: {
        state: 'API rate limit exceeded',
        uponReceiving: 'too many requests',
        withRequest: {
          method: 'GET',
          path: '/v4/latest/USD',
          headers: {
            'Accept': 'application/json'
          }
        },
        willRespondWith: {
          status: 429,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Retry-After': '60'
          },
          body: {
            error: 'Rate Limit Exceeded',
            message: 'Too many requests. Please try again later.'
          }
        }
      }
    },
    
    // WebSocket contract expectations
    websocketContract: {
      connectionEstablished: {
        state: 'WebSocket server is available',
        uponReceiving: 'a WebSocket connection request',
        withRequest: {
          method: 'GET',
          path: '/socket.io/',
          headers: {
            'Upgrade': 'websocket',
            'Connection': 'Upgrade'
          }
        },
        willRespondWith: {
          status: 101,
          headers: {
            'Upgrade': 'websocket',
            'Connection': 'Upgrade'
          }
        }
      },
      
      realTimeRateUpdate: {
        state: 'new exchange rate data available',
        uponReceiving: 'a real-time rate update',
        withMessage: {
          type: 'rate-update',
          payload: {
            rate: 149.75,
            timestamp: '2024-01-01T12:30:00Z',
            currency_pair: 'USD/JPY',
            source: 'live-api'
          }
        }
      }
    },
    
    // Helper functions
    addInteraction: async (interaction) => {
      if (!pactProvider) {
        throw new Error('Pact provider not initialized');
      }
      return await pactProvider.addInteraction(interaction);
    },
    
    verify: async () => {
      if (!pactProvider) {
        throw new Error('Pact provider not initialized');
      }
      return await pactProvider.verify();
    },
    
    finalize: async () => {
      if (!pactProvider) {
        throw new Error('Pact provider not initialized');
      }
      return await pactProvider.finalize();
    },
    
    // Test API contract
    testApiContract: async (url, expectedResponse) => {
      try {
        const response = await fetch(url, {
          headers: {
            'Accept': 'application/json'
          }
        });
        
        const data = await response.json();
        
        // Verify response structure matches contract
        expect(response.status).toBe(expectedResponse.status);
        expect(response.headers.get('content-type')).toContain('application/json');
        
        // Verify response body structure
        if (expectedResponse.body) {
          Object.keys(expectedResponse.body).forEach(key => {
            expect(data).toHaveProperty(key);
            
            // Type checking
            const expectedType = typeof expectedResponse.body[key];
            const actualType = typeof data[key];
            expect(actualType).toBe(expectedType);
          });
        }
        
        return { response, data };
        
      } catch (error) {
        console.error('Contract test failed:', error);
        throw error;
      }
    },
    
    // Validate message format
    validateMessageContract: (message, expectedFormat) => {
      expect(message).toHaveProperty('type');
      expect(message).toHaveProperty('payload');
      
      if (expectedFormat.type) {
        expect(message.type).toBe(expectedFormat.type);
      }
      
      if (expectedFormat.payload) {
        Object.keys(expectedFormat.payload).forEach(key => {
          expect(message.payload).toHaveProperty(key);
          
          const expectedType = typeof expectedFormat.payload[key];
          const actualType = typeof message.payload[key];
          expect(actualType).toBe(expectedType);
        });
      }
      
      return true;
    },
    
    // Generate contract documentation
    generateContractDocs: () => {
      const contracts = global.contractTestUtils;
      
      const documentation = {
        consumer: pactConfig.consumer,
        provider: pactConfig.provider,
        version: '1.0.0',
        interactions: {
          http: Object.keys(contracts.exchangeRateContract).map(key => ({
            name: key,
            description: contracts.exchangeRateContract[key].uponReceiving,
            request: contracts.exchangeRateContract[key].withRequest,
            response: contracts.exchangeRateContract[key].willRespondWith
          })),
          websocket: Object.keys(contracts.websocketContract).map(key => ({
            name: key,
            description: contracts.websocketContract[key].uponReceiving || 'WebSocket interaction',
            message: contracts.websocketContract[key].withMessage || null
          }))
        },
        timestamp: new Date().toISOString()
      };
      
      return documentation;
    }
  };
  
  console.log('✅ Contract test utilities initialized');
}

async function teardownContractTests() {
  console.log('🧹 Tearing down contract tests...');
  
  try {
    if (pactProvider) {
      await pactProvider.finalize();
      console.log('✅ Pact contracts finalized');
    }
  } catch (error) {
    console.error('❌ Error during contract test teardown:', error.message);
  }
  
  // Clean up utilities
  if (global.contractTestUtils) {
    delete global.contractTestUtils;
  }
}

export default setupContractTests;
export { teardownContractTests, pactConfig };