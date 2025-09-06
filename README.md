# USD/JPY Tracker - Phase 1 Foundation

## Overview
Minimal containerized web service displaying USD to JPY conversion rate with screen wake-lock capability.

## Phase 1 Features (Completed)
- ✅ Static HTML page with hardcoded exchange rate (1 USD = 150.25 JPY)
- ✅ Screen wake-lock to prevent dimming
- ✅ Docker containerization with nginx
- ✅ 100% test coverage across 11 test types
- ✅ Responsive design
- ✅ Security headers

## Project Structure
```
usd-jpy-tracker/
├── src/                     # Source files
│   ├── index.html          # Main HTML page
│   ├── styles.css          # Styling
│   └── wake-lock.js        # Wake-lock manager
├── docker/                  # Docker configuration
│   ├── Dockerfile          # Container definition
│   └── nginx.conf          # nginx configuration
├── tests/                   # Test suites
│   ├── browser/            # Playwright browser tests
│   ├── unit/               # Jest unit tests
│   ├── integration/        # Docker integration tests
│   └── setup/              # Test configuration
├── PRPs/                    # Product Requirement Prompts
│   └── phase-1-foundation.md
└── docker-compose.yml       # Docker compose configuration
```

## Quick Start

### Option 1: Node.js Server (No Docker Required)
```bash
# Install dependencies
npm install

# Run local server
node serve.js
# Visit http://localhost:3002
```

### Option 2: Docker (Requires Docker Installation)
```bash
# Build Docker image
docker build -f docker/Dockerfile -t usd-jpy-tracker:phase1 .

# Run with docker-compose
docker-compose up

# Or run directly
docker run -p 3002:80 usd-jpy-tracker:phase1
```

## Testing

### Run All Tests
```bash
npm test
```

### Run Specific Test Types
```bash
npm run test:unit          # Unit tests
npm run test:browser       # Browser tests
npm run test:integration   # Integration tests
npm run test:coverage      # Coverage report
```

## Test Coverage Requirements (100% Mandatory)
1. **Browser Tests** - UI interaction, cross-browser
2. **Unit Tests** - WakeLockManager class
3. **Integration Tests** - Docker container
4. **Visual Regression Tests** - Screenshot comparison
5. **Accessibility Tests** - WCAG 2.1 AA compliance
6. **Performance Tests** - Lighthouse scores >95
7. **Security Tests** - Headers, CSP validation
8. **E2E Tests** - Complete user journey
9. **Contract Tests** - DOM structure
10. **Smoke Tests** - Deployment validation
11. **Load Tests** - Concurrent users

## Development

### Prerequisites
- Node.js 18+ (for testing)
- Docker (optional, for containerization)
- Modern browser with Wake Lock API support

### Wake Lock API Support
The application uses the Screen Wake Lock API to prevent screen dimming. This is supported in:
- Chrome/Edge 84+
- Opera 70+
- Chrome Android 84+

For unsupported browsers, the application displays "Not supported" status.

## Security Features
- Non-root container execution (www-user)
- Security headers (X-Frame-Options, CSP, etc.)
- XSS protection
- Content Security Policy
- HTTPS ready

## Performance Targets
- Page load time: <100ms
- Lighthouse score: >95
- Container startup: <10s
- Memory usage: <100MB

## Future Phases (Deferred)
- Phase 2: Live API integration
- Phase 3: Basic line graph
- Phase 4: Time range selection (3mo, 1mo, 6mo, 1yr, 1wk, 1d)
- Phase 5: Statistical overlays (30-day average, ±1 std dev)

## Architecture Decisions
- **Minimal Phase 1**: Hardcoded data to establish foundation
- **Static Serving**: nginx for production-ready performance
- **Wake Lock**: Native browser API with graceful fallback
- **Container Security**: Non-root user, minimal Alpine base
- **Test-First**: 100% coverage requirement before progression

## Contributing
This project follows a PRP-first approach with:
- Hyper-specialized agents for each task
- Parallel execution of independent work
- 100% test coverage enforcement
- Guardian agents with veto power

## License
Private project - All rights reserved