# USD/JPY Tracker - Phase 4a: Time Range Selector UI PRP

## Project Overview
**Goal**: Add UI components for selecting different time ranges (1 day, 1 week, 1 month, 3 months, 6 months, 1 year) for chart visualization.

**Phase 4a Scope (2-3 hours max)**:
- Create time range selector button group
- Implement active state management
- Add responsive design for mobile devices
- Create accessibility features for screen readers
- 100% test coverage across ALL test types

## Dependencies
- Phase 1 Foundation must be completed and passing all tests
- Phase 2a (Backend API) and 2b (Frontend Integration) must be completed
- Phase 3a (Graph Library Setup) and 3b (Graph Rendering) must be completed
- Parallel with Phase 4b (Data Filtering Logic)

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
            
            <!-- Time Range Selector -->
            <div class="time-range-selector" role="tablist" aria-label="Select time range for chart">
                <button 
                    class="time-range-btn" 
                    data-range="1d" 
                    role="tab" 
                    aria-selected="false"
                    aria-controls="rate-chart"
                    tabindex="-1"
                >
                    <span class="btn-text">1D</span>
                    <span class="btn-label">1 Day</span>
                </button>
                <button 
                    class="time-range-btn" 
                    data-range="1w" 
                    role="tab" 
                    aria-selected="false"
                    aria-controls="rate-chart"
                    tabindex="-1"
                >
                    <span class="btn-text">1W</span>
                    <span class="btn-label">1 Week</span>
                </button>
                <button 
                    class="time-range-btn active" 
                    data-range="1m" 
                    role="tab" 
                    aria-selected="true"
                    aria-controls="rate-chart"
                    tabindex="0"
                >
                    <span class="btn-text">1M</span>
                    <span class="btn-label">1 Month</span>
                </button>
                <button 
                    class="time-range-btn" 
                    data-range="3m" 
                    role="tab" 
                    aria-selected="false"
                    aria-controls="rate-chart"
                    tabindex="-1"
                >
                    <span class="btn-text">3M</span>
                    <span class="btn-label">3 Months</span>
                </button>
                <button 
                    class="time-range-btn" 
                    data-range="6m" 
                    role="tab" 
                    aria-selected="false"
                    aria-controls="rate-chart"
                    tabindex="-1"
                >
                    <span class="btn-text">6M</span>
                    <span class="btn-label">6 Months</span>
                </button>
                <button 
                    class="time-range-btn" 
                    data-range="1y" 
                    role="tab" 
                    aria-selected="false"
                    aria-controls="rate-chart"
                    tabindex="-1"
                >
                    <span class="btn-text">1Y</span>
                    <span class="btn-label">1 Year</span>
                </button>
            </div>
            
            <div class="chart-wrapper">
                <canvas id="rate-chart" aria-label="USD to JPY exchange rate history chart"></canvas>
            </div>
            
            <!-- Chart Statistics -->
            <div class="chart-stats" id="chart-stats">
                <div class="data-point-count">
                    <span class="live-indicator"></span>
                    <span>Data Points: 0</span>
                </div>
                <div class="time-range-info">
                    <span>Range: No data</span>
                </div>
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
    <script src="time-range-selector.js"></script>
    <script src="chart-stats.js"></script>
    <script src="app.js"></script>
</body>
</html>
```

### 2. Time Range Selector Component (`src/time-range-selector.js`)
```javascript
class TimeRangeSelector {
    constructor(containerId, options = {}) {
        this.container = document.getElementById(containerId) || 
                        document.querySelector('.time-range-selector');
        this.buttons = [];
        this.activeRange = '1m'; // Default to 1 month
        this.onRangeChange = options.onRangeChange || (() => {});
        this.disabled = false;
        
        // Time range configurations
        this.ranges = {
            '1d': { label: '1 Day', duration: 24 * 60 * 60 * 1000 },
            '1w': { label: '1 Week', duration: 7 * 24 * 60 * 60 * 1000 },
            '1m': { label: '1 Month', duration: 30 * 24 * 60 * 60 * 1000 },
            '3m': { label: '3 Months', duration: 90 * 24 * 60 * 60 * 1000 },
            '6m': { label: '6 Months', duration: 180 * 24 * 60 * 60 * 1000 },
            '1y': { label: '1 Year', duration: 365 * 24 * 60 * 60 * 1000 }
        };
        
        this.initialize();
    }
    
    initialize() {
        if (!this.container) {
            console.error('TimeRangeSelector: Container not found');
            return false;
        }
        
        this.buttons = Array.from(this.container.querySelectorAll('.time-range-btn'));
        
        if (this.buttons.length === 0) {
            console.error('TimeRangeSelector: No buttons found');
            return false;
        }
        
        this.setupEventListeners();
        this.setupKeyboardNavigation();
        this.updateActiveState();
        
        console.log('TimeRangeSelector initialized with', this.buttons.length, 'buttons');
        return true;
    }
    
    setupEventListeners() {
        this.buttons.forEach(button => {
            // Click events
            button.addEventListener('click', (e) => {
                if (!this.disabled) {
                    this.selectRange(e.target.closest('.time-range-btn').dataset.range);
                }
            });
            
            // Hover effects
            button.addEventListener('mouseenter', () => {
                if (!this.disabled) {
                    button.classList.add('hover');
                }
            });
            
            button.addEventListener('mouseleave', () => {
                button.classList.remove('hover');
            });
            
            // Focus events
            button.addEventListener('focus', () => {
                button.classList.add('focused');
            });
            
            button.addEventListener('blur', () => {
                button.classList.remove('focused');
            });
        });
    }
    
    setupKeyboardNavigation() {
        this.container.addEventListener('keydown', (e) => {
            if (this.disabled) return;
            
            const currentIndex = this.getCurrentButtonIndex();
            let newIndex;
            
            switch (e.key) {
                case 'ArrowLeft':
                case 'ArrowUp':
                    e.preventDefault();
                    newIndex = currentIndex > 0 ? currentIndex - 1 : this.buttons.length - 1;
                    this.focusButton(newIndex);
                    break;
                    
                case 'ArrowRight':
                case 'ArrowDown':
                    e.preventDefault();
                    newIndex = currentIndex < this.buttons.length - 1 ? currentIndex + 1 : 0;
                    this.focusButton(newIndex);
                    break;
                    
                case 'Enter':
                case ' ':
                    e.preventDefault();
                    const focusedButton = document.activeElement;
                    if (focusedButton && focusedButton.classList.contains('time-range-btn')) {
                        this.selectRange(focusedButton.dataset.range);
                    }
                    break;
                    
                case 'Home':
                    e.preventDefault();
                    this.focusButton(0);
                    break;
                    
                case 'End':
                    e.preventDefault();
                    this.focusButton(this.buttons.length - 1);
                    break;
            }
        });
    }
    
    getCurrentButtonIndex() {
        const activeElement = document.activeElement;
        return this.buttons.findIndex(button => button === activeElement);
    }
    
    focusButton(index) {
        if (index >= 0 && index < this.buttons.length) {
            // Update tabindex
            this.buttons.forEach((btn, i) => {
                btn.tabIndex = i === index ? 0 : -1;
            });
            
            this.buttons[index].focus();
        }
    }
    
    selectRange(range) {
        if (!this.ranges[range] || range === this.activeRange) {
            return;
        }
        
        const previousRange = this.activeRange;
        this.activeRange = range;
        
        this.updateActiveState();
        
        // Trigger callback
        try {
            this.onRangeChange(range, previousRange, this.ranges[range]);
            console.log(`Time range changed: ${previousRange} -> ${range}`);
        } catch (error) {
            console.error('Error in range change callback:', error);
        }
    }
    
    updateActiveState() {
        this.buttons.forEach(button => {
            const isActive = button.dataset.range === this.activeRange;
            
            button.classList.toggle('active', isActive);
            button.setAttribute('aria-selected', isActive);
            
            if (isActive) {
                button.tabIndex = 0;
            } else {
                button.tabIndex = -1;
            }
        });
    }
    
    getActiveRange() {
        return this.activeRange;
    }
    
    getRangeConfig(range) {
        return this.ranges[range] || null;
    }
    
    getAllRanges() {
        return { ...this.ranges };
    }
    
    setDisabled(disabled) {
        this.disabled = disabled;
        this.buttons.forEach(button => {
            button.disabled = disabled;
            button.setAttribute('aria-disabled', disabled);
        });
        
        if (disabled) {
            this.container.classList.add('disabled');
        } else {
            this.container.classList.remove('disabled');
        }
    }
    
    destroy() {
        this.buttons.forEach(button => {
            button.removeEventListener('click', this.selectRange);
        });
        this.buttons = [];
        this.onRangeChange = () => {};
    }
}
```

### 3. Updated CSS Styling (`src/styles.css` - additions)
```css
/* Add to existing styles.css */

/* Time Range Selector Styles */
.time-range-selector {
    display: flex;
    gap: 0.5rem;
    margin-bottom: 1.5rem;
    padding: 0.75rem;
    background: rgba(255, 255, 255, 0.05);
    border-radius: 8px;
    border: 1px solid rgba(255, 255, 255, 0.1);
    flex-wrap: wrap;
    justify-content: center;
}

.time-range-btn {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.25rem;
    padding: 0.75rem 1rem;
    background: rgba(255, 255, 255, 0.03);
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 6px;
    color: rgba(255, 255, 255, 0.7);
    cursor: pointer;
    transition: all 0.2s ease;
    font-family: inherit;
    font-size: 0.875rem;
    position: relative;
    overflow: hidden;
    min-width: 60px;
}

.time-range-btn:hover,
.time-range-btn.hover {
    background: rgba(255, 255, 255, 0.08);
    border-color: rgba(17, 102, 221, 0.3);
    color: rgba(255, 255, 255, 0.9);
    transform: translateY(-1px);
}

.time-range-btn:focus,
.time-range-btn.focused {
    outline: 2px solid #1166dd;
    outline-offset: 2px;
}

.time-range-btn.active {
    background: #1166dd;
    border-color: #1166dd;
    color: #ffffff;
    box-shadow: 0 2px 8px rgba(17, 102, 221, 0.3);
}

.time-range-btn.active:hover {
    background: #0d52c4;
    transform: none;
}

.time-range-btn:active {
    transform: translateY(0);
    box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.1);
}

.btn-text {
    font-size: 1rem;
    font-weight: 600;
    line-height: 1;
}

.btn-label {
    font-size: 0.625rem;
    opacity: 0.8;
    line-height: 1;
    white-space: nowrap;
}

.time-range-btn.active .btn-label {
    opacity: 1;
}

/* Disabled State */
.time-range-selector.disabled {
    opacity: 0.5;
    pointer-events: none;
}

.time-range-btn:disabled {
    cursor: not-allowed;
    opacity: 0.5;
}

/* Loading Animation for Buttons */
.time-range-btn.loading {
    position: relative;
    color: transparent;
}

.time-range-btn.loading::after {
    content: '';
    position: absolute;
    top: 50%;
    left: 50%;
    width: 16px;
    height: 16px;
    margin: -8px 0 0 -8px;
    border: 2px solid rgba(255, 255, 255, 0.3);
    border-radius: 50%;
    border-top-color: #ffffff;
    animation: spin 0.8s linear infinite;
}

@keyframes spin {
    to { transform: rotate(360deg); }
}

/* Responsive Design */
@media (max-width: 768px) {
    .time-range-selector {
        gap: 0.25rem;
        padding: 0.5rem;
    }
    
    .time-range-btn {
        padding: 0.5rem 0.75rem;
        min-width: 50px;
    }
    
    .btn-text {
        font-size: 0.875rem;
    }
    
    .btn-label {
        font-size: 0.55rem;
    }
}

@media (max-width: 480px) {
    .time-range-selector {
        gap: 0.125rem;
        padding: 0.375rem;
    }
    
    .time-range-btn {
        padding: 0.375rem 0.5rem;
        min-width: 45px;
    }
    
    .btn-text {
        font-size: 0.75rem;
    }
    
    .btn-label {
        font-size: 0.5rem;
    }
}

/* High Contrast Mode Support */
@media (prefers-contrast: high) {
    .time-range-btn {
        border-width: 2px;
    }
    
    .time-range-btn.active {
        border-color: #ffffff;
    }
}

/* Reduced Motion Support */
@media (prefers-reduced-motion: reduce) {
    .time-range-btn {
        transition: none;
    }
    
    .time-range-btn:hover {
        transform: none;
    }
    
    .time-range-btn.loading::after {
        animation: none;
    }
}

/* Print Styles */
@media print {
    .time-range-selector {
        display: none;
    }
}
```

## Testing Requirements (100% Coverage Mandatory)

### Test Types Required (ALL must reach 100%):

1. **Unit Tests** (`tests/unit/time-range-selector.test.js`)
   - TimeRangeSelector class initialization
   - Button click handling
   - Range selection logic
   - Active state management
   - Keyboard navigation
   - Accessibility attributes
   - Event callbacks
   - Disabled state handling

2. **Browser Tests** (`tests/browser/time-range-ui.spec.ts`)
   - Button rendering in browser
   - Click interactions
   - Hover effects
   - Focus management
   - Keyboard navigation (arrows, Enter, Space)
   - Active state visual feedback
   - Responsive behavior

3. **Accessibility Tests** (`tests/a11y/time-range-a11y.test.js`)
   - ARIA role and attributes
   - Keyboard navigation compliance
   - Screen reader compatibility
   - Focus management
   - High contrast support
   - Reduced motion support

4. **Visual Regression Tests** (`tests/visual/time-range-selector.spec.ts`)
   - Default appearance
   - Active state styling
   - Hover effects
   - Focus indicators
   - Disabled state
   - Mobile responsive layout
   - Loading state animation

5. **Integration Tests** (`tests/integration/time-range-integration.test.js`)
   - Integration with chart container
   - Event callback execution
   - State synchronization
   - Error handling
   - Performance under rapid clicks

6. **Performance Tests** (`tests/performance/time-range-performance.test.js`)
   - Button click response time
   - Rendering performance
   - Memory usage
   - Animation performance
   - Event handler efficiency

7. **Security Tests** (`tests/security/time-range-security.test.js`)
   - XSS prevention in button content
   - Event handler isolation
   - Input validation
   - DOM manipulation safety

8. **E2E Tests** (`tests/e2e/time-range-workflow.test.js`)
   - Complete user interaction flow
   - Range selection workflows
   - Keyboard-only navigation
   - Mobile touch interactions

## File Structure
```
usd-jpy-tracker/
├── src/
│   ├── index.html (updated)
│   ├── styles.css (updated)
│   ├── wake-lock.js (unchanged)
│   ├── rate-fetcher.js (unchanged)
│   ├── graph-manager.js (unchanged)
│   ├── time-range-selector.js (new)
│   ├── chart-stats.js (unchanged)
│   └── app.js (will be updated in Phase 4b)
├── tests/
│   ├── unit/
│   │   └── time-range-selector.test.js
│   ├── browser/
│   │   └── time-range-ui.spec.ts
│   ├── a11y/
│   │   └── time-range-a11y.test.js
│   ├── visual/
│   │   └── time-range-selector.spec.ts
│   ├── integration/
│   │   └── time-range-integration.test.js
│   ├── performance/
│   │   └── time-range-performance.test.js
│   ├── security/
│   │   └── time-range-security.test.js
│   └── e2e/
│       └── time-range-workflow.test.js
└── package.json (unchanged)
```

## Parallel Agent Execution Plan

### Phase 4a: Time Range UI Implementation (6 agents - parallel)
1. **ui-developer-agent**: Update HTML with time range selector
2. **javascript-pro**: Create TimeRangeSelector class
3. **ui-ux-designer**: Implement responsive button styling
4. **accessibility-tester**: Add ARIA attributes and keyboard navigation
5. **frontend-developer**: Integrate selector with existing layout
6. **ui-visual-validator**: Create visual states and animations

### Phase 4a: Testing Suite (8 agents - parallel)
1. **test-automator**: Generate unit tests for selector component
2. **frontend-test-agent**: Browser interaction tests
3. **accessibility-validator**: A11y compliance tests
4. **ui-visual-validator**: Visual regression tests
5. **test-valid-endpoints**: Integration tests
6. **performance-tester**: UI performance tests
7. **security-auditor**: Security tests
8. **test-guardian-enforced**: Coverage enforcement

## Time Range Configuration

### Available Ranges
- **1D**: 1 Day (24 hours)
- **1W**: 1 Week (7 days)
- **1M**: 1 Month (30 days) - Default
- **3M**: 3 Months (90 days)
- **6M**: 6 Months (180 days)
- **1Y**: 1 Year (365 days)

### Default Behavior
- Default selection: 1 Month
- Callback triggered on range change
- Active state persistence
- Keyboard navigation support

### Accessibility Features
- ARIA tablist pattern
- Keyboard navigation (arrows, Enter, Space, Home, End)
- Focus management
- Screen reader announcements
- High contrast support
- Reduced motion support

## Success Criteria
- [ ] Time range selector renders with 6 buttons
- [ ] Default selection is "1M" (1 Month)
- [ ] Click interactions work for all buttons
- [ ] Active state visual feedback displays correctly
- [ ] Keyboard navigation works (arrow keys, Enter, Space)
- [ ] Hover effects display properly
- [ ] Responsive design works on mobile devices
- [ ] ARIA attributes present and correct
- [ ] Screen reader compatibility verified
- [ ] Disabled state functionality works
- [ ] 100% test coverage across ALL test types
- [ ] All tests passing (0 failures)
- [ ] Visual regression tests pass
- [ ] Performance benchmarks met
- [ ] Accessibility compliance verified

## Quality Gates (Enforced by Guardian Agents)
1. **test-guardian**: Blocks without 100% coverage
2. **accessibility-validator**: Blocks a11y violations
3. **ui-visual-validator**: Blocks visual regressions
4. **performance-monitor**: Blocks slow UI interactions
5. **frontend-code-quality**: Blocks code smells
6. **security-scanner**: Blocks XSS vulnerabilities

## Risk Mitigation
- **Browser compatibility**: Feature detection and fallbacks
- **Accessibility issues**: Comprehensive ARIA implementation
- **Performance problems**: Efficient event handling
- **Mobile usability**: Responsive design and touch optimization
- **Keyboard navigation**: Full keyboard support implementation
- **Memory leaks**: Proper event cleanup on destroy

## Coordination with Phase 4b
- Provides UI foundation for Phase 4b data filtering
- Callback interface ready for data filtering logic
- Active range state available for filtering implementation
- Event handling prepared for chart data updates
- Integration points defined for seamless Phase 4b connection

---
**REMEMBER**: This Phase 4a is atomic - only UI components for time range selection. Data filtering logic is handled in Phase 4b (parallel execution).