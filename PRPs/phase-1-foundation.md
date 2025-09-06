# USD/JPY Tracker - Phase 1 Foundation PRP

## Project Overview
**Goal**: Create the absolute minimal foundation for a USD/JPY conversion rate tracking service with screen wake-lock capability.

**Phase 1 Scope (2-4 hours max)**:
- Static HTML page with hardcoded exchange rate
- Screen wake-lock to prevent dimming
- Docker containerization
- 100% test coverage across ALL test types

## Phase 1 Technical Specifications

### 1. HTML Structure (`src/index.html`)
```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="description" content="USD to JPY Exchange Rate Tracker">
    <title>USD/JPY Tracker</title>
    <link rel="stylesheet" href="styles.css">
</head>
<body>
    <main class="container">
        <h1 class="title">USD/JPY Exchange Rate</h1>
        <div class="rate-display" aria-live="polite">
            <span class="currency">1 USD</span>
            <span class="equals">=</span>
            <span class="value">150.25 JPY</span>
        </div>
        <div class="status" id="wake-lock-status" aria-live="polite">
            Screen wake-lock: <span id="status-text">Inactive</span>
        </div>
    </main>
    <script src="wake-lock.js"></script>
</body>
</html>
```

### 2. CSS Styling (`src/styles.css`)
```css
:root {
    --primary-color: #1a1a2e;
    --text-color: #ffffff;
    --accent-color: #16d;
    --font-size-base: 1rem;
    --font-size-large: 3rem;
}

* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
}

body {
    font-family: system-ui, -apple-system, sans-serif;
    background: var(--primary-color);
    color: var(--text-color);
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
}

.container {
    text-align: center;
    padding: 2rem;
}

.title {
    font-size: 2rem;
    margin-bottom: 2rem;
    opacity: 0.9;
}

.rate-display {
    font-size: var(--font-size-large);
    font-weight: bold;
    display: flex;
    gap: 1rem;
    justify-content: center;
    align-items: baseline;
    margin-bottom: 2rem;
}

.value {
    color: var(--accent-color);
}

.status {
    font-size: 0.875rem;
    opacity: 0.7;
}

@media (max-width: 768px) {
    .rate-display {
        font-size: 2rem;
        flex-direction: column;
        gap: 0.5rem;
    }
}
```

### 3. Wake-Lock JavaScript (`src/wake-lock.js`)
```javascript
class WakeLockManager {
    constructor() {
        this.wakeLock = null;
        this.statusElement = document.getElementById('status-text');
        this.isSupported = 'wakeLock' in navigator;
    }

    async initialize() {
        if (!this.isSupported) {
            this.updateStatus('Not supported');
            console.warn('Wake Lock API not supported');
            return false;
        }

        try {
            await this.requestWakeLock();
            this.setupVisibilityHandler();
            return true;
        } catch (error) {
            console.error('Wake lock initialization failed:', error);
            this.updateStatus('Error');
            return false;
        }
    }

    async requestWakeLock() {
        try {
            this.wakeLock = await navigator.wakeLock.request('screen');
            this.updateStatus('Active');
            console.log('Wake lock activated');
        } catch (error) {
            throw new Error(`Wake lock request failed: ${error.message}`);
        }
    }

    setupVisibilityHandler() {
        document.addEventListener('visibilitychange', async () => {
            if (document.visibilityState === 'visible' && !this.wakeLock) {
                await this.requestWakeLock();
            }
        });
    }

    updateStatus(status) {
        if (this.statusElement) {
            this.statusElement.textContent = status;
        }
    }

    async release() {
        if (this.wakeLock) {
            await this.wakeLock.release();
            this.wakeLock = null;
            this.updateStatus('Released');
        }
    }
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    const manager = new WakeLockManager();
    manager.initialize();
});
```

### 4. Docker Configuration (`docker/Dockerfile`)
```dockerfile
# Multi-stage build for minimal image size
FROM nginx:alpine

# Security: Run as non-root user
RUN adduser -D -H -u 1000 -s /sbin/nologin www-user

# Copy static files
COPY src/ /usr/share/nginx/html/

# nginx configuration with security headers
COPY docker/nginx.conf /etc/nginx/nginx.conf

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:80 || exit 1

# Switch to non-root user
USER www-user

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
```

### 5. nginx Configuration (`docker/nginx.conf`)
```nginx
worker_processes auto;
error_log /var/log/nginx/error.log warn;
pid /tmp/nginx.pid;

events {
    worker_connections 1024;
}

http {
    include /etc/nginx/mime.types;
    default_type application/octet-stream;

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Content-Security-Policy "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline';" always;

    server {
        listen 80;
        server_name localhost;
        root /usr/share/nginx/html;
        index index.html;

        # Compression
        gzip on;
        gzip_types text/plain text/css application/javascript;

        location / {
            try_files $uri $uri/ =404;
        }

        # Cache static assets
        location ~* \.(css|js)$ {
            expires 1h;
            add_header Cache-Control "public, immutable";
        }
    }
}
```

## Testing Requirements (100% Coverage Mandatory)

### Test Types Required (ALL must reach 100%):

1. **Browser Tests** (`tests/browser/`)
   - Playwright tests for Chrome, Firefox, Safari
   - Wake-lock activation verification
   - UI element visibility
   - Responsive design breakpoints

2. **Unit Tests** (`tests/unit/`)
   - WakeLockManager class methods
   - Error handling scenarios
   - Browser API mocking

3. **Integration Tests** (`tests/integration/`)
   - Docker container startup
   - nginx serving files correctly
   - Health check endpoint

4. **Visual Regression Tests** (`tests/visual/`)
   - Screenshot comparisons
   - Multiple viewport sizes
   - Cross-browser rendering

5. **Accessibility Tests** (`tests/a11y/`)
   - WCAG 2.1 AA compliance
   - Screen reader compatibility
   - Keyboard navigation

6. **Performance Tests** (`tests/performance/`)
   - Lighthouse scores (>95)
   - Page load time (<100ms)
   - Resource size limits

7. **Security Tests** (`tests/security/`)
   - Security headers validation
   - CSP policy enforcement
   - XSS protection

8. **E2E Tests** (`tests/e2e/`)
   - Complete user journey
   - Wake-lock persistence
   - Page refresh handling

9. **Contract Tests** (`tests/contract/`)
   - DOM structure validation
   - CSS class presence
   - JavaScript API contracts

10. **Smoke Tests** (`tests/smoke/`)
    - Container runs successfully
    - Page loads without errors
    - Wake-lock API available

11. **Load Tests** (`tests/load/`)
    - Concurrent user handling
    - Memory usage stability
    - CPU usage limits

## File Structure
```
usd-jpy-tracker/
├── PRPs/
│   └── phase-1-foundation.md
├── src/
│   ├── index.html
│   ├── styles.css
│   └── wake-lock.js
├── docker/
│   ├── Dockerfile
│   └── nginx.conf
├── tests/
│   ├── browser/
│   ├── unit/
│   ├── integration/
│   ├── visual/
│   ├── a11y/
│   ├── performance/
│   ├── security/
│   ├── e2e/
│   ├── contract/
│   ├── smoke/
│   └── load/
├── package.json
├── jest.config.js
├── playwright.config.js
└── docker-compose.yml
```

## Parallel Agent Execution Plan

### Phase 1: Core Implementation (8 agents - parallel)
1. **ui-developer-agent**: Create HTML structure
2. **ui-ux-designer**: Implement CSS styling
3. **javascript-pro**: Build WakeLockManager class
4. **devops-infrastructure-agent**: Setup Docker configuration
5. **test-guardian**: Configure test framework
6. **frontend-test-agent**: Write browser tests
7. **backend-test-agent**: Write integration tests
8. **security-scanner**: Validate security headers

### Phase 2: Testing Suite (12 agents - parallel)
1. **test-automator**: Generate unit tests
2. **frontend-test-agent**: E2E test scenarios
3. **ui-visual-validator**: Visual regression tests
4. **performance-engineer**: Performance tests
5. **security-auditor**: Security test suite
6. **test-valid-endpoints**: Contract tests
7. **test-guardian-enforced**: Coverage enforcement
8. **accessibility-tester**: A11y compliance
9. **load-tester**: Load test scenarios
10. **smoke-tester**: Smoke test suite
11. **integration-tester**: Docker tests
12. **test-reporter**: Coverage reports

### Phase 3: Quality Assurance (6 agents - parallel)
1. **code-reviewer**: Code quality review
2. **architect-reviewer**: Architecture validation
3. **documentation-maintainer**: Update docs
4. **deployment-engineer**: CI/CD pipeline
5. **monitoring-agent**: Health checks
6. **release-manager**: Version tagging

## Success Criteria
- [ ] Container builds and runs successfully
- [ ] Page displays "1 USD = 150.25 JPY"
- [ ] Screen stays awake when page is open
- [ ] 100% test coverage across ALL test types
- [ ] All tests passing (0 failures)
- [ ] Lighthouse score >95
- [ ] Page loads in <100ms
- [ ] Security headers present
- [ ] Accessibility compliant (WCAG 2.1 AA)
- [ ] Docker health check passing

## Quality Gates (Enforced by Guardian Agents)
1. **test-guardian**: Blocks without 100% coverage
2. **security-scanner**: Blocks vulnerabilities
3. **performance-monitor**: Blocks slow performance
4. **accessibility-validator**: Blocks a11y issues
5. **code-quality-gate**: Blocks code smells

## Risk Mitigation
- **Wake-Lock API not supported**: Graceful fallback with status message
- **Docker build fails**: Multi-stage build with clear error messages
- **Test coverage <100%**: Guardian agents block progression
- **Performance issues**: Minimal CSS/JS, compression enabled
- **Security vulnerabilities**: CSP headers, XSS protection

## Next Steps After Phase 1
Only after 100% completion and test coverage:
- Phase 2: API integration for live rates
- Phase 3: Basic line graph visualization
- Phase 4: Time range selection
- Phase 5: Statistical overlays (averages, std dev)

---
**REMEMBER**: This Phase 1 is intentionally minimal. Resist scope creep. Everything else is deferred to maximize one-shot success probability.