# USD/JPY Tracker - Phase 2a: Backend API Service PRP

## Git Worktree
**Location**: `/home/daniel/phase-2a/`
**Branch**: `phase-2a-backend-api`
**Command**: `cd /home/daniel/phase-2a`

## Project Overview
**Goal**: Create minimal Node.js Express API service for USD/JPY exchange rate fetching on port 8001.

**Phase 2a Scope (3-4 hours max)**:
- Single REST endpoint: GET /api/rates/usd-jpy
- Real-time rate fetching from external API (exchangerate-api.com)
- JSON response with current rate and timestamp
- Docker containerization on port 8001
- 100% test coverage across ALL test types

## Dependencies
- Phase 1 Foundation must be completed and passing all tests
- Parallel with Phase 2b (Frontend API Integration)

## Technical Specifications

### 1. Express Server Setup (`backend/server.js`)
```javascript
const express = require('express');
const cors = require('cors');
const axios = require('axios');
const rateLimit = require('express-rate-limit');

class USDJPYApiServer {
    constructor(port = 8001) {
        this.app = express();
        this.port = port;
        this.apiKey = process.env.EXCHANGE_API_KEY || 'demo-key';
        this.baseUrl = 'https://v6.exchangerate-api.com/v6';
        this.setupMiddleware();
        this.setupRoutes();
    }

    setupMiddleware() {
        // Rate limiting: 100 requests per 15 minutes
        const limiter = rateLimit({
            windowMs: 15 * 60 * 1000,
            max: 100,
            message: { error: 'Too many requests, try again later' }
        });

        this.app.use(cors());
        this.app.use(express.json());
        this.app.use('/api/', limiter);
    }

    setupRoutes() {
        // Health check endpoint
        this.app.get('/health', (req, res) => {
            res.json({ status: 'healthy', timestamp: new Date().toISOString() });
        });

        // USD to JPY exchange rate endpoint
        this.app.get('/api/rates/usd-jpy', async (req, res) => {
            try {
                const rate = await this.fetchUSDJPYRate();
                res.json({
                    success: true,
                    rate: rate,
                    timestamp: new Date().toISOString(),
                    source: 'exchangerate-api.com'
                });
            } catch (error) {
                console.error('Rate fetch error:', error.message);
                res.status(500).json({
                    success: false,
                    error: 'Failed to fetch exchange rate',
                    timestamp: new Date().toISOString()
                });
            }
        });
    }

    async fetchUSDJPYRate() {
        const url = `${this.baseUrl}/${this.apiKey}/pair/USD/JPY`;
        
        try {
            const response = await axios.get(url, { timeout: 5000 });
            
            if (response.data && response.data.conversion_rate) {
                return parseFloat(response.data.conversion_rate);
            }
            
            throw new Error('Invalid API response format');
        } catch (error) {
            if (error.code === 'ENOTFOUND' || error.code === 'TIMEOUT') {
                throw new Error('External API unavailable');
            }
            throw error;
        }
    }

    start() {
        return new Promise((resolve) => {
            this.server = this.app.listen(this.port, () => {
                console.log(`USD/JPY API server running on port ${this.port}`);
                resolve(this.server);
            });
        });
    }

    stop() {
        return new Promise((resolve) => {
            if (this.server) {
                this.server.close(resolve);
            } else {
                resolve();
            }
        });
    }
}

module.exports = USDJPYApiServer;

// Start server if called directly
if (require.main === module) {
    const server = new USDJPYApiServer();
    server.start();
}
```

### 2. Package Configuration (`backend/package.json`)
```json
{
  "name": "usd-jpy-api",
  "version": "1.0.0",
  "description": "USD/JPY Exchange Rate API Service",
  "main": "server.js",
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js",
    "test": "jest",
    "test:watch": "jest --watch",
    "test:coverage": "jest --coverage"
  },
  "dependencies": {
    "express": "^4.18.2",
    "cors": "^2.8.5",
    "axios": "^1.6.0",
    "express-rate-limit": "^7.1.5"
  },
  "devDependencies": {
    "jest": "^29.7.0",
    "supertest": "^6.3.3",
    "nodemon": "^3.0.1",
    "nock": "^13.4.0"
  },
  "engines": {
    "node": ">=18.0.0"
  }
}
```

### 3. Docker Configuration (`backend/Dockerfile`)
```dockerfile
FROM node:18-alpine

# Security: Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S api -u 1001

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production && \
    npm cache clean --force

# Copy application code
COPY server.js ./

# Change ownership to non-root user
RUN chown -R api:nodejs /app
USER api

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:8001/health || exit 1

EXPOSE 8001

CMD ["node", "server.js"]
```

## Testing Requirements (100% Coverage Mandatory)

### Test Types Required (ALL must reach 100%):

1. **Unit Tests** (`tests/unit/server.test.js`)
   - USDJPYApiServer class methods
   - Rate fetching logic
   - Error handling scenarios
   - Middleware setup

2. **Integration Tests** (`tests/integration/api.test.js`)
   - GET /api/rates/usd-jpy endpoint
   - Health check endpoint
   - Rate limiting functionality
   - CORS header validation

3. **Contract Tests** (`tests/contract/api-contract.test.js`)
   - Response schema validation
   - HTTP status codes
   - Error message formats
   - Timestamp format validation

4. **Performance Tests** (`tests/performance/load.test.js`)
   - Response time <200ms
   - Concurrent request handling
   - Memory usage under load
   - Rate limiting effectiveness

5. **Security Tests** (`tests/security/api-security.test.js`)
   - CORS configuration
   - Rate limiting bypass attempts
   - Input validation
   - Error message information leakage

6. **E2E Tests** (`tests/e2e/api-flow.test.js`)
   - Complete API request flow
   - External API integration
   - Timeout handling
   - Network failure scenarios

7. **Docker Tests** (`tests/docker/container.test.js`)
   - Container builds successfully
   - Health check endpoint accessible
   - Port 8001 listening
   - Non-root user execution

8. **Mock Tests** (`tests/mocks/external-api.test.js`)
   - Mock exchangerate-api.com responses
   - Network failure simulation
   - Invalid response handling
   - Timeout scenario testing

## File Structure
```
usd-jpy-tracker/
├── backend/
│   ├── server.js
│   ├── package.json
│   └── Dockerfile
├── tests/
│   ├── unit/
│   │   └── server.test.js
│   ├── integration/
│   │   └── api.test.js
│   ├── contract/
│   │   └── api-contract.test.js
│   ├── performance/
│   │   └── load.test.js
│   ├── security/
│   │   └── api-security.test.js
│   ├── e2e/
│   │   └── api-flow.test.js
│   ├── docker/
│   │   └── container.test.js
│   └── mocks/
│       └── external-api.test.js
└── docker-compose.yml (updated)
```

## Parallel Agent Execution Plan

### Phase 2a: Backend API Implementation (6 agents - parallel)
1. **backend-agent**: Create Express server structure
2. **api-contract-manager**: Define API response schemas
3. **backend-test-agent**: Write comprehensive test suite
4. **security-scanner**: Implement security middleware
5. **performance-engineer**: Add rate limiting and optimization
6. **devops-infrastructure-agent**: Setup Docker configuration

### Phase 2a: Testing Suite (8 agents - parallel)
1. **test-automator**: Generate unit tests
2. **backend-test-agent**: Integration tests
3. **api-documenter**: Contract tests
4. **performance-tester**: Load testing
5. **security-auditor**: Security tests
6. **test-valid-endpoints**: E2E scenarios
7. **docker-tester**: Container tests
8. **test-guardian-enforced**: Coverage enforcement

## API Contract Specification

### GET /api/rates/usd-jpy
**Success Response (200)**:
```json
{
  "success": true,
  "rate": 150.25,
  "timestamp": "2024-01-15T10:30:00.000Z",
  "source": "exchangerate-api.com"
}
```

**Error Response (500)**:
```json
{
  "success": false,
  "error": "Failed to fetch exchange rate",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

**Rate Limit Response (429)**:
```json
{
  "error": "Too many requests, try again later"
}
```

### GET /health
**Response (200)**:
```json
{
  "status": "healthy",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

## Success Criteria
- [ ] API server starts on port 8001
- [ ] GET /api/rates/usd-jpy returns valid JSON
- [ ] Rate fetched from external API successfully
- [ ] Health check endpoint responds
- [ ] Rate limiting prevents abuse
- [ ] CORS headers configured correctly
- [ ] 100% test coverage across ALL test types
- [ ] All tests passing (0 failures)
- [ ] Response time <200ms
- [ ] Docker container builds and runs
- [ ] Non-root user execution
- [ ] Security headers present

## Quality Gates (Enforced by Guardian Agents)
1. **test-guardian**: Blocks without 100% coverage
2. **security-scanner**: Blocks vulnerabilities
3. **performance-monitor**: Blocks slow responses (>200ms)
4. **api-contract-validator**: Blocks invalid schemas
5. **backend-code-quality**: Blocks code smells

## Risk Mitigation
- **External API failures**: Graceful error handling with meaningful messages
- **Rate limiting bypass**: Multiple validation layers
- **Docker build failures**: Multi-stage build with health checks
- **Performance issues**: Request timeout, connection pooling
- **Security vulnerabilities**: Input validation, CORS, rate limiting

## Integration with Phase 2b
- Phase 2b will consume this API from frontend
- CORS configured for localhost:80 (Phase 1 frontend)
- API contract shared between phases
- Error handling compatible with frontend expectations

---
**REMEMBER**: This Phase 2a is atomic - only backend API service. Frontend integration happens in Phase 2b (parallel execution).