# USD/JPY Tracker - Phase 4b: Data Filtering Logic PRP

## Project Overview
**Goal**: Implement data filtering logic to display chart data based on selected time ranges, integrating with the UI components from Phase 4a.

**Phase 4b Scope (3-4 hours max)**:
- Connect time range selector to chart data filtering
- Implement time-based data filtering algorithms
- Add chart axis and display updates for different time ranges
- Optimize performance for large datasets
- 100% test coverage across ALL test types

## Dependencies
- Phase 1 Foundation must be completed and passing all tests
- Phase 2a (Backend API) and 2b (Frontend Integration) must be completed
- Phase 3a (Graph Library Setup) and 3b (Graph Rendering) must be completed
- Phase 4a (Time Range UI) must be completed
- Parallel with Phase 4a (Time Range UI)

## Technical Specifications

### 1. Enhanced Graph Manager (`src/graph-manager.js` - updates)
```javascript
// Add these methods to existing GraphManager class

class GraphManager {
    // ... existing constructor and methods ...
    
    constructor(canvasId, options = {}) {
        // ... existing constructor code ...
        
        // Data filtering properties
        this.filteredData = [];
        this.currentTimeRange = '1m'; // Default to 1 month
        this.timeRangeConfigs = {
            '1d': { duration: 24 * 60 * 60 * 1000, maxPoints: 288 }, // 5-min intervals
            '1w': { duration: 7 * 24 * 60 * 60 * 1000, maxPoints: 168 }, // 1-hour intervals
            '1m': { duration: 30 * 24 * 60 * 60 * 1000, maxPoints: 720 }, // 1-hour intervals
            '3m': { duration: 90 * 24 * 60 * 60 * 1000, maxPoints: 360 }, // 6-hour intervals
            '6m': { duration: 180 * 24 * 60 * 60 * 1000, maxPoints: 360 }, // 12-hour intervals
            '1y': { duration: 365 * 24 * 60 * 60 * 1000, maxPoints: 365 } // 1-day intervals
        };
        
        // Update chart configuration for time-based filtering
        this.config.options.scales.x.adapters = {
            date: {
                locale: 'en-US'
            }
        };
    }
    
    // Time range filtering methods
    setTimeRange(range) {
        if (!this.timeRangeConfigs[range]) {
            console.error(`Invalid time range: ${range}`);
            return false;
        }
        
        const previousRange = this.currentTimeRange;
        this.currentTimeRange = range;
        
        try {
            // Filter data for new time range
            this.applyTimeFilter();
            
            // Update chart display
            this.updateChartForTimeRange(range);
            
            console.log(`Time range updated: ${previousRange} -> ${range}`);
            return true;
        } catch (error) {
            console.error('Failed to set time range:', error);
            this.currentTimeRange = previousRange; // Rollback
            return false;
        }
    }
    
    applyTimeFilter() {
        if (this.dataPoints.length === 0) {
            this.filteredData = [];
            return;
        }
        
        const config = this.timeRangeConfigs[this.currentTimeRange];
        const now = new Date();
        const startTime = new Date(now.getTime() - config.duration);
        
        // Filter data points within time range
        const timeFilteredData = this.dataPoints.filter(point => {
            return point.x >= startTime && point.x <= now;
        });
        
        // Apply data point density reduction if needed
        this.filteredData = this.reduceDataDensity(timeFilteredData, config.maxPoints);
        
        console.log(`Filtered ${this.dataPoints.length} points to ${this.filteredData.length} for range ${this.currentTimeRange}`);
    }
    
    reduceDataDensity(data, maxPoints) {
        if (data.length <= maxPoints) {
            return [...data];
        }
        
        // Sort by timestamp
        const sortedData = [...data].sort((a, b) => a.x - b.x);
        
        // Calculate interval for point selection
        const interval = Math.floor(sortedData.length / maxPoints);
        const reducedData = [];
        
        // Select points at regular intervals
        for (let i = 0; i < sortedData.length; i += interval) {
            reducedData.push(sortedData[i]);
        }
        
        // Always include the most recent point
        const lastPoint = sortedData[sortedData.length - 1];
        if (reducedData[reducedData.length - 1] !== lastPoint) {
            reducedData.push(lastPoint);
        }
        
        return reducedData;
    }
    
    updateChartForTimeRange(range) {
        if (!this.chart) {
            return;
        }
        
        try {
            // Update chart data with filtered data
            this.chart.data.labels = this.filteredData.map(point => point.x);
            this.chart.data.datasets[0].data = this.filteredData;
            
            // Update time scale configuration
            this.updateTimeScale(range);
            
            // Update Y-axis for filtered data
            if (this.filteredData.length > 0) {
                this.updateYAxisScale(this.filteredData);
            }
            
            // Trigger chart update
            this.chart.update(this.animationEnabled ? 'active' : 'none');
        } catch (error) {
            console.error('Failed to update chart for time range:', error);
        }
    }
    
    updateTimeScale(range) {
        if (!this.chart || !this.chart.options.scales.x) {
            return;
        }
        
        const timeConfig = {
            '1d': {
                unit: 'hour',
                stepSize: 4,
                displayFormats: { hour: 'HH:mm' },
                tooltipFormat: 'MMM dd, HH:mm'
            },
            '1w': {
                unit: 'day',
                stepSize: 1,
                displayFormats: { day: 'MMM dd' },
                tooltipFormat: 'MMM dd, HH:mm'
            },
            '1m': {
                unit: 'day',
                stepSize: 5,
                displayFormats: { day: 'MMM dd' },
                tooltipFormat: 'MMM dd, yyyy'
            },
            '3m': {
                unit: 'week',
                stepSize: 2,
                displayFormats: { week: 'MMM dd' },
                tooltipFormat: 'MMM dd, yyyy'
            },
            '6m': {
                unit: 'month',
                stepSize: 1,
                displayFormats: { month: 'MMM yyyy' },
                tooltipFormat: 'MMM dd, yyyy'
            },
            '1y': {
                unit: 'month',
                stepSize: 2,
                displayFormats: { month: 'MMM yyyy' },
                tooltipFormat: 'MMM yyyy'
            }
        };
        
        const config = timeConfig[range];
        if (config) {
            this.chart.options.scales.x.time.unit = config.unit;
            this.chart.options.scales.x.time.stepSize = config.stepSize;
            this.chart.options.scales.x.time.displayFormats = config.displayFormats;
            
            // Update tooltip format
            this.chart.options.plugins.tooltip.callbacks.title = function(context) {
                const date = new Date(context[0].label);
                return date.toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit'
                });
            };
        }
    }
    
    getCurrentTimeRange() {
        return this.currentTimeRange;
    }
    
    getFilteredDataCount() {
        return this.filteredData.length;
    }
    
    getFilteredData() {
        return [...this.filteredData];
    }
    
    getTimeRangeInfo() {
        if (this.filteredData.length === 0) {
            return { start: null, end: null, duration: 0, points: 0 };
        }
        
        const sortedData = [...this.filteredData].sort((a, b) => a.x - b.x);
        const start = sortedData[0].x;
        const end = sortedData[sortedData.length - 1].x;
        const duration = end - start;
        
        return { 
            start, 
            end, 
            duration, 
            points: this.filteredData.length,
            range: this.currentTimeRange
        };
    }
    
    // Override addDataPoint to trigger filtering
    addDataPoint(timestamp, rate) {
        const success = super.addDataPoint(timestamp, rate);
        
        if (success) {
            // Re-apply current time filter
            this.applyTimeFilter();
            this.updateChartForTimeRange(this.currentTimeRange);
        }
        
        return success;
    }
    
    // Enhanced data export
    exportData() {
        return {
            allDataPoints: [...this.dataPoints],
            filteredData: [...this.filteredData],
            timeRange: this.currentTimeRange,
            timeRangeInfo: this.getTimeRangeInfo(),
            lastUpdate: this.lastUpdate,
            currentRate: this.getCurrentRate()
        };
    }
}
```

### 2. Data Filter Service (`src/data-filter.js`)
```javascript
class DataFilter {
    constructor() {
        this.filterStrategies = {
            time: this.timeFilter.bind(this),
            density: this.densityFilter.bind(this),
            outlier: this.outlierFilter.bind(this)
        };
    }
    
    // Time-based filtering
    timeFilter(data, options) {
        const { startTime, endTime } = options;
        
        if (!startTime && !endTime) {
            return data;
        }
        
        return data.filter(point => {
            const pointTime = new Date(point.x);
            
            if (startTime && pointTime < new Date(startTime)) {
                return false;
            }
            
            if (endTime && pointTime > new Date(endTime)) {
                return false;
            }
            
            return true;
        });
    }
    
    // Data density reduction
    densityFilter(data, options) {
        const { maxPoints = 1000, algorithm = 'interval' } = options;
        
        if (data.length <= maxPoints) {
            return data;
        }
        
        switch (algorithm) {
            case 'interval':
                return this.intervalReduction(data, maxPoints);
            case 'average':
                return this.averageReduction(data, maxPoints);
            case 'significant':
                return this.significantPointReduction(data, maxPoints);
            default:
                return this.intervalReduction(data, maxPoints);
        }
    }
    
    intervalReduction(data, maxPoints) {
        const sortedData = [...data].sort((a, b) => a.x - b.x);
        const interval = Math.floor(sortedData.length / maxPoints);
        const reducedData = [];
        
        for (let i = 0; i < sortedData.length; i += interval) {
            reducedData.push(sortedData[i]);
        }
        
        return reducedData;
    }
    
    averageReduction(data, maxPoints) {
        const sortedData = [...data].sort((a, b) => a.x - b.x);
        const groupSize = Math.ceil(sortedData.length / maxPoints);
        const reducedData = [];
        
        for (let i = 0; i < sortedData.length; i += groupSize) {
            const group = sortedData.slice(i, i + groupSize);
            const avgRate = group.reduce((sum, point) => sum + point.y, 0) / group.length;
            const midTime = new Date((group[0].x.getTime() + group[group.length - 1].x.getTime()) / 2);
            
            reducedData.push({ x: midTime, y: avgRate });
        }
        
        return reducedData;
    }
    
    significantPointReduction(data, maxPoints) {
        if (data.length <= maxPoints) {
            return data;
        }
        
        const sortedData = [...data].sort((a, b) => a.x - b.x);
        const significantPoints = [sortedData[0]]; // Always include first point
        
        // Calculate rate of change for each point
        const rateChanges = [];
        for (let i = 1; i < sortedData.length - 1; i++) {
            const prev = sortedData[i - 1];
            const curr = sortedData[i];
            const next = sortedData[i + 1];
            
            const change1 = Math.abs(curr.y - prev.y);
            const change2 = Math.abs(next.y - curr.y);
            const significance = (change1 + change2) / 2;
            
            rateChanges.push({ index: i, significance, point: curr });
        }
        
        // Sort by significance and take top points
        rateChanges.sort((a, b) => b.significance - a.significance);
        const topPoints = rateChanges.slice(0, maxPoints - 2).map(item => item.point);
        
        significantPoints.push(...topPoints);
        significantPoints.push(sortedData[sortedData.length - 1]); // Always include last point
        
        // Sort by time
        return significantPoints.sort((a, b) => a.x - b.x);
    }
    
    // Outlier detection and removal
    outlierFilter(data, options) {
        const { threshold = 3, method = 'zscore' } = options;
        
        if (data.length < 10) {
            return data; // Not enough data for outlier detection
        }
        
        const rates = data.map(point => point.y);
        
        switch (method) {
            case 'zscore':
                return this.zscoreOutlierFilter(data, rates, threshold);
            case 'iqr':
                return this.iqrOutlierFilter(data, rates);
            default:
                return this.zscoreOutlierFilter(data, rates, threshold);
        }
    }
    
    zscoreOutlierFilter(data, rates, threshold) {
        const mean = rates.reduce((sum, rate) => sum + rate, 0) / rates.length;
        const stdDev = Math.sqrt(rates.reduce((sum, rate) => sum + Math.pow(rate - mean, 2), 0) / rates.length);
        
        return data.filter((point, index) => {
            const zscore = Math.abs((rates[index] - mean) / stdDev);
            return zscore <= threshold;
        });
    }
    
    iqrOutlierFilter(data, rates) {
        const sortedRates = [...rates].sort((a, b) => a - b);
        const q1Index = Math.floor(sortedRates.length * 0.25);
        const q3Index = Math.floor(sortedRates.length * 0.75);
        const q1 = sortedRates[q1Index];
        const q3 = sortedRates[q3Index];
        const iqr = q3 - q1;
        const lowerBound = q1 - 1.5 * iqr;
        const upperBound = q3 + 1.5 * iqr;
        
        return data.filter((point, index) => {
            return rates[index] >= lowerBound && rates[index] <= upperBound;
        });
    }
    
    // Apply multiple filters in sequence
    applyFilters(data, filters) {
        let filteredData = [...data];
        
        filters.forEach(filter => {
            const { type, options = {} } = filter;
            
            if (this.filterStrategies[type]) {
                filteredData = this.filterStrategies[type](filteredData, options);
            } else {
                console.warn(`Unknown filter type: ${type}`);
            }
        });
        
        return filteredData;
    }
}
```

### 3. Updated App Integration (`src/app.js` - updates)
```javascript
// Add to existing USDJPYApp class

class USDJPYApp {
    constructor() {
        // ... existing constructor code ...
        
        // Add time range selector
        this.timeRangeSelector = new TimeRangeSelector('chart-container', {
            onRangeChange: (range, previousRange, config) => {
                this.handleTimeRangeChange(range, previousRange, config);
            }
        });
        
        // Add data filter service
        this.dataFilter = new DataFilter();
    }
    
    async initialize() {
        try {
            // ... existing initialization code ...
            
            // Initialize time range selector
            this.timeRangeSelector.initialize();
            
            // Set initial time range on graph
            if (this.graphManager && this.graphManager.isReady()) {
                this.graphManager.setTimeRange(this.timeRangeSelector.getActiveRange());
            }
            
            console.log('USD/JPY App with time filtering initialized successfully');
        } catch (error) {
            console.error('App initialization failed:', error);
            this.updateApiStatus('Initialization failed', 'error');
        }
    }
    
    handleTimeRangeChange(range, previousRange, config) {
        try {
            console.log(`Time range changing: ${previousRange} -> ${range}`);
            
            // Disable selector during update
            this.timeRangeSelector.setDisabled(true);
            
            // Update chart with new time range
            if (this.graphManager && this.graphManager.isReady()) {
                const success = this.graphManager.setTimeRange(range);
                
                if (success) {
                    // Update chart statistics
                    this.updateChartStats();
                    console.log(`Time range updated successfully to ${range}`);
                } else {
                    console.error(`Failed to update time range to ${range}`);
                    // Revert selector to previous range
                    this.timeRangeSelector.selectRange(previousRange);
                }
            }
            
            // Re-enable selector
            setTimeout(() => {
                this.timeRangeSelector.setDisabled(false);
            }, 100);
            
        } catch (error) {
            console.error('Time range change failed:', error);
            this.timeRangeSelector.setDisabled(false);
        }
    }
    
    updateChartStats() {
        if (this.chartStats && this.graphManager) {
            const timeRangeInfo = this.graphManager.getTimeRangeInfo();
            const currentRange = this.graphManager.getCurrentTimeRange();
            
            // Update statistics display
            this.chartStats.updateStats({
                dataPoints: timeRangeInfo.points,
                timeRange: currentRange,
                duration: timeRangeInfo.duration
            });
        }
    }
    
    // Enhanced destroy method
    destroy() {
        this.rateFetcher.stopAutoRefresh();
        this.wakeLockManager.release();
        if (this.graphManager) {
            this.graphManager.destroy();
        }
        if (this.timeRangeSelector) {
            this.timeRangeSelector.destroy();
        }
        if (this.chartStats) {
            this.chartStats.destroy();
        }
    }
}
```

## Testing Requirements (100% Coverage Mandatory)

### Test Types Required (ALL must reach 100%):

1. **Unit Tests** (`tests/unit/data-filtering.test.js`)
   - Time range filtering algorithms
   - Data density reduction
   - Outlier detection and filtering
   - Chart scale updates
   - Performance optimization
   - Edge cases and boundary conditions

2. **Unit Tests** (`tests/unit/data-filter.test.js`)
   - DataFilter class methods
   - Filter strategy implementations
   - Multiple filter combinations
   - Invalid data handling

3. **Integration Tests** (`tests/integration/time-range-filtering.test.js`)
   - Time range selector to chart integration
   - Data flow from API to filtered display
   - Chart updates on range changes
   - Performance with large datasets

4. **Browser Tests** (`tests/browser/time-filtering.spec.ts`)
   - Time range selection in browser
   - Chart updates after range changes
   - Visual feedback during filtering
   - Performance in real browser environment

5. **Performance Tests** (`tests/performance/filtering-performance.test.js`)
   - Large dataset filtering performance
   - Memory usage during filtering
   - Chart update performance
   - Algorithm efficiency comparison

6. **Data Validation Tests** (`tests/unit/filter-validation.test.js`)
   - Data integrity after filtering
   - Time boundary accuracy
   - Rate value preservation
   - Timestamp ordering

7. **E2E Tests** (`tests/e2e/time-range-workflow.test.js`)
   - Complete time range selection workflow
   - Chart behavior with different ranges
   - Data persistence across range changes
   - Error recovery scenarios

8. **Algorithm Tests** (`tests/unit/filtering-algorithms.test.js`)
   - Density reduction accuracy
   - Outlier detection effectiveness
   - Significant point selection
   - Time scale calculations

## File Structure
```
usd-jpy-tracker/
├── src/
│   ├── index.html (unchanged from 4a)
│   ├── styles.css (unchanged from 4a)
│   ├── wake-lock.js (unchanged)
│   ├── rate-fetcher.js (unchanged)
│   ├── graph-manager.js (enhanced)
│   ├── time-range-selector.js (unchanged)
│   ├── data-filter.js (new)
│   ├── chart-stats.js (unchanged)
│   └── app.js (enhanced)
├── tests/
│   ├── unit/
│   │   ├── data-filtering.test.js
│   │   ├── data-filter.test.js
│   │   ├── filter-validation.test.js
│   │   └── filtering-algorithms.test.js
│   ├── integration/
│   │   └── time-range-filtering.test.js
│   ├── browser/
│   │   └── time-filtering.spec.ts
│   ├── performance/
│   │   └── filtering-performance.test.js
│   └── e2e/
│       └── time-range-workflow.test.js
└── package.json (unchanged)
```

## Parallel Agent Execution Plan

### Phase 4b: Data Filtering Implementation (6 agents - parallel)
1. **javascript-pro**: Enhance GraphManager with filtering logic
2. **data-engineer**: Create DataFilter service class
3. **frontend-developer**: Integrate time range selector with filtering
4. **performance-engineer**: Optimize filtering algorithms
5. **backend-developer**: Implement chart scale updates
6. **ui-developer-agent**: Update app integration

### Phase 4b: Testing Suite (8 agents - parallel)
1. **test-automator**: Generate unit tests for filtering logic
2. **data-validator**: Data validation and integrity tests
3. **performance-tester**: Algorithm performance tests
4. **frontend-test-agent**: Integration tests
5. **test-valid-endpoints**: Browser tests
6. **test-guardian**: E2E workflow tests
7. **algorithm-tester**: Filtering algorithm tests
8. **test-guardian-enforced**: Coverage enforcement

## Data Filtering Algorithms

### Time-Based Filtering
- **1 Day**: Last 24 hours, 5-minute intervals (288 max points)
- **1 Week**: Last 7 days, 1-hour intervals (168 max points)
- **1 Month**: Last 30 days, 1-hour intervals (720 max points)
- **3 Months**: Last 90 days, 6-hour intervals (360 max points)
- **6 Months**: Last 180 days, 12-hour intervals (360 max points)
- **1 Year**: Last 365 days, 1-day intervals (365 max points)

### Density Reduction Strategies
1. **Interval Reduction**: Take every Nth point
2. **Average Reduction**: Group points and average rates
3. **Significant Point**: Select points with highest rate changes

### Performance Optimizations
- Lazy filtering (filter on demand)
- Cached filtered results
- Efficient array operations
- Memory management for large datasets

## Success Criteria
- [ ] Time range selector triggers chart data filtering
- [ ] Chart displays correct data for each time range
- [ ] Chart axes update appropriately for time ranges
- [ ] Data density reduction works without losing trends
- [ ] Performance remains smooth with large datasets
- [ ] Memory usage stable during filtering operations
- [ ] Chart tooltips show correct time formats
- [ ] Statistics update to reflect filtered data
- [ ] 100% test coverage across ALL test types
- [ ] All tests passing (0 failures)
- [ ] Performance benchmarks met (<200ms filtering)
- [ ] Algorithm accuracy validated
- [ ] Data integrity maintained

## Quality Gates (Enforced by Guardian Agents)
1. **test-guardian**: Blocks without 100% coverage
2. **performance-monitor**: Blocks slow filtering operations (>200ms)
3. **data-validator**: Blocks data integrity issues
4. **algorithm-validator**: Blocks inaccurate filtering
5. **memory-monitor**: Blocks memory leaks
6. **frontend-code-quality**: Blocks code smells

## Risk Mitigation
- **Performance degradation**: Optimized algorithms and caching
- **Data loss during filtering**: Comprehensive validation tests
- **Memory leaks**: Proper cleanup and array management
- **Inaccurate filtering**: Multiple algorithm strategies
- **Chart rendering failures**: Error boundaries and fallbacks
- **Large dataset handling**: Streaming and chunked processing

## Coordination with Other Phases
- **Phase 4a**: Uses TimeRangeSelector component and events
- **Phase 3a/3b**: Extends GraphManager and chart rendering
- **Phase 2a/2b**: Consumes API data for filtering
- **Phase 5a/5b**: Provides filtered data foundation for statistical calculations

---
**REMEMBER**: This Phase 4b is atomic - only data filtering logic and chart integration. UI components are handled in Phase 4a, and statistical overlays are handled in Phase 5a/5b.