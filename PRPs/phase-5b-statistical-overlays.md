# USD/JPY Tracker - Phase 5b: Statistical Overlay Rendering PRP

## Project Overview
**Goal**: Implement visual rendering of statistical overlays on the chart, including 30-day moving average line and ±1 standard deviation bands.

**Phase 5b Scope (3-4 hours max)**:
- Add statistical overlay datasets to Chart.js configuration
- Implement visual styling for moving average line and standard deviation bands
- Create toggle controls for showing/hiding statistical overlays
- Add legend and tooltip integration for statistical data
- 100% test coverage across ALL test types

## Dependencies
- Phase 1 Foundation must be completed and passing all tests
- Phase 2a (Backend API) and 2b (Frontend Integration) must be completed
- Phase 3a (Graph Library Setup) and 3b (Graph Rendering) must be completed
- Phase 4a (Time Range UI) and 4b (Data Filtering) must be completed
- Phase 5a (Statistical Calculations) must be completed
- Parallel with Phase 5a (Statistical Calculations)

## Technical Specifications

### 1. Enhanced Graph Manager Chart Configuration (`src/graph-manager.js` - updates)
```javascript
// Update existing GraphManager class configuration

class GraphManager {
    constructor(canvasId, options = {}) {
        // ... existing constructor code ...
        
        // Update chart configuration to include statistical datasets
        this.config.data.datasets = [
            // Main rate data (existing)
            {
                label: 'USD/JPY Rate',
                data: [],
                borderColor: '#1166dd',
                backgroundColor: 'rgba(17, 102, 221, 0.1)',
                borderWidth: 2,
                fill: false,
                tension: 0.1,
                pointRadius: 1,
                pointHoverRadius: 4,
                order: 1
            },
            // 30-day moving average
            {
                label: '30-Day Moving Average',
                data: [],
                borderColor: '#ff6b35',
                backgroundColor: 'transparent',
                borderWidth: 2,
                fill: false,
                tension: 0.2,
                pointRadius: 0,
                pointHoverRadius: 3,
                borderDash: [5, 5],
                order: 2,
                hidden: false
            },
            // Upper standard deviation band
            {
                label: '+1 Standard Deviation',
                data: [],
                borderColor: 'rgba(255, 107, 53, 0.3)',
                backgroundColor: 'rgba(255, 107, 53, 0.1)',
                borderWidth: 1,
                fill: '+1',
                tension: 0.2,
                pointRadius: 0,
                pointHoverRadius: 0,
                order: 3,
                hidden: false
            },
            // Lower standard deviation band
            {
                label: '-1 Standard Deviation',
                data: [],
                borderColor: 'rgba(255, 107, 53, 0.3)',
                backgroundColor: 'rgba(255, 107, 53, 0.1)',
                borderWidth: 1,
                fill: false,
                tension: 0.2,
                pointRadius: 0,
                pointHoverRadius: 0,
                order: 4,
                hidden: false
            }
        ];
        
        // Update legend configuration
        this.config.options.plugins.legend = {
            display: true,
            position: 'top',
            align: 'start',
            labels: {
                color: '#ffffff',
                usePointStyle: true,
                padding: 15,
                filter: function(legendItem, chartData) {
                    // Hide datasets that are explicitly hidden
                    return !chartData.datasets[legendItem.datasetIndex].hidden;
                }
            }
        };
        
        // Update tooltip configuration
        this.config.options.plugins.tooltip = {
            backgroundColor: 'rgba(0, 0, 0, 0.8)',
            titleColor: '#ffffff',
            bodyColor: '#ffffff',
            borderColor: '#1166dd',
            borderWidth: 1,
            displayColors: true,
            callbacks: {
                title: function(context) {
                    return new Date(context[0].label).toLocaleString();
                },
                label: function(context) {
                    const datasetLabel = context.dataset.label;
                    const value = context.parsed.y.toFixed(2);
                    return `${datasetLabel}: ${value} JPY`;
                },
                afterBody: function(context) {
                    // Add statistical information if available
                    const timestamp = context[0].label;
                    // This will be implemented to show additional stats
                    return [];
                }
            }
        };
    }
    
    // Update chart with statistical overlays
    updateChartWithStatistics() {
        if (!this.chart || !this.statisticalData) {
            return;
        }
        
        try {
            // Update main rate data (dataset 0)
            this.chart.data.datasets[0].data = this.filteredData;
            
            // Update moving average data (dataset 1)
            this.chart.data.datasets[1].data = this.statisticalData.movingAverage;
            this.chart.data.datasets[1].hidden = !this.statisticalSettings.showMovingAverage;
            
            // Update standard deviation bands (datasets 2 and 3)
            const bollingerBands = this.statisticalData.bollingerBands;
            this.chart.data.datasets[2].data = bollingerBands.upper;
            this.chart.data.datasets[3].data = bollingerBands.lower;
            
            const showStdDev = this.statisticalSettings.showStandardDeviation;
            this.chart.data.datasets[2].hidden = !showStdDev;
            this.chart.data.datasets[3].hidden = !showStdDev;
            
            // Update chart labels
            this.chart.data.labels = this.filteredData.map(point => point.x);
            
            // Update Y-axis scale to include statistical data
            this.updateYAxisScaleWithStatistics();
            
            // Trigger chart update
            this.chart.update(this.animationEnabled ? 'active' : 'none');
            
            console.log('Chart updated with statistical overlays');
        } catch (error) {
            console.error('Failed to update chart with statistics:', error);
        }
    }
    
    updateYAxisScaleWithStatistics() {
        let allValues = [];
        
        // Collect all visible data values
        if (this.filteredData.length > 0) {
            allValues = allValues.concat(this.filteredData.map(point => point.y));
        }
        
        if (this.statisticalSettings.showMovingAverage && this.statisticalData.movingAverage.length > 0) {
            allValues = allValues.concat(this.statisticalData.movingAverage.map(point => point.y));
        }
        
        if (this.statisticalSettings.showStandardDeviation) {
            const bands = this.statisticalData.bollingerBands;
            if (bands.upper.length > 0) {
                allValues = allValues.concat(bands.upper.map(point => point.y));
            }
            if (bands.lower.length > 0) {
                allValues = allValues.concat(bands.lower.map(point => point.y));
            }
        }
        
        if (allValues.length > 0) {
            const minValue = Math.min(...allValues);
            const maxValue = Math.max(...allValues);
            const padding = (maxValue - minValue) * 0.05; // 5% padding
            
            this.chart.options.scales.y.min = Math.max(0, minValue - padding);
            this.chart.options.scales.y.max = maxValue + padding;
        }
    }
    
    // Toggle statistical overlays
    toggleMovingAverage(show) {
        this.statisticalSettings.showMovingAverage = show;
        if (this.chart && this.chart.data.datasets[1]) {
            this.chart.data.datasets[1].hidden = !show;
            this.chart.update('none');
        }
    }
    
    toggleStandardDeviation(show) {
        this.statisticalSettings.showStandardDeviation = show;
        if (this.chart && this.chart.data.datasets[2] && this.chart.data.datasets[3]) {
            this.chart.data.datasets[2].hidden = !show;
            this.chart.data.datasets[3].hidden = !show;
            this.updateYAxisScaleWithStatistics();
            this.chart.update('none');
        }
    }
    
    // Override existing methods to include statistical updates
    updateChartForTimeRange(range) {
        // Call parent method
        super.updateChartForTimeRange(range);
        
        // Update with statistics
        this.updateChartWithStatistics();
    }
    
    addDataPoint(timestamp, rate) {
        const success = super.addDataPoint(timestamp, rate);
        
        if (success) {
            // Update statistical overlays
            this.updateChartWithStatistics();
        }
        
        return success;
    }
}
```

### 2. Statistical Controls Component (`src/statistical-controls.js`)
```javascript
class StatisticalControls {
    constructor(containerId, graphManager, options = {}) {
        this.container = document.getElementById(containerId);
        this.graphManager = graphManager;
        this.options = {
            showToggleButtons: true,
            showPeriodSelector: true,
            showStatsSummary: true,
            ...options
        };
        
        this.controls = {
            movingAverageToggle: null,
            standardDeviationToggle: null,
            periodSelector: null,
            statsSummary: null
        };
        
        this.isInitialized = false;
    }
    
    initialize() {
        if (!this.container || !this.graphManager) {
            console.error('StatisticalControls: Missing container or graph manager');
            return false;
        }
        
        this.render();
        this.setupEventListeners();
        this.isInitialized = true;
        
        console.log('StatisticalControls initialized');
        return true;
    }
    
    render() {
        this.container.innerHTML = `
            <div class="statistical-controls" role="region" aria-label="Chart statistical controls">
                ${this.renderToggleControls()}
                ${this.renderPeriodSelector()}
                ${this.renderStatsSummary()}
            </div>
        `;
        
        // Cache control elements
        this.cacheControlElements();
    }
    
    renderToggleControls() {
        if (!this.options.showToggleButtons) return '';
        
        return `
            <div class="toggle-controls">
                <h3 class="controls-title">Statistical Overlays</h3>
                <div class="control-group">
                    <label class="toggle-label">
                        <input 
                            type="checkbox" 
                            id="moving-average-toggle" 
                            checked 
                            aria-describedby="moving-average-desc"
                        >
                        <span class="toggle-switch"></span>
                        30-Day Moving Average
                    </label>
                    <p id="moving-average-desc" class="control-description">
                        Shows the 30-day simple moving average line
                    </p>
                </div>
                <div class="control-group">
                    <label class="toggle-label">
                        <input 
                            type="checkbox" 
                            id="standard-deviation-toggle" 
                            checked
                            aria-describedby="std-dev-desc"
                        >
                        <span class="toggle-switch"></span>
                        ±1 Standard Deviation Bands
                    </label>
                    <p id="std-dev-desc" class="control-description">
                        Shows the upper and lower standard deviation bands
                    </p>
                </div>
            </div>
        `;
    }
    
    renderPeriodSelector() {
        if (!this.options.showPeriodSelector) return '';
        
        return `
            <div class="period-selector">
                <h3 class="controls-title">Moving Average Period</h3>
                <div class="control-group">
                    <label for="period-input" class="period-label">
                        Period (days):
                    </label>
                    <input 
                        type="number" 
                        id="period-input" 
                        min="5" 
                        max="365" 
                        value="30" 
                        step="5"
                        aria-describedby="period-desc"
                    >
                    <button id="apply-period" class="apply-button" type="button">
                        Apply
                    </button>
                </div>
                <p id="period-desc" class="control-description">
                    Number of data points to include in moving average calculation
                </p>
            </div>
        `;
    }
    
    renderStatsSummary() {
        if (!this.options.showStatsSummary) return '';
        
        return `
            <div class="stats-summary" id="stats-summary">
                <h3 class="controls-title">Current Statistics</h3>
                <div class="stats-grid">
                    <div class="stat-item">
                        <span class="stat-label">Current Rate:</span>
                        <span class="stat-value" id="current-rate">--</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-label">30-Day Average:</span>
                        <span class="stat-value" id="avg-rate">--</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-label">Standard Deviation:</span>
                        <span class="stat-value" id="std-dev">--</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-label">Min/Max:</span>
                        <span class="stat-value" id="min-max">--</span>
                    </div>
                </div>
            </div>
        `;
    }
    
    cacheControlElements() {
        this.controls.movingAverageToggle = document.getElementById('moving-average-toggle');
        this.controls.standardDeviationToggle = document.getElementById('standard-deviation-toggle');
        this.controls.periodSelector = document.getElementById('period-input');
        this.controls.applyButton = document.getElementById('apply-period');
        this.controls.statsSummary = document.getElementById('stats-summary');
    }
    
    setupEventListeners() {
        // Moving average toggle
        if (this.controls.movingAverageToggle) {
            this.controls.movingAverageToggle.addEventListener('change', (e) => {
                this.graphManager.toggleMovingAverage(e.target.checked);
                console.log('Moving average toggled:', e.target.checked);
            });
        }
        
        // Standard deviation toggle
        if (this.controls.standardDeviationToggle) {
            this.controls.standardDeviationToggle.addEventListener('change', (e) => {
                this.graphManager.toggleStandardDeviation(e.target.checked);
                console.log('Standard deviation toggled:', e.target.checked);
            });
        }
        
        // Period selector
        if (this.controls.applyButton && this.controls.periodSelector) {
            this.controls.applyButton.addEventListener('click', () => {
                const newPeriod = parseInt(this.controls.periodSelector.value);
                if (newPeriod >= 5 && newPeriod <= 365) {
                    this.updatePeriod(newPeriod);
                } else {
                    alert('Period must be between 5 and 365 days');
                }
            });
            
            // Apply on Enter key
            this.controls.periodSelector.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.controls.applyButton.click();
                }
            });
        }
    }
    
    updatePeriod(period) {
        try {
            this.graphManager.updateStatisticalSettings({
                movingAveragePeriod: period
            });
            
            // Update the display
            this.updateStatsSummary();
            
            console.log(`Statistical period updated to ${period} days`);
        } catch (error) {
            console.error('Failed to update period:', error);
        }
    }
    
    updateStatsSummary() {
        if (!this.options.showStatsSummary || !this.graphManager) {
            return;
        }
        
        const currentRate = this.graphManager.getCurrentRate();
        const statistics = this.graphManager.getCurrentStatistics();
        const movingAverage = this.graphManager.getStatisticalData().movingAverage;
        
        // Update current rate
        const currentRateEl = document.getElementById('current-rate');
        if (currentRateEl && currentRate) {
            currentRateEl.textContent = `${currentRate.rate.toFixed(2)} JPY`;
        }
        
        // Update moving average
        const avgRateEl = document.getElementById('avg-rate');
        if (avgRateEl && movingAverage.length > 0) {
            const latestAvg = movingAverage[movingAverage.length - 1];
            avgRateEl.textContent = `${latestAvg.y.toFixed(2)} JPY`;
        }
        
        // Update statistics
        if (statistics) {
            const stdDevEl = document.getElementById('std-dev');
            if (stdDevEl) {
                stdDevEl.textContent = statistics.standardDeviation.toFixed(4);
            }
            
            const minMaxEl = document.getElementById('min-max');
            if (minMaxEl) {
                minMaxEl.textContent = `${statistics.min.toFixed(2)} / ${statistics.max.toFixed(2)}`;
            }
        }
    }
    
    // Auto-update stats summary every 5 seconds
    startAutoUpdate() {
        this.updateInterval = setInterval(() => {
            this.updateStatsSummary();
        }, 5000);
    }
    
    stopAutoUpdate() {
        if (this.updateInterval) {
            clearInterval(this.updateInterval);
            this.updateInterval = null;
        }
    }
    
    destroy() {
        this.stopAutoUpdate();
        if (this.container) {
            this.container.innerHTML = '';
        }
        this.controls = {};
        this.isInitialized = false;
    }
}
```

### 3. Updated HTML Structure (`src/index.html` - additions)
```html
<!-- Add after chart-container -->
<div class="statistical-controls-container" id="statistical-controls">
    <!-- Statistical controls will be rendered here -->
</div>
```

### 4. Updated CSS Styling (`src/styles.css` - additions)
```css
/* Statistical Overlay Styles */
.statistical-controls-container {
    width: 100%;
    max-width: 1000px;
    margin: 2rem auto;
    padding: 1.5rem;
    background: rgba(255, 255, 255, 0.05);
    border-radius: 12px;
    backdrop-filter: blur(10px);
}

.statistical-controls {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
    gap: 2rem;
}

.controls-title {
    font-size: 1rem;
    font-weight: 600;
    color: #ffffff;
    margin-bottom: 1rem;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    padding-bottom: 0.5rem;
}

/* Toggle Controls */
.toggle-controls .control-group {
    margin-bottom: 1.5rem;
}

.toggle-label {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    cursor: pointer;
    font-size: 0.875rem;
    color: #ffffff;
    transition: color 0.2s ease;
}

.toggle-label:hover {
    color: rgba(255, 255, 255, 0.8);
}

.toggle-label input[type="checkbox"] {
    display: none;
}

.toggle-switch {
    position: relative;
    width: 44px;
    height: 24px;
    background: rgba(255, 255, 255, 0.1);
    border-radius: 12px;
    transition: all 0.3s ease;
    border: 1px solid rgba(255, 255, 255, 0.2);
}

.toggle-switch::before {
    content: '';
    position: absolute;
    top: 2px;
    left: 2px;
    width: 18px;
    height: 18px;
    background: #ffffff;
    border-radius: 50%;
    transition: transform 0.3s ease;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
}

input:checked + .toggle-switch {
    background: #1166dd;
    border-color: #1166dd;
}

input:checked + .toggle-switch::before {
    transform: translateX(20px);
}

.control-description {
    font-size: 0.75rem;
    color: rgba(255, 255, 255, 0.6);
    margin: 0.5rem 0 0 0;
    line-height: 1.4;
}

/* Period Selector */
.period-selector .control-group {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    flex-wrap: wrap;
}

.period-label {
    font-size: 0.875rem;
    color: #ffffff;
    white-space: nowrap;
}

#period-input {
    padding: 0.5rem;
    background: rgba(255, 255, 255, 0.1);
    border: 1px solid rgba(255, 255, 255, 0.2);
    border-radius: 4px;
    color: #ffffff;
    font-size: 0.875rem;
    width: 80px;
    text-align: center;
}

#period-input:focus {
    outline: 2px solid #1166dd;
    outline-offset: 1px;
}

.apply-button {
    padding: 0.5rem 1rem;
    background: #1166dd;
    border: none;
    border-radius: 4px;
    color: #ffffff;
    font-size: 0.875rem;
    cursor: pointer;
    transition: background-color 0.2s ease;
}

.apply-button:hover {
    background: #0d52c4;
}

.apply-button:active {
    transform: translateY(1px);
}

/* Statistics Summary */
.stats-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    gap: 1rem;
}

.stat-item {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    padding: 0.75rem;
    background: rgba(255, 255, 255, 0.03);
    border-radius: 6px;
    border: 1px solid rgba(255, 255, 255, 0.1);
}

.stat-label {
    font-size: 0.75rem;
    color: rgba(255, 255, 255, 0.7);
    text-transform: uppercase;
    letter-spacing: 0.5px;
}

.stat-value {
    font-size: 0.875rem;
    font-weight: 600;
    color: #ffffff;
}

/* Responsive Design */
@media (max-width: 768px) {
    .statistical-controls {
        grid-template-columns: 1fr;
        gap: 1.5rem;
    }
    
    .period-selector .control-group {
        flex-direction: column;
        align-items: stretch;
    }
    
    .stats-grid {
        grid-template-columns: repeat(2, 1fr);
        gap: 0.75rem;
    }
}

@media (max-width: 480px) {
    .statistical-controls-container {
        margin: 1rem auto;
        padding: 1rem;
    }
    
    .stats-grid {
        grid-template-columns: 1fr;
    }
}

/* Chart Legend Styling */
.chart-container .chartjs-legend {
    margin-bottom: 1rem;
}

.chart-container .chartjs-legend ul {
    display: flex;
    flex-wrap: wrap;
    gap: 1rem;
    justify-content: flex-start;
    margin: 0;
    padding: 0;
    list-style: none;
}

.chart-container .chartjs-legend li {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-size: 0.75rem;
    color: rgba(255, 255, 255, 0.8);
    cursor: pointer;
    transition: opacity 0.2s ease;
}

.chart-container .chartjs-legend li:hover {
    opacity: 0.8;
}

.chart-container .chartjs-legend li.hidden {
    opacity: 0.5;
}
```

## Testing Requirements (100% Coverage Mandatory)

### Test Types Required (ALL test types must reach 100%):

1. **Unit Tests** (`tests/unit/statistical-overlays.test.js`)
   - Chart dataset configuration
   - Statistical data rendering
   - Toggle functionality
   - Tooltip integration
   - Legend management

2. **Unit Tests** (`tests/unit/statistical-controls.test.js`)
   - StatisticalControls component
   - Toggle event handling
   - Period selector functionality
   - Stats summary updates
   - Accessibility features

3. **Browser Tests** (`tests/browser/statistical-rendering.spec.ts`)
   - Visual rendering of statistical overlays
   - Interactive toggle controls
   - Chart updates after changes
   - Legend interaction
   - Tooltip display

4. **Visual Regression Tests** (`tests/visual/statistical-overlays.spec.ts`)
   - Moving average line appearance
   - Standard deviation band styling
   - Control panel layout
   - Toggle switch animations
   - Responsive design

5. **Integration Tests** (`tests/integration/statistical-integration.test.js`)
   - Integration with statistical calculations
   - Chart updates with live data
   - Control synchronization
   - Performance with overlays

6. **Accessibility Tests** (`tests/a11y/statistical-controls-a11y.test.js`)
   - ARIA attributes and roles
   - Keyboard navigation
   - Screen reader compatibility
   - Focus management
   - High contrast support

7. **Performance Tests** (`tests/performance/overlay-rendering.test.js`)
   - Chart rendering performance with overlays
   - Memory usage with multiple datasets
   - Animation performance
   - Large dataset handling

8. **E2E Tests** (`tests/e2e/statistical-workflow.test.js`)
   - Complete statistical overlay workflow
   - Toggle interactions
   - Period changes
   - Data persistence across interactions

## File Structure
```
usd-jpy-tracker/
├── src/
│   ├── index.html (updated)
│   ├── styles.css (updated)
│   ├── wake-lock.js (unchanged)
│   ├── rate-fetcher.js (unchanged)
│   ├── graph-manager.js (enhanced)
│   ├── time-range-selector.js (unchanged)
│   ├── data-filter.js (unchanged)
│   ├── statistics-calculator.js (unchanged)
│   ├── math-utils.js (unchanged)
│   ├── statistical-controls.js (new)
│   ├── chart-stats.js (unchanged)
│   └── app.js (will be enhanced)
├── tests/
│   ├── unit/
│   │   ├── statistical-overlays.test.js
│   │   └── statistical-controls.test.js
│   ├── browser/
│   │   └── statistical-rendering.spec.ts
│   ├── visual/
│   │   └── statistical-overlays.spec.ts
│   ├── integration/
│   │   └── statistical-integration.test.js
│   ├── a11y/
│   │   └── statistical-controls-a11y.test.js
│   ├── performance/
│   │   └── overlay-rendering.test.js
│   └── e2e/
│       └── statistical-workflow.test.js
└── package.json (unchanged)
```

## Parallel Agent Execution Plan

### Phase 5b: Statistical Overlay Rendering (6 agents - parallel)
1. **ui-developer-agent**: Update Chart.js configuration for overlays
2. **javascript-pro**: Create StatisticalControls component
3. **ui-ux-designer**: Implement visual styling for overlays and controls
4. **frontend-developer**: Integrate controls with GraphManager
5. **accessibility-tester**: Add accessibility features
6. **ui-visual-validator**: Create responsive design

### Phase 5b: Testing Suite (8 agents - parallel)
1. **test-automator**: Generate unit tests for overlay rendering
2. **frontend-test-agent**: Browser interaction tests
3. **ui-visual-validator**: Visual regression tests
4. **accessibility-validator**: A11y compliance tests
5. **test-valid-endpoints**: Integration tests
6. **performance-tester**: Rendering performance tests
7. **test-guardian**: E2E workflow tests
8. **test-guardian-enforced**: Coverage enforcement

## Statistical Overlay Specifications

### Moving Average Line
- **Color**: Orange (#ff6b35)
- **Style**: Dashed line (5px dash, 5px gap)
- **Width**: 2px
- **Tension**: 0.2 (smooth curves)
- **Default**: Visible

### Standard Deviation Bands
- **Color**: Semi-transparent orange (rgba(255, 107, 53, 0.3))
- **Fill**: Between upper and lower bands
- **Style**: Thin solid lines (1px)
- **Default**: Visible

### Interactive Controls
- **Toggle Switches**: Custom styled checkboxes
- **Period Selector**: Number input (5-365 days)
- **Stats Summary**: Real-time statistics display
- **Responsive**: Mobile-friendly layout

### Chart Integration
- **Legend**: Shows all datasets with color indicators
- **Tooltips**: Multi-line tooltips showing all values
- **Y-axis**: Auto-scales to include all visible data
- **Performance**: Optimized for real-time updates

## Success Criteria
- [ ] Moving average line renders correctly on chart
- [ ] Standard deviation bands display with proper fill
- [ ] Toggle controls show/hide overlays effectively
- [ ] Period selector changes moving average calculation
- [ ] Statistics summary updates in real-time
- [ ] Chart legend displays all datasets correctly
- [ ] Tooltips show statistical data accurately
- [ ] Controls are accessible via keyboard
- [ ] Responsive design works on mobile devices
- [ ] Performance remains smooth with overlays
- [ ] 100% test coverage across ALL test types
- [ ] All tests passing (0 failures)
- [ ] Visual regression tests pass
- [ ] Accessibility compliance verified

## Quality Gates (Enforced by Guardian Agents)
1. **test-guardian**: Blocks without 100% coverage
2. **ui-visual-validator**: Blocks visual regressions
3. **accessibility-validator**: Blocks a11y violations
4. **performance-monitor**: Blocks slow rendering (>100ms)
5. **frontend-code-quality**: Blocks code smells
6. **integration-validator**: Blocks integration issues

## Risk Mitigation
- **Chart performance**: Optimized dataset management
- **Visual conflicts**: Careful color and styling choices
- **Accessibility issues**: Comprehensive ARIA implementation
- **Mobile usability**: Responsive control design
- **Data synchronization**: Atomic updates across all overlays
- **Memory leaks**: Proper event cleanup and management

## Coordination with Phase 5a
- Uses StatisticsCalculator from Phase 5a
- Integrates with GraphManager statistical data
- Leverages cached calculations for performance
- Maintains data consistency across components

---
**REMEMBER**: This Phase 5b is atomic - only visual rendering and controls for statistical overlays. Statistical calculations are handled in Phase 5a.