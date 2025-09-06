# USD/JPY Tracker - Phase 3b: Graph Rendering PRP

## Project Overview
**Goal**: Implement real-time data visualization by connecting API data to Chart.js graph with live rate updates.

**Phase 3b Scope (3-4 hours max)**:
- Connect GraphManager to live API data
- Implement data point collection and storage
- Render real-time line chart with current rates
- Add data point animation and smooth updates
- 100% test coverage across ALL test types

## Dependencies
- Phase 1 Foundation must be completed and passing all tests
- Phase 2a (Backend API) and 2b (Frontend Integration) must be completed
- Phase 3a (Graph Library Setup) must be completed
- Parallel with Phase 3a (Graph Library Setup)

## Technical Specifications

### 1. Enhanced Graph Manager (`src/graph-manager.js` - updates)
```javascript
// Add these methods to existing GraphManager class

class GraphManager {
    // ... existing constructor and initialization methods ...
    
    constructor(canvasId, options = {}) {
        // ... existing constructor code ...
        
        // Data management
        this.dataPoints = [];
        this.maxDataPoints = 288; // 24 hours of 5-minute intervals
        this.lastUpdate = null;
        this.animationEnabled = true;
        
        // Update chart configuration for real-time data
        this.config.options.animation = {
            duration: 750,
            easing: 'easeInOutQuart'
        };
        
        this.config.options.plugins.tooltip = {
            backgroundColor: 'rgba(0, 0, 0, 0.8)',
            titleColor: '#ffffff',
            bodyColor: '#ffffff',
            borderColor: '#1166dd',
            borderWidth: 1,
            callbacks: {
                title: function(context) {
                    return new Date(context[0].label).toLocaleString();
                },
                label: function(context) {
                    return `1 USD = ${context.parsed.y.toFixed(2)} JPY`;
                }
            }
        };
    }
    
    // Real-time data management methods
    addDataPoint(timestamp, rate) {
        if (!this.isReady()) {
            console.warn('GraphManager not ready, queuing data point');
            return false;
        }
        
        try {
            const dataPoint = {
                x: new Date(timestamp),
                y: parseFloat(rate)
            };
            
            // Validate data point
            if (isNaN(dataPoint.y) || !dataPoint.x instanceof Date) {
                throw new Error('Invalid data point format');
            }
            
            // Add to data points array
            this.dataPoints.push(dataPoint);
            
            // Maintain maximum data points (sliding window)
            if (this.dataPoints.length > this.maxDataPoints) {
                this.dataPoints = this.dataPoints.slice(-this.maxDataPoints);
            }
            
            // Update chart data
            this.updateChartData();
            
            // Record last update time
            this.lastUpdate = new Date();
            
            console.log(`Data point added: ${rate} JPY at ${timestamp}`);
            return true;
        } catch (error) {
            console.error('Failed to add data point:', error);
            return false;
        }
    }
    
    updateChartData() {
        if (!this.chart || this.dataPoints.length === 0) {
            return;
        }
        
        try {
            // Sort data points by timestamp
            const sortedData = [...this.dataPoints].sort((a, b) => a.x - b.x);
            
            // Update chart data
            this.chart.data.labels = sortedData.map(point => point.x);
            this.chart.data.datasets[0].data = sortedData;
            
            // Update Y-axis scale based on data range
            this.updateYAxisScale(sortedData);
            
            // Trigger chart update
            this.chart.update(this.animationEnabled ? 'active' : 'none');
            
        } catch (error) {
            console.error('Failed to update chart data:', error);
        }
    }
    
    updateYAxisScale(dataPoints) {
        if (dataPoints.length === 0) return;
        
        const rates = dataPoints.map(point => point.y);
        const minRate = Math.min(...rates);
        const maxRate = Math.max(...rates);
        const padding = (maxRate - minRate) * 0.05; // 5% padding
        
        this.chart.options.scales.y.min = Math.max(0, minRate - padding);
        this.chart.options.scales.y.max = maxRate + padding;
    }
    
    getCurrentRate() {
        if (this.dataPoints.length === 0) {
            return null;
        }
        
        // Return most recent data point
        const sortedData = [...this.dataPoints].sort((a, b) => b.x - a.x);
        return {
            rate: sortedData[0].y,
            timestamp: sortedData[0].x
        };
    }
    
    getDataPointCount() {
        return this.dataPoints.length;
    }
    
    getTimeRange() {
        if (this.dataPoints.length < 2) {
            return { start: null, end: null, duration: 0 };
        }
        
        const sortedData = [...this.dataPoints].sort((a, b) => a.x - b.x);
        const start = sortedData[0].x;
        const end = sortedData[sortedData.length - 1].x;
        const duration = end - start;
        
        return { start, end, duration };
    }
    
    clearData() {
        this.dataPoints = [];
        if (this.chart) {
            this.chart.data.labels = [];
            this.chart.data.datasets[0].data = [];
            this.chart.update('none');
        }
        this.lastUpdate = null;
        console.log('Chart data cleared');
    }
    
    setAnimationEnabled(enabled) {
        this.animationEnabled = enabled;
        if (this.chart) {
            this.chart.options.animation.duration = enabled ? 750 : 0;
        }
    }
    
    exportData() {
        return {
            dataPoints: [...this.dataPoints],
            lastUpdate: this.lastUpdate,
            timeRange: this.getTimeRange(),
            currentRate: this.getCurrentRate()
        };
    }
    
    // Enhanced destroy method
    destroy() {
        this.clearData();
        if (this.chart) {
            this.chart.destroy();
            this.chart = null;
        }
        this.isInitialized = false;
        console.log('GraphManager destroyed');
    }
}
```

### 2. Updated App Integration (`src/app.js` - updates)
```javascript
// Add to existing USDJPYApp class

class USDJPYApp {
    constructor() {
        // ... existing constructor code ...
        
        // Add graph manager
        this.graphManager = new GraphManager('rate-chart', {
            colors: {
                line: '#1166dd',
                fill: 'rgba(17, 102, 221, 0.1)'
            }
        });
        
        // Chart loading element
        this.chartLoadingElement = document.getElementById('chart-loading');
    }
    
    async initialize() {
        try {
            // Initialize wake lock
            await this.wakeLockManager.initialize();
            
            // Initialize graph manager
            await this.initializeGraph();
            
            // Start rate fetching with graph integration
            this.startRateFetching();
            
            // Handle page visibility changes
            this.setupVisibilityHandler();
            
            console.log('USD/JPY App with graph initialized successfully');
        } catch (error) {
            console.error('App initialization failed:', error);
            this.updateApiStatus('Initialization failed', 'error');
            this.updateChartLoading('Chart initialization failed', 'error');
        }
    }
    
    async initializeGraph() {
        try {
            this.updateChartLoading('Initializing chart...', 'loading');
            
            await this.graphManager.initialize();
            
            this.updateChartLoading('Chart ready', 'success');
            
            // Hide loading message after 2 seconds
            setTimeout(() => {
                if (this.chartLoadingElement) {
                    this.chartLoadingElement.style.display = 'none';
                }
            }, 2000);
            
            return true;
        } catch (error) {
            console.error('Graph initialization failed:', error);
            this.updateChartLoading('Chart failed to load', 'error');
            return false;
        }
    }
    
    handleRateSuccess(data) {
        this.retryCount = 0; // Reset retry count on success
        
        // Update rate display
        this.elements.rateValue.textContent = `${data.rate.toFixed(2)} JPY`;
        
        // Add data point to graph
        if (this.graphManager && this.graphManager.isReady()) {
            this.graphManager.addDataPoint(data.timestamp, data.rate);
        }
        
        // Update status
        this.updateApiStatus('Connected', 'success');
        
        // Update timestamp
        const updateTime = new Date(data.timestamp);
        this.elements.updateTime.textContent = this.formatTime(updateTime);
        
        console.log(`Rate updated: 1 USD = ${data.rate} JPY (${this.graphManager.getDataPointCount()} points)`);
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
    
    updateChartLoading(message, type) {
        if (this.chartLoadingElement) {
            this.chartLoadingElement.textContent = message;
            this.chartLoadingElement.className = `chart-loading status-${type}`;
        }
    }
    
    // Enhanced destroy method
    destroy() {
        this.rateFetcher.stopAutoRefresh();
        this.wakeLockManager.release();
        if (this.graphManager) {
            this.graphManager.destroy();
        }
    }
}
```

### 3. Updated CSS Styling (`src/styles.css` - additions)
```css
/* Add to existing chart styles */

/* Chart Loading States */
.chart-loading.status-loading {
    color: #f59e0b;
    animation: pulse 2s infinite;
}

.chart-loading.status-success {
    color: #10b981;
    animation: none;
}

.chart-loading.status-error {
    color: #ef4444;
    animation: none;
}

/* Chart Animation States */
.chart-wrapper {
    transition: opacity 0.3s ease;
}

.chart-wrapper.loading {
    opacity: 0.5;
}

.chart-wrapper.ready {
    opacity: 1;
}

/* Chart Data Indicators */
.chart-stats {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 1rem;
    font-size: 0.75rem;
    color: rgba(255, 255, 255, 0.6);
    border-top: 1px solid rgba(255, 255, 255, 0.1);
    padding-top: 0.75rem;
}

.data-point-count {
    display: flex;
    align-items: center;
    gap: 0.5rem;
}

.time-range {
    display: flex;
    align-items: center;
    gap: 0.5rem;
}

/* Real-time Indicator */
.live-indicator {
    display: inline-block;
    width: 8px;
    height: 8px;
    background: #10b981;
    border-radius: 50%;
    animation: live-pulse 2s infinite;
}

@keyframes live-pulse {
    0%, 100% { 
        opacity: 1;
        transform: scale(1);
    }
    50% { 
        opacity: 0.6;
        transform: scale(1.2);
    }
}

/* Mobile Optimizations */
@media (max-width: 768px) {
    .chart-stats {
        flex-direction: column;
        gap: 0.5rem;
        text-align: center;
    }
}
```

### 4. Chart Statistics Component (`src/chart-stats.js`)
```javascript
class ChartStats {
    constructor(containerId, graphManager) {
        this.container = document.getElementById(containerId);
        this.graphManager = graphManager;
        this.updateInterval = null;
        this.isVisible = true;
    }
    
    initialize() {
        if (!this.container || !this.graphManager) {
            console.warn('ChartStats: Missing container or graph manager');
            return false;
        }
        
        this.render();
        this.startAutoUpdate();
        return true;
    }
    
    render() {
        if (!this.container) return;
        
        const stats = this.getStats();
        
        this.container.innerHTML = `
            <div class="data-point-count">
                <span class="live-indicator"></span>
                <span>Data Points: ${stats.dataPoints}</span>
            </div>
            <div class="time-range">
                <span>Range: ${stats.timeRange}</span>
            </div>
        `;
    }
    
    getStats() {
        if (!this.graphManager) {
            return { dataPoints: 0, timeRange: 'No data' };
        }
        
        const dataPointCount = this.graphManager.getDataPointCount();
        const timeRange = this.graphManager.getTimeRange();
        
        let timeRangeText = 'No data';
        if (timeRange.duration > 0) {
            const hours = Math.floor(timeRange.duration / (1000 * 60 * 60));
            const minutes = Math.floor((timeRange.duration % (1000 * 60 * 60)) / (1000 * 60));
            
            if (hours > 0) {
                timeRangeText = `${hours}h ${minutes}m`;
            } else {
                timeRangeText = `${minutes}m`;
            }
        }
        
        return {
            dataPoints: dataPointCount,
            timeRange: timeRangeText
        };
    }
    
    startAutoUpdate() {
        this.updateInterval = setInterval(() => {
            if (this.isVisible) {
                this.render();
            }
        }, 5000); // Update every 5 seconds
    }
    
    stopAutoUpdate() {
        if (this.updateInterval) {
            clearInterval(this.updateInterval);
            this.updateInterval = null;
        }
    }
    
    setVisible(visible) {
        this.isVisible = visible;
        if (this.container) {
            this.container.style.display = visible ? 'flex' : 'none';
        }
    }
    
    destroy() {
        this.stopAutoUpdate();
        if (this.container) {
            this.container.innerHTML = '';
        }
    }
}
```

## Testing Requirements (100% Coverage Mandatory)

### Test Types Required (ALL must reach 100%):

1. **Unit Tests** (`tests/unit/graph-rendering.test.js`)
   - Data point addition and validation
   - Chart data updates
   - Y-axis scaling calculations
   - Data point management (sliding window)
   - Animation control
   - Data export functionality

2. **Integration Tests** (`tests/integration/graph-api-integration.test.js`)
   - API data to graph pipeline
   - Real-time chart updates
   - Data synchronization
   - Error handling during updates
   - Memory management with continuous data

3. **Browser Tests** (`tests/browser/live-chart.spec.ts`)
   - Live data rendering in browser
   - Chart animations
   - Responsive behavior with data
   - Tooltip functionality
   - Data point interactions

4. **Performance Tests** (`tests/performance/chart-rendering.test.js`)
   - Chart update performance
   - Memory usage with large datasets
   - Animation frame rates
   - Data processing efficiency
   - Canvas rendering optimization

5. **Visual Regression Tests** (`tests/visual/chart-with-data.spec.ts`)
   - Chart appearance with data
   - Animation sequences
   - Data point styling
   - Tooltip rendering
   - Loading state transitions

6. **E2E Tests** (`tests/e2e/live-chart-flow.test.js`)
   - Complete live chart workflow
   - API to chart data flow
   - Error recovery scenarios
   - Long-running data collection
   - Chart persistence across page interactions

7. **Data Validation Tests** (`tests/unit/data-validation.test.js`)
   - Invalid data point handling
   - Timestamp validation
   - Rate value validation
   - Data corruption scenarios
   - Edge case handling

8. **Memory Tests** (`tests/performance/memory-management.test.js`)
   - Memory leaks during continuous updates
   - Data point cleanup
   - Chart destruction cleanup
   - Canvas memory management

## File Structure
```
usd-jpy-tracker/
├── src/
│   ├── index.html (unchanged from 3a)
│   ├── styles.css (updated)
│   ├── wake-lock.js (unchanged)
│   ├── rate-fetcher.js (unchanged)
│   ├── graph-manager.js (enhanced)
│   ├── chart-stats.js (new)
│   └── app.js (enhanced)
├── tests/
│   ├── unit/
│   │   ├── graph-rendering.test.js
│   │   └── data-validation.test.js
│   ├── integration/
│   │   └── graph-api-integration.test.js
│   ├── browser/
│   │   └── live-chart.spec.ts
│   ├── performance/
│   │   ├── chart-rendering.test.js
│   │   └── memory-management.test.js
│   ├── visual/
│   │   └── chart-with-data.spec.ts
│   └── e2e/
│       └── live-chart-flow.test.js
└── package.json (unchanged)
```

## Parallel Agent Execution Plan

### Phase 3b: Graph Rendering Implementation (6 agents - parallel)
1. **javascript-pro**: Enhance GraphManager with data handling
2. **frontend-developer**: Integrate graph with app data flow
3. **ui-ux-designer**: Implement chart styling and animations
4. **performance-engineer**: Optimize chart rendering performance
5. **data-engineer**: Implement data validation and management
6. **ui-visual-validator**: Create chart statistics component

### Phase 3b: Testing Suite (8 agents - parallel)
1. **test-automator**: Generate unit tests for data handling
2. **frontend-test-agent**: Integration tests for API-chart pipeline
3. **test-valid-endpoints**: Browser tests for live rendering
4. **performance-tester**: Chart performance and memory tests
5. **ui-visual-validator**: Visual regression tests with data
6. **test-guardian**: E2E live chart workflows
7. **data-validator**: Data validation and edge case tests
8. **test-guardian-enforced**: Coverage enforcement

## Real-Time Data Flow

### Data Pipeline
1. **API Fetch** (rate-fetcher.js) → **Rate Data**
2. **Rate Data** → **App Handler** (app.js)
3. **App Handler** → **Graph Manager** (graph-manager.js)
4. **Graph Manager** → **Chart.js Update**
5. **Chart.js** → **Visual Rendering**

### Update Frequency
- **API Calls**: Every 30 seconds
- **Chart Updates**: Immediate after data received
- **Statistics**: Every 5 seconds
- **Animations**: 750ms duration

### Data Management
- **Sliding Window**: Maximum 288 data points (24 hours)
- **Memory Optimization**: Automatic cleanup of old data
- **Validation**: Rate and timestamp validation
- **Error Handling**: Graceful degradation on bad data

## Success Criteria
- [ ] API data successfully flows to chart
- [ ] Chart displays live USD/JPY rate line
- [ ] Data points added in real-time
- [ ] Chart animations work smoothly
- [ ] Tooltips show accurate rate and time data
- [ ] Y-axis scales automatically based on data range
- [ ] Chart handles data updates without memory leaks
- [ ] Loading states display properly
- [ ] Chart statistics show accurate information
- [ ] 100% test coverage across ALL test types
- [ ] All tests passing (0 failures)
- [ ] Visual regression tests pass
- [ ] Performance benchmarks met
- [ ] Memory usage stable during continuous updates

## Quality Gates (Enforced by Guardian Agents)
1. **test-guardian**: Blocks without 100% coverage
2. **performance-monitor**: Blocks slow chart updates (>100ms)
3. **memory-monitor**: Blocks memory leaks
4. **data-validator**: Blocks invalid data handling
5. **ui-visual-validator**: Blocks visual regressions
6. **frontend-code-quality**: Blocks code smells

## Risk Mitigation
- **Invalid data**: Comprehensive validation and sanitization
- **Memory leaks**: Sliding window data management
- **Performance issues**: Optimized update frequency and animations
- **Chart rendering failures**: Error boundaries and fallbacks
- **Data synchronization**: Atomic updates and rollback capability
- **Browser compatibility**: Chart.js version compatibility testing

## Coordination with Other Phases
- **Phase 3a**: Uses GraphManager foundation and chart setup
- **Phase 2a/2b**: Consumes API data from rate fetcher
- **Phase 4a/4b**: Provides data foundation for time range filtering
- **Phase 5a/5b**: Provides data foundation for statistical overlays

---
**REMEMBER**: This Phase 3b is atomic - only real-time data rendering. Time range selection and statistical overlays are handled in later phases.