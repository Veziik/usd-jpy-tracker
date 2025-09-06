# USD/JPY Tracker - Phase 2b: Frontend API Integration PRP

## Git Worktree
**Location**: `/home/daniel/phase-2b/`
**Branch**: `phase-2b-frontend-integration`
**Command**: `cd /home/daniel/phase-2b`

## Project Overview
**Goal**: Update Phase 1 frontend to consume live USD/JPY rates from Phase 2a API service.

**Phase 2b Scope (2-3 hours max)**:
- Replace hardcoded rate with API call to localhost:8001
- Add loading states and error handling
- Maintain wake-lock functionality
- Auto-refresh every 30 seconds
- 100% test coverage across ALL test types

## Dependencies
- Phase 1 Foundation must be completed and passing all tests
- Parallel with Phase 2a (Backend API Service)
- API contract from Phase 2a must be defined

## Technical Specifications

### 1. Updated HTML Structure (`src/index.html`)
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
            <span class="value" id="rate-value">Loading...</span>
        </div>
        <div class="status-container">
            <div class="api-status" id="api-status" aria-live="polite">
                Status: <span id="api-status-text">Connecting...</span>
            </div>
            <div class="last-update" id="last-update" aria-live="polite">
                Last updated: <span id="update-time">Never</span>
            </div>
            <div class="wake-lock-status" id="wake-lock-status" aria-live="polite">
                Screen wake-lock: <span id="wake-status-text">Inactive</span>
            </div>
        </div>
    </main>
    <script src="wake-lock.js"></script>
    <script src="rate-fetcher.js"></script>
    <script src="app.js"></script>
</body>
</html>
```

### 2. Rate Fetcher Module (`src/rate-fetcher.js`)
```javascript
class RateFetcher {
    constructor(apiUrl = 'http://localhost:8001') {
        this.apiUrl = apiUrl;
        this.endpoint = '/api/rates/usd-jpy';
        this.refreshInterval = 30000; // 30 seconds
        this.timeoutMs = 5000; // 5 second timeout
        this.intervalId = null;
        this.lastSuccessfulFetch = null;
    }

    async fetchRate() {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.timeoutMs);

        try {
            const response = await fetch(`${this.apiUrl}${this.endpoint}`, {
                method: 'GET',
                headers: {
                    'Accept': 'application/json',
                    'Content-Type': 'application/json'
                },
                signal: controller.signal
            });

            clearTimeout(timeoutId);

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();
            
            if (!data.success || typeof data.rate !== 'number') {
                throw new Error('Invalid API response format');
            }

            this.lastSuccessfulFetch = new Date();
            return {
                rate: data.rate,
                timestamp: data.timestamp,
                source: data.source
            };
        } catch (error) {
            clearTimeout(timeoutId);
            
            if (error.name === 'AbortError') {
                throw new Error('Request timeout - API server not responding');
            }
            
            if (error.message.includes('Failed to fetch')) {
                throw new Error('Cannot connect to API server');
            }
            
            throw error;
        }
    }

    startAutoRefresh(onSuccess, onError) {
        // Initial fetch
        this.fetchRate()
            .then(onSuccess)
            .catch(onError);

        // Set up interval for subsequent fetches
        this.intervalId = setInterval(() => {
            this.fetchRate()
                .then(onSuccess)
                .catch(onError);
        }, this.refreshInterval);
    }

    stopAutoRefresh() {
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
        }
    }

    getLastFetchTime() {
        return this.lastSuccessfulFetch;
    }
}
```

### 3. Main Application Logic (`src/app.js`)
```javascript
class USDJPYApp {
    constructor() {
        this.rateFetcher = new RateFetcher();
        this.wakeLockManager = new WakeLockManager();
        this.elements = {
            rateValue: document.getElementById('rate-value'),
            apiStatus: document.getElementById('api-status-text'),
            updateTime: document.getElementById('update-time'),
            wakeStatus: document.getElementById('wake-status-text')
        };
        this.retryCount = 0;
        this.maxRetries = 3;
    }

    async initialize() {
        try {
            // Initialize wake lock
            await this.wakeLockManager.initialize();
            
            // Start rate fetching
            this.startRateFetching();
            
            // Handle page visibility changes
            this.setupVisibilityHandler();
            
            console.log('USD/JPY App initialized successfully');
        } catch (error) {
            console.error('App initialization failed:', error);
            this.updateApiStatus('Initialization failed', 'error');
        }
    }

    startRateFetching() {
        this.rateFetcher.startAutoRefresh(
            (data) => this.handleRateSuccess(data),
            (error) => this.handleRateError(error)
        );
    }

    handleRateSuccess(data) {
        this.retryCount = 0; // Reset retry count on success
        
        // Update rate display
        this.elements.rateValue.textContent = `${data.rate.toFixed(2)} JPY`;
        
        // Update status
        this.updateApiStatus('Connected', 'success');
        
        // Update timestamp
        const updateTime = new Date(data.timestamp);
        this.elements.updateTime.textContent = this.formatTime(updateTime);
        
        console.log(`Rate updated: 1 USD = ${data.rate} JPY`);
    }

    handleRateError(error) {
        console.error('Rate fetch error:', error.message);
        
        this.retryCount++;
        
        if (this.retryCount <= this.maxRetries) {
            this.updateApiStatus(`Retrying... (${this.retryCount}/${this.maxRetries})`, 'warning');
        } else {
            this.updateApiStatus('Connection failed', 'error');
            this.elements.rateValue.textContent = 'Unavailable';
        }
    }

    updateApiStatus(message, type) {
        this.elements.apiStatus.textContent = message;
        this.elements.apiStatus.className = `status-${type}`;
    }

    formatTime(date) {
        return date.toLocaleTimeString('en-US', {
            hour12: false,
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
    }

    setupVisibilityHandler() {
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') {
                // Restart fetching when page becomes visible
                this.rateFetcher.stopAutoRefresh();
                this.startRateFetching();
            } else {
                // Stop fetching when page is hidden
                this.rateFetcher.stopAutoRefresh();
            }
        });
    }

    destroy() {
        this.rateFetcher.stopAutoRefresh();
        this.wakeLockManager.release();
    }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.usdJpyApp = new USDJPYApp();
    window.usdJpyApp.initialize();
});

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
    if (window.usdJpyApp) {
        window.usdJpyApp.destroy();
    }
});
```

### 4. Updated CSS Styling (`src/styles.css` - additions)
```css
/* Add to existing styles.css */

.status-container {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    margin-top: 2rem;
    font-size: 0.875rem;
    opacity: 0.8;
}

.api-status, .last-update, .wake-lock-status {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 0.5rem;
}

.status-success {
    color: #10b981;
}

.status-warning {
    color: #f59e0b;
}

.status-error {
    color: #ef4444;
}

.rate-display .value {
    transition: color 0.3s ease;
}

.rate-display .value:not(.loading) {
    color: var(--accent-color);
}

.rate-display .loading {
    color: #f59e0b;
    animation: pulse 2s infinite;
}

@keyframes pulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.5; }
}

@media (max-width: 768px) {
    .status-container {
        font-size: 0.75rem;
        gap: 0.25rem;
    }
    
    .api-status, .last-update, .wake-lock-status {
        flex-direction: column;
        gap: 0.25rem;
    }
}
```

## Testing Requirements (100% Coverage Mandatory)

### Test Types Required (ALL must reach 100%):

1. **Unit Tests** (`tests/unit/rate-fetcher.test.js`)
   - RateFetcher class methods
   - API response parsing
   - Error handling scenarios
   - Timeout behavior
   - Auto-refresh functionality

2. **Unit Tests** (`tests/unit/app.test.js`)
   - USDJPYApp class methods
   - DOM element updates
   - Status message handling
   - Visibility change handling

3. **Integration Tests** (`tests/integration/frontend-api.test.js`)
   - API integration with mock server
   - Rate display updates
   - Error state handling
   - Auto-refresh cycles

4. **Browser Tests** (`tests/browser/rate-integration.spec.ts`)
   - Live rate fetching in browser
   - UI updates after API calls
   - Loading states
   - Error message display
   - Auto-refresh behavior

5. **E2E Tests** (`tests/e2e/full-flow.test.js`)
   - Complete user journey with API
   - Page refresh handling
   - Network failure recovery
   - Wake-lock + rate fetching

6. **Visual Regression Tests** (`tests/visual/api-states.spec.ts`)
   - Loading state appearance
   - Success state display
   - Error state styling
   - Status message positioning

7. **Performance Tests** (`tests/performance/frontend-api.test.js`)
   - API call performance
   - DOM update efficiency
   - Memory usage during auto-refresh
   - Network request optimization

8. **Contract Tests** (`tests/contract/api-integration.test.js`)
   - API response format validation
   - Error response handling
   - Timeout behavior verification
   - Rate format validation

## File Structure
```
usd-jpy-tracker/
├── src/
│   ├── index.html (updated)
│   ├── styles.css (updated)
│   ├── wake-lock.js (unchanged)
│   ├── rate-fetcher.js (new)
│   └── app.js (new)
├── tests/
│   ├── unit/
│   │   ├── rate-fetcher.test.js
│   │   └── app.test.js
│   ├── integration/
│   │   └── frontend-api.test.js
│   ├── browser/
│   │   └── rate-integration.spec.ts
│   ├── e2e/
│   │   └── full-flow.test.js
│   ├── visual/
│   │   └── api-states.spec.ts
│   ├── performance/
│   │   └── frontend-api.test.js
│   └── contract/
│       └── api-integration.test.js
└── package.json (updated)
```

## Parallel Agent Execution Plan

### Phase 2b: Frontend Integration (6 agents - parallel)
1. **ui-developer-agent**: Update HTML structure
2. **javascript-pro**: Create RateFetcher class
3. **frontend-developer**: Build USDJPYApp class
4. **ui-ux-designer**: Update CSS for status states
5. **frontend-test-agent**: Write comprehensive test suite
6. **ui-visual-validator**: Create visual regression tests

### Phase 2b: Testing Suite (8 agents - parallel)
1. **test-automator**: Generate unit tests
2. **frontend-test-agent**: Integration tests
3. **test-valid-endpoints**: Browser tests
4. **performance-tester**: Performance tests
5. **test-guardian**: E2E test scenarios
6. **ui-visual-validator**: Visual regression tests
7. **api-contract-tester**: Contract tests
8. **test-guardian-enforced**: Coverage enforcement

## API Integration Specifications

### Expected API Responses
**Success Response**:
```javascript
{
  success: true,
  rate: 150.25,
  timestamp: "2024-01-15T10:30:00.000Z",
  source: "exchangerate-api.com"
}
```

**Error Handling**:
- Network failures: "Cannot connect to API server"
- Timeouts: "Request timeout - API server not responding"
- HTTP errors: "HTTP 500: Internal Server Error"
- Invalid data: "Invalid API response format"

### Auto-Refresh Behavior
- Fetch immediately on page load
- Refresh every 30 seconds
- Stop when page hidden, restart when visible
- Retry up to 3 times on failure
- Display appropriate status messages

## Success Criteria
- [ ] Page loads and displays "Loading..." initially
- [ ] API call successfully fetches live rate
- [ ] Rate display updates with real data
- [ ] Auto-refresh works every 30 seconds
- [ ] Error states handled gracefully
- [ ] Loading states visible during fetch
- [ ] Status messages accurate and helpful
- [ ] Wake-lock functionality preserved
- [ ] 100% test coverage across ALL test types
- [ ] All tests passing (0 failures)
- [ ] Visual regression tests pass
- [ ] Performance benchmarks met
- [ ] Page visibility handling works

## Quality Gates (Enforced by Guardian Agents)
1. **test-guardian**: Blocks without 100% coverage
2. **ui-visual-validator**: Blocks visual regressions
3. **performance-monitor**: Blocks slow UI updates
4. **frontend-code-quality**: Blocks code smells
5. **api-contract-validator**: Blocks API integration issues

## Risk Mitigation
- **API server unavailable**: Clear error messages, retry logic
- **Network failures**: Timeout handling, graceful degradation
- **Invalid API responses**: Response validation, fallback states
- **Performance issues**: Efficient DOM updates, request debouncing
- **Memory leaks**: Proper cleanup on page unload
- **Wake-lock conflicts**: Independent initialization

## Coordination with Phase 2a
- Uses API contract defined in Phase 2a
- CORS headers configured in Phase 2a backend
- Error response formats match Phase 2a specification
- Timeout values compatible with Phase 2a settings
- Health check endpoint available for testing

---
**REMEMBER**: This Phase 2b is atomic - only frontend API integration. Backend service is handled in Phase 2a (parallel execution).