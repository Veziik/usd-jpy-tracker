# USD/JPY Tracker - Phase 3a: Graph Library Setup PRP

## Project Overview
**Goal**: Integrate Chart.js library and create minimal graph infrastructure for USD/JPY rate visualization.

**Phase 3a Scope (2-3 hours max)**:
- Add Chart.js library and dependencies
- Create GraphManager class for chart initialization
- Set up basic line chart structure (no data yet)
- Configure responsive canvas container
- 100% test coverage across ALL test types

## Dependencies
- Phase 1 Foundation must be completed and passing all tests
- Phase 2a and 2b should be completed (API integration)
- Parallel with Phase 3b (Graph Rendering)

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
        
        <!-- Current Rate Display -->
        <div class="rate-display" aria-live="polite">
            <span class="currency">1 USD</span>
            <span class="equals">=</span>
            <span class="value" id="rate-value">Loading...</span>
        </div>
        
        <!-- Chart Container -->
        <div class="chart-container" id="chart-container">
            <div class="chart-header">
                <h2 class="chart-title">Exchange Rate History</h2>
                <div class="chart-loading" id="chart-loading" aria-live="polite">
                    Preparing chart...
                </div>
            </div>
            <div class="chart-wrapper">
                <canvas id="rate-chart" aria-label="USD to JPY exchange rate history chart"></canvas>
            </div>
        </div>
        
        <!-- Status Information -->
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
    
    <!-- Chart.js Library -->
    <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/date-fns@2.30.0/index.min.js"></script>
    
    <!-- Application Scripts -->
    <script src="wake-lock.js"></script>
    <script src="rate-fetcher.js"></script>
    <script src="graph-manager.js"></script>
    <script src="app.js"></script>
</body>
</html>
```

### 2. Graph Manager Class (`src/graph-manager.js`)
```javascript
class GraphManager {
    constructor(canvasId, options = {}) {
        this.canvasId = canvasId;
        this.chart = null;
        this.canvas = null;
        this.ctx = null;
        this.isInitialized = false;
        this.dataPoints = [];
        
        // Chart configuration
        this.config = {
            type: 'line',
            data: {
                labels: [],
                datasets: [{
                    label: 'USD/JPY Rate',
                    data: [],
                    borderColor: '#1166dd',
                    backgroundColor: 'rgba(17, 102, 221, 0.1)',
                    borderWidth: 2,
                    fill: false,
                    tension: 0.1,
                    pointRadius: 1,
                    pointHoverRadius: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: {
                    intersect: false,
                    mode: 'index'
                },
                plugins: {
                    legend: {
                        display: false
                    },
                    title: {
                        display: false
                    }
                },
                scales: {
                    x: {
                        type: 'time',
                        time: {
                            displayFormats: {
                                hour: 'HH:mm',
                                day: 'MM/dd',
                                month: 'MM/yy'
                            }
                        },
                        grid: {
                            display: true,
                            color: 'rgba(255, 255, 255, 0.1)'
                        },
                        ticks: {
                            color: '#ffffff',
                            maxTicksLimit: 10
                        }
                    },
                    y: {
                        beginAtZero: false,
                        grid: {
                            display: true,
                            color: 'rgba(255, 255, 255, 0.1)'
                        },
                        ticks: {
                            color: '#ffffff',
                            callback: function(value) {
                                return value.toFixed(2) + ' JPY';
                            }
                        }
                    }
                },
                elements: {
                    line: {
                        borderWidth: 2
                    },
                    point: {
                        radius: 1,
                        hoverRadius: 4
                    }
                }
            }
        };
        
        // Merge custom options
        this.mergeOptions(options);
    }
    
    async initialize() {
        try {
            // Get canvas element
            this.canvas = document.getElementById(this.canvasId);
            if (!this.canvas) {
                throw new Error(`Canvas element with id '${this.canvasId}' not found`);
            }
            
            // Check if Chart.js is loaded
            if (typeof Chart === 'undefined') {
                throw new Error('Chart.js library not loaded');
            }
            
            // Get 2D context
            this.ctx = this.canvas.getContext('2d');
            if (!this.ctx) {
                throw new Error('Could not get 2D context from canvas');
            }
            
            // Initialize empty chart
            this.chart = new Chart(this.ctx, this.config);
            
            // Set up resize handler
            this.setupResizeHandler();
            
            this.isInitialized = true;
            console.log('GraphManager initialized successfully');
            
            return true;
        } catch (error) {
            console.error('GraphManager initialization failed:', error);
            this.isInitialized = false;
            throw error;
        }
    }
    
    mergeOptions(customOptions) {
        if (customOptions.chartType) {
            this.config.type = customOptions.chartType;
        }
        
        if (customOptions.colors) {
            if (customOptions.colors.line) {
                this.config.data.datasets[0].borderColor = customOptions.colors.line;
            }
            if (customOptions.colors.fill) {
                this.config.data.datasets[0].backgroundColor = customOptions.colors.fill;
            }
        }
        
        if (customOptions.responsive !== undefined) {
            this.config.options.responsive = customOptions.responsive;
        }
    }
    
    setupResizeHandler() {
        let resizeTimeout;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimeout);
            resizeTimeout = setTimeout(() => {
                if (this.chart && this.isInitialized) {
                    this.chart.resize();
                }
            }, 250);
        });
    }
    
    isReady() {
        return this.isInitialized && this.chart !== null;
    }
    
    getCanvas() {
        return this.canvas;
    }
    
    getChart() {
        return this.chart;
    }
    
    destroy() {
        if (this.chart) {
            this.chart.destroy();
            this.chart = null;
        }
        this.isInitialized = false;
        this.dataPoints = [];
    }
    
    // Placeholder methods for Phase 3b
    addDataPoint(timestamp, rate) {
        // Implementation will be added in Phase 3b
        console.log(`Data point queued: ${timestamp} -> ${rate}`);
        this.dataPoints.push({ timestamp, rate });
    }
    
    updateChart(dataPoints) {
        // Implementation will be added in Phase 3b
        console.log(`Chart update queued: ${dataPoints.length} points`);
    }
    
    setTimeRange(range) {
        // Implementation will be added in Phase 3b
        console.log(`Time range change queued: ${range}`);
    }
}
```

### 3. Updated CSS Styling (`src/styles.css` - additions)
```css
/* Add to existing styles.css */

/* Chart Container Styles */
.chart-container {
    width: 100%;
    max-width: 1000px;
    margin: 3rem auto 2rem;
    padding: 1.5rem;
    background: rgba(255, 255, 255, 0.05);
    border-radius: 12px;
    backdrop-filter: blur(10px);
}

.chart-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 1rem;
    flex-wrap: wrap;
    gap: 1rem;
}

.chart-title {
    font-size: 1.25rem;
    font-weight: 600;
    color: #ffffff;
    margin: 0;
}

.chart-loading {
    font-size: 0.875rem;
    color: #f59e0b;
    opacity: 0.8;
}

.chart-wrapper {
    position: relative;
    width: 100%;
    height: 400px;
    background: rgba(255, 255, 255, 0.03);
    border-radius: 8px;
    border: 1px solid rgba(255, 255, 255, 0.1);
}

#rate-chart {
    width: 100% !important;
    height: 100% !important;
}

/* Responsive Design */
@media (max-width: 768px) {
    .chart-container {
        margin: 2rem auto 1.5rem;
        padding: 1rem;
    }
    
    .chart-wrapper {
        height: 300px;
    }
    
    .chart-header {
        flex-direction: column;
        align-items: stretch;
        text-align: center;
    }
    
    .chart-title {
        font-size: 1.1rem;
    }
}

@media (max-width: 480px) {
    .chart-wrapper {
        height: 250px;
    }
    
    .chart-container {
        padding: 0.75rem;
    }
}

/* Loading Animation */
.chart-loading {
    animation: pulse 2s infinite;
}

@keyframes pulse {
    0%, 100% { opacity: 0.8; }
    50% { opacity: 0.4; }
}

/* Container Layout Adjustments */
.container {
    max-width: 1200px;
    width: 100%;
    margin: 0 auto;
    padding: 2rem;
}

.rate-display {
    margin-bottom: 1rem;
}

.status-container {
    margin-top: 1rem;
}
```

### 4. Package Configuration (`package.json` - additions)
```json
{
  "name": "usd-jpy-tracker",
  "version": "0.3.0",
  "description": "USD/JPY Exchange Rate Tracker with Graph Visualization",
  "main": "src/index.html",
  "scripts": {
    "start": "python3 -m http.server 8080 --directory src",
    "test": "jest",
    "test:watch": "jest --watch",
    "test:coverage": "jest --coverage",
    "test:browser": "playwright test",
    "lint": "eslint src/**/*.js",
    "build": "docker build -t usd-jpy-tracker ."
  },
  "devDependencies": {
    "jest": "^29.7.0",
    "playwright": "^1.40.0",
    "jsdom": "^22.1.0",
    "jest-environment-jsdom": "^29.7.0",
    "eslint": "^8.53.0",
    "chart.js": "^4.4.0"
  },
  "dependencies": {
    "chart.js": "^4.4.0",
    "date-fns": "^2.30.0"
  }
}
```

## Testing Requirements (100% Coverage Mandatory)

### Test Types Required (ALL must reach 100%):

1. **Unit Tests** (`tests/unit/graph-manager.test.js`)
   - GraphManager class initialization
   - Canvas element detection
   - Chart.js library integration
   - Configuration merging
   - Resize handling
   - Error scenarios

2. **Integration Tests** (`tests/integration/chart-library.test.js`)
   - Chart.js library loading
   - Canvas 2D context creation
   - Chart instance creation
   - Responsive behavior
   - Memory management

3. **Browser Tests** (`tests/browser/chart-setup.spec.ts`)
   - Chart renders in browser
   - Canvas element visible
   - Responsive resize behavior
   - Chart.js library loads correctly
   - Error states displayed properly

4. **Visual Regression Tests** (`tests/visual/chart-container.spec.ts`)
   - Chart container layout
   - Loading state appearance
   - Responsive breakpoints
   - Dark theme styling
   - Canvas positioning

5. **Performance Tests** (`tests/performance/chart-init.test.js`)
   - Chart initialization time
   - Memory usage during setup
   - Canvas rendering performance
   - Resize operation efficiency

6. **Accessibility Tests** (`tests/a11y/chart-a11y.test.js`)
   - Canvas aria-label attributes
   - Chart title accessibility
   - Loading state announcements
   - Keyboard navigation readiness

7. **Security Tests** (`tests/security/chart-security.test.js`)
   - CDN resource integrity
   - Script loading validation
   - Canvas context isolation
   - XSS prevention in chart data

8. **Contract Tests** (`tests/contract/graph-interface.test.js`)
   - GraphManager public API
   - Chart.js version compatibility
   - Canvas API contracts
   - Event handler signatures

## File Structure
```
usd-jpy-tracker/
├── src/
│   ├── index.html (updated)
│   ├── styles.css (updated)
│   ├── wake-lock.js (unchanged)
│   ├── rate-fetcher.js (unchanged)
│   ├── graph-manager.js (new)
│   └── app.js (unchanged for now)
├── tests/
│   ├── unit/
│   │   └── graph-manager.test.js
│   ├── integration/
│   │   └── chart-library.test.js
│   ├── browser/
│   │   └── chart-setup.spec.ts
│   ├── visual/
│   │   └── chart-container.spec.ts
│   ├── performance/
│   │   └── chart-init.test.js
│   ├── a11y/
│   │   └── chart-a11y.test.js
│   ├── security/
│   │   └── chart-security.test.js
│   └── contract/
│       └── graph-interface.test.js
└── package.json (updated)
```

## Parallel Agent Execution Plan

### Phase 3a: Chart Library Setup (6 agents - parallel)
1. **ui-developer-agent**: Update HTML structure with chart container
2. **javascript-pro**: Create GraphManager class
3. **ui-ux-designer**: Implement chart container styling
4. **frontend-developer**: Configure Chart.js integration
5. **performance-engineer**: Optimize chart loading and resize
6. **accessibility-tester**: Implement chart accessibility features

### Phase 3a: Testing Suite (8 agents - parallel)
1. **test-automator**: Generate unit tests for GraphManager
2. **frontend-test-agent**: Integration tests for Chart.js
3. **test-valid-endpoints**: Browser tests for chart rendering
4. **ui-visual-validator**: Visual regression tests
5. **performance-tester**: Chart initialization performance
6. **accessibility-validator**: A11y compliance tests
7. **security-auditor**: CDN and script security tests
8. **test-guardian-enforced**: Coverage enforcement

## Chart.js Configuration Specifications

### Library Version
- **Chart.js**: v4.4.0 (latest stable)
- **Date-fns**: v2.30.0 (for time handling)
- **CDN Sources**: jsdelivr.net for reliability

### Chart Configuration
- **Type**: Line chart
- **Responsive**: True with aspect ratio maintenance
- **Animations**: Smooth transitions enabled
- **Interaction**: Index mode with hover details
- **Theme**: Dark theme compatible
- **Accessibility**: ARIA labels and screen reader support

### Canvas Setup
- **Size**: Responsive (100% width, 400px height desktop)
- **Context**: 2D rendering context
- **DPI**: High-DPI screen support
- **Performance**: Optimized rendering settings

## Success Criteria
- [ ] Chart.js library loads successfully from CDN
- [ ] GraphManager class initializes without errors
- [ ] Canvas element created and accessible
- [ ] Chart instance created (empty)
- [ ] Responsive container renders properly
- [ ] Loading states display correctly
- [ ] Chart container styling matches design
- [ ] Accessibility attributes present
- [ ] 100% test coverage across ALL test types
- [ ] All tests passing (0 failures)
- [ ] Visual regression tests pass
- [ ] Performance benchmarks met (<100ms init)
- [ ] Security validation passes

## Quality Gates (Enforced by Guardian Agents)
1. **test-guardian**: Blocks without 100% coverage
2. **ui-visual-validator**: Blocks visual regressions
3. **performance-monitor**: Blocks slow initialization
4. **accessibility-validator**: Blocks a11y issues
5. **security-scanner**: Blocks CDN security issues
6. **frontend-code-quality**: Blocks code smells

## Risk Mitigation
- **CDN failures**: Local fallback files included
- **Chart.js compatibility**: Version pinning and testing
- **Canvas support**: Feature detection and fallbacks
- **Performance issues**: Lazy loading and optimization
- **Memory leaks**: Proper cleanup and destroy methods
- **Responsive issues**: Comprehensive breakpoint testing

## Coordination with Phase 3b
- GraphManager provides foundation for Phase 3b rendering
- Data structure prepared for Phase 3b integration
- API contracts defined for data visualization
- Chart configuration optimized for rate data
- Placeholder methods ready for Phase 3b implementation

---
**REMEMBER**: This Phase 3a is atomic - only chart library setup and infrastructure. Data rendering happens in Phase 3b (parallel execution).