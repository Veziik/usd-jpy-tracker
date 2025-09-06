# USD/JPY Tracker - Phase 5a: Statistical Calculations PRP

## Project Overview
**Goal**: Implement statistical calculation algorithms for 30-day running average and ±1 standard deviation bands based on filtered chart data.

**Phase 5a Scope (3-4 hours max)**:
- Create StatisticsCalculator class for mathematical operations
- Implement 30-day rolling average calculation
- Implement standard deviation calculation with configurable periods
- Add data validation and error handling for statistical computations
- 100% test coverage across ALL test types

## Dependencies
- Phase 1 Foundation must be completed and passing all tests
- Phase 2a (Backend API) and 2b (Frontend Integration) must be completed
- Phase 3a (Graph Library Setup) and 3b (Graph Rendering) must be completed
- Phase 4a (Time Range UI) and 4b (Data Filtering) must be completed
- Parallel with Phase 5b (Statistical Overlay Rendering)

## Technical Specifications

### 1. Statistics Calculator Class (`src/statistics-calculator.js`)
```javascript
class StatisticsCalculator {
    constructor(options = {}) {
        this.defaultPeriod = options.defaultPeriod || 30; // 30-day default
        this.minDataPoints = options.minDataPoints || 2;
        this.precision = options.precision || 4; // Decimal places
        
        // Cache for performance optimization
        this.cache = new Map();
        this.cacheEnabled = options.cacheEnabled !== false;
        this.maxCacheSize = options.maxCacheSize || 100;
    }
    
    // 30-day rolling average calculation
    calculateMovingAverage(data, period = this.defaultPeriod) {
        if (!Array.isArray(data) || data.length === 0) {
            return [];
        }
        
        if (data.length < this.minDataPoints) {
            console.warn('Insufficient data points for moving average calculation');
            return [];
        }
        
        // Check cache first
        const cacheKey = this.getCacheKey('movingAverage', data, period);
        if (this.cacheEnabled && this.cache.has(cacheKey)) {
            return this.cache.get(cacheKey);
        }
        
        try {
            const movingAverages = [];
            
            // Sort data by timestamp
            const sortedData = [...data].sort((a, b) => new Date(a.x) - new Date(b.x));
            
            for (let i = 0; i < sortedData.length; i++) {
                // Get the window of data points
                const windowStart = Math.max(0, i - period + 1);
                const window = sortedData.slice(windowStart, i + 1);
                
                // Calculate average for this window
                const sum = window.reduce((acc, point) => acc + point.y, 0);
                const average = sum / window.length;
                
                movingAverages.push({
                    x: sortedData[i].x,
                    y: this.roundToPrecision(average)
                });
            }
            
            // Cache result
            this.updateCache(cacheKey, movingAverages);
            
            return movingAverages;
        } catch (error) {
            console.error('Error calculating moving average:', error);
            return [];
        }
    }
    
    // Standard deviation calculation
    calculateStandardDeviation(data, period = this.defaultPeriod) {
        if (!Array.isArray(data) || data.length === 0) {
            return [];
        }
        
        if (data.length < this.minDataPoints) {
            console.warn('Insufficient data points for standard deviation calculation');
            return [];
        }
        
        // Check cache first
        const cacheKey = this.getCacheKey('standardDeviation', data, period);
        if (this.cacheEnabled && this.cache.has(cacheKey)) {
            return this.cache.get(cacheKey);
        }
        
        try {
            const standardDeviations = [];
            
            // Sort data by timestamp
            const sortedData = [...data].sort((a, b) => new Date(a.x) - new Date(b.x));
            
            for (let i = 0; i < sortedData.length; i++) {
                // Get the window of data points
                const windowStart = Math.max(0, i - period + 1);
                const window = sortedData.slice(windowStart, i + 1);
                
                if (window.length < 2) {
                    standardDeviations.push({
                        x: sortedData[i].x,
                        y: 0
                    });
                    continue;
                }
                
                // Calculate mean
                const mean = window.reduce((acc, point) => acc + point.y, 0) / window.length;
                
                // Calculate variance
                const variance = window.reduce((acc, point) => {
                    return acc + Math.pow(point.y - mean, 2);
                }, 0) / (window.length - 1); // Sample standard deviation
                
                // Calculate standard deviation
                const stdDev = Math.sqrt(variance);
                
                standardDeviations.push({
                    x: sortedData[i].x,
                    y: this.roundToPrecision(stdDev)
                });
            }
            
            // Cache result
            this.updateCache(cacheKey, standardDeviations);
            
            return standardDeviations;
        } catch (error) {
            console.error('Error calculating standard deviation:', error);
            return [];
        }
    }
    
    // Calculate Bollinger Bands (Moving Average ± Standard Deviation)
    calculateBollingerBands(data, period = this.defaultPeriod, multiplier = 1) {
        if (!Array.isArray(data) || data.length === 0) {
            return { upper: [], lower: [], middle: [] };
        }
        
        // Check cache first
        const cacheKey = this.getCacheKey('bollingerBands', data, period, multiplier);
        if (this.cacheEnabled && this.cache.has(cacheKey)) {
            return this.cache.get(cacheKey);
        }
        
        try {
            const movingAverages = this.calculateMovingAverage(data, period);
            const standardDeviations = this.calculateStandardDeviation(data, period);
            
            if (movingAverages.length !== standardDeviations.length) {
                console.error('Mismatch in moving average and standard deviation data lengths');
                return { upper: [], lower: [], middle: [] };
            }
            
            const upperBand = [];
            const lowerBand = [];
            const middleBand = [...movingAverages];
            
            for (let i = 0; i < movingAverages.length; i++) {
                const avg = movingAverages[i].y;
                const stdDev = standardDeviations[i].y;
                
                upperBand.push({
                    x: movingAverages[i].x,
                    y: this.roundToPrecision(avg + (stdDev * multiplier))
                });
                
                lowerBand.push({
                    x: movingAverages[i].x,
                    y: this.roundToPrecision(avg - (stdDev * multiplier))
                });
            }
            
            const result = {
                upper: upperBand,
                lower: lowerBand,
                middle: middleBand
            };
            
            // Cache result
            this.updateCache(cacheKey, result);
            
            return result;
        } catch (error) {
            console.error('Error calculating Bollinger bands:', error);
            return { upper: [], lower: [], middle: [] };
        }
    }
    
    // Calculate additional statistical metrics
    calculateStatistics(data) {
        if (!Array.isArray(data) || data.length === 0) {
            return null;
        }
        
        try {
            const rates = data.map(point => point.y).sort((a, b) => a - b);
            const n = rates.length;
            
            // Basic statistics
            const min = rates[0];
            const max = rates[n - 1];
            const sum = rates.reduce((acc, rate) => acc + rate, 0);
            const mean = sum / n;
            
            // Median
            const median = n % 2 === 0 
                ? (rates[n / 2 - 1] + rates[n / 2]) / 2
                : rates[Math.floor(n / 2)];
            
            // Variance and Standard Deviation
            const variance = rates.reduce((acc, rate) => acc + Math.pow(rate - mean, 2), 0) / (n - 1);
            const standardDeviation = Math.sqrt(variance);
            
            // Quartiles
            const q1Index = Math.floor(n * 0.25);
            const q3Index = Math.floor(n * 0.75);
            const q1 = rates[q1Index];
            const q3 = rates[q3Index];
            const iqr = q3 - q1;
            
            return {
                count: n,
                min: this.roundToPrecision(min),
                max: this.roundToPrecision(max),
                mean: this.roundToPrecision(mean),
                median: this.roundToPrecision(median),
                standardDeviation: this.roundToPrecision(standardDeviation),
                variance: this.roundToPrecision(variance),
                q1: this.roundToPrecision(q1),
                q3: this.roundToPrecision(q3),
                iqr: this.roundToPrecision(iqr),
                range: this.roundToPrecision(max - min)
            };
        } catch (error) {
            console.error('Error calculating statistics:', error);
            return null;
        }
    }
    
    // Utility methods
    roundToPrecision(value) {
        return Math.round(value * Math.pow(10, this.precision)) / Math.pow(10, this.precision);
    }
    
    getCacheKey(operation, data, ...params) {
        // Create a simple hash-like key
        const dataHash = this.hashData(data);
        return `${operation}_${dataHash}_${params.join('_')}`;
    }
    
    hashData(data) {
        // Simple hash based on data length and first/last values
        if (data.length === 0) return 'empty';
        
        const first = data[0];
        const last = data[data.length - 1];
        return `${data.length}_${first.x}_${first.y}_${last.x}_${last.y}`;
    }
    
    updateCache(key, value) {
        if (!this.cacheEnabled) return;
        
        // Manage cache size
        if (this.cache.size >= this.maxCacheSize) {
            const firstKey = this.cache.keys().next().value;
            this.cache.delete(firstKey);
        }
        
        this.cache.set(key, value);
    }
    
    clearCache() {
        this.cache.clear();
    }
    
    getCacheStats() {
        return {
            size: this.cache.size,
            maxSize: this.maxCacheSize,
            enabled: this.cacheEnabled
        };
    }
    
    // Validate input data
    validateData(data) {
        if (!Array.isArray(data)) {
            return { valid: false, error: 'Data must be an array' };
        }
        
        if (data.length === 0) {
            return { valid: false, error: 'Data array cannot be empty' };
        }
        
        for (let i = 0; i < data.length; i++) {
            const point = data[i];
            
            if (!point || typeof point !== 'object') {
                return { valid: false, error: `Invalid data point at index ${i}` };
            }
            
            if (!point.x || !point.y) {
                return { valid: false, error: `Missing x or y value at index ${i}` };
            }
            
            if (isNaN(point.y)) {
                return { valid: false, error: `Invalid y value at index ${i}` };
            }
            
            // Validate timestamp
            const timestamp = new Date(point.x);
            if (isNaN(timestamp.getTime())) {
                return { valid: false, error: `Invalid timestamp at index ${i}` };
            }
        }
        
        return { valid: true };
    }
    
    // Performance optimization: batch calculations
    calculateBatch(data, calculations = ['movingAverage', 'standardDeviation']) {
        const validation = this.validateData(data);
        if (!validation.valid) {
            console.error('Data validation failed:', validation.error);
            return {};
        }
        
        const results = {};
        
        calculations.forEach(calc => {
            switch (calc) {
                case 'movingAverage':
                    results.movingAverage = this.calculateMovingAverage(data);
                    break;
                case 'standardDeviation':
                    results.standardDeviation = this.calculateStandardDeviation(data);
                    break;
                case 'bollingerBands':
                    results.bollingerBands = this.calculateBollingerBands(data);
                    break;
                case 'statistics':
                    results.statistics = this.calculateStatistics(data);
                    break;
                default:
                    console.warn(`Unknown calculation type: ${calc}`);
            }
        });
        
        return results;
    }
}
```

### 2. Mathematical Utilities (`src/math-utils.js`)
```javascript
class MathUtils {
    // Statistical functions
    static mean(values) {
        if (!Array.isArray(values) || values.length === 0) {
            return NaN;
        }
        return values.reduce((sum, value) => sum + value, 0) / values.length;
    }
    
    static median(values) {
        if (!Array.isArray(values) || values.length === 0) {
            return NaN;
        }
        
        const sorted = [...values].sort((a, b) => a - b);
        const middle = Math.floor(sorted.length / 2);
        
        if (sorted.length % 2 === 0) {
            return (sorted[middle - 1] + sorted[middle]) / 2;
        } else {
            return sorted[middle];
        }
    }
    
    static variance(values, sample = true) {
        if (!Array.isArray(values) || values.length === 0) {
            return NaN;
        }
        
        const mean = MathUtils.mean(values);
        const squaredDifferences = values.map(value => Math.pow(value - mean, 2));
        const divisor = sample ? values.length - 1 : values.length;
        
        return squaredDifferences.reduce((sum, diff) => sum + diff, 0) / divisor;
    }
    
    static standardDeviation(values, sample = true) {
        return Math.sqrt(MathUtils.variance(values, sample));
    }
    
    static percentile(values, percentile) {
        if (!Array.isArray(values) || values.length === 0) {
            return NaN;
        }
        
        const sorted = [...values].sort((a, b) => a - b);
        const index = (percentile / 100) * (sorted.length - 1);
        
        if (Number.isInteger(index)) {
            return sorted[index];
        } else {
            const lower = Math.floor(index);
            const upper = Math.ceil(index);
            const weight = index - lower;
            return sorted[lower] * (1 - weight) + sorted[upper] * weight;
        }
    }
    
    // Time-based calculations
    static daysBetween(date1, date2) {
        const msPerDay = 24 * 60 * 60 * 1000;
        return Math.abs(new Date(date2) - new Date(date1)) / msPerDay;
    }
    
    static isWithinPeriod(timestamp, referenceTime, periodDays) {
        const msPerDay = 24 * 60 * 60 * 1000;
        const periodMs = periodDays * msPerDay;
        return Math.abs(new Date(timestamp) - new Date(referenceTime)) <= periodMs;
    }
    
    // Numerical utilities
    static round(value, decimals = 2) {
        return Math.round(value * Math.pow(10, decimals)) / Math.pow(10, decimals);
    }
    
    static clamp(value, min, max) {
        return Math.min(Math.max(value, min), max);
    }
    
    static interpolate(x, x0, y0, x1, y1) {
        if (x1 === x0) return y0;
        return y0 + (y1 - y0) * ((x - x0) / (x1 - x0));
    }
    
    // Data validation
    static isValidNumber(value) {
        return typeof value === 'number' && !isNaN(value) && isFinite(value);
    }
    
    static sanitizeArray(values) {
        return values.filter(value => MathUtils.isValidNumber(value));
    }
}
```

### 3. Enhanced Graph Manager Integration (`src/graph-manager.js` - additions)
```javascript
// Add these methods to existing GraphManager class

class GraphManager {
    constructor(canvasId, options = {}) {
        // ... existing constructor code ...
        
        // Add statistics calculator
        this.statisticsCalculator = new StatisticsCalculator({
            defaultPeriod: 30,
            precision: 4,
            cacheEnabled: true
        });
        
        // Statistical data storage
        this.statisticalData = {
            movingAverage: [],
            standardDeviation: [],
            bollingerBands: { upper: [], lower: [], middle: [] },
            statistics: null
        };
        
        // Statistical display settings
        this.statisticalSettings = {
            showMovingAverage: true,
            showStandardDeviation: true,
            standardDeviationMultiplier: 1,
            movingAveragePeriod: 30
        };
    }
    
    // Calculate and store statistical data
    updateStatisticalData() {
        if (this.filteredData.length === 0) {
            this.statisticalData = {
                movingAverage: [],
                standardDeviation: [],
                bollingerBands: { upper: [], lower: [], middle: [] },
                statistics: null
            };
            return;
        }
        
        try {
            // Calculate all statistical metrics in batch
            const calculations = this.statisticsCalculator.calculateBatch(
                this.filteredData,
                ['movingAverage', 'standardDeviation', 'bollingerBands', 'statistics']
            );
            
            this.statisticalData = {
                movingAverage: calculations.movingAverage || [],
                standardDeviation: calculations.standardDeviation || [],
                bollingerBands: calculations.bollingerBands || { upper: [], lower: [], middle: [] },
                statistics: calculations.statistics || null
            };
            
            console.log('Statistical data updated:', {
                movingAverage: this.statisticalData.movingAverage.length,
                standardDeviation: this.statisticalData.standardDeviation.length,
                bollingerBands: this.statisticalData.bollingerBands.upper.length
            });
        } catch (error) {
            console.error('Failed to update statistical data:', error);
        }
    }
    
    // Get statistical data
    getStatisticalData() {
        return { ...this.statisticalData };
    }
    
    // Get current statistics
    getCurrentStatistics() {
        return this.statisticalData.statistics;
    }
    
    // Update statistical settings
    updateStatisticalSettings(settings) {
        this.statisticalSettings = { ...this.statisticalSettings, ...settings };
        
        // Update calculator settings if needed
        if (settings.movingAveragePeriod) {
            this.statisticsCalculator.defaultPeriod = settings.movingAveragePeriod;
        }
        
        // Recalculate with new settings
        this.updateStatisticalData();
    }
    
    // Override addDataPoint to update statistics
    addDataPoint(timestamp, rate) {
        const success = super.addDataPoint(timestamp, rate);
        
        if (success) {
            // Re-apply current time filter
            this.applyTimeFilter();
            this.updateChartForTimeRange(this.currentTimeRange);
            
            // Update statistical data
            this.updateStatisticalData();
        }
        
        return success;
    }
    
    // Override setTimeRange to update statistics
    setTimeRange(range) {
        const success = super.setTimeRange(range);
        
        if (success) {
            // Update statistical data for new time range
            this.updateStatisticalData();
        }
        
        return success;
    }
    
    // Enhanced data export with statistics
    exportData() {
        return {
            allDataPoints: [...this.dataPoints],
            filteredData: [...this.filteredData],
            statisticalData: this.getStatisticalData(),
            statisticalSettings: { ...this.statisticalSettings },
            timeRange: this.currentTimeRange,
            timeRangeInfo: this.getTimeRangeInfo(),
            lastUpdate: this.lastUpdate,
            currentRate: this.getCurrentRate()
        };
    }
}
```

## Testing Requirements (100% Coverage Mandatory)

### Test Types Required (ALL must reach 100%):

1. **Unit Tests** (`tests/unit/statistics-calculator.test.js`)
   - Moving average calculations with various periods
   - Standard deviation calculations
   - Bollinger bands calculations
   - Data validation and error handling
   - Cache management
   - Performance optimizations
   - Edge cases (empty data, single points, etc.)

2. **Unit Tests** (`tests/unit/math-utils.test.js`)
   - Statistical function accuracy
   - Time-based calculations
   - Numerical utilities
   - Data validation functions
   - Edge case handling

3. **Algorithm Tests** (`tests/unit/statistical-algorithms.test.js`)
   - Mathematical accuracy of calculations
   - Comparison with known statistical values
   - Performance under different data sizes
   - Memory usage optimization

4. **Integration Tests** (`tests/integration/statistics-integration.test.js`)
   - Integration with GraphManager
   - Statistical data updates with live data
   - Time range filtering impact on statistics
   - Cache performance in real scenarios

5. **Performance Tests** (`tests/performance/statistics-performance.test.js`)
   - Large dataset calculation performance
   - Cache hit/miss ratios
   - Memory usage during calculations
   - Batch calculation efficiency

6. **Accuracy Tests** (`tests/unit/statistical-accuracy.test.js`)
   - Comparison with external statistical libraries
   - Known dataset verification
   - Precision and rounding accuracy
   - Floating point error handling

7. **Data Validation Tests** (`tests/unit/statistics-validation.test.js`)
   - Invalid input handling
   - Data type validation
   - Boundary condition testing
   - Error message accuracy

8. **Cache Tests** (`tests/unit/statistics-cache.test.js`)
   - Cache functionality
   - Cache invalidation
   - Memory management
   - Performance improvements

## File Structure
```
usd-jpy-tracker/
├── src/
│   ├── index.html (unchanged)
│   ├── styles.css (unchanged)
│   ├── wake-lock.js (unchanged)
│   ├── rate-fetcher.js (unchanged)
│   ├── graph-manager.js (enhanced)
│   ├── time-range-selector.js (unchanged)
│   ├── data-filter.js (unchanged)
│   ├── statistics-calculator.js (new)
│   ├── math-utils.js (new)
│   ├── chart-stats.js (unchanged)
│   └── app.js (will be updated in Phase 5b)
├── tests/
│   ├── unit/
│   │   ├── statistics-calculator.test.js
│   │   ├── math-utils.test.js
│   │   ├── statistical-algorithms.test.js
│   │   ├── statistical-accuracy.test.js
│   │   ├── statistics-validation.test.js
│   │   └── statistics-cache.test.js
│   ├── integration/
│   │   └── statistics-integration.test.js
│   └── performance/
│       └── statistics-performance.test.js
└── package.json (unchanged)
```

## Parallel Agent Execution Plan

### Phase 5a: Statistical Calculations Implementation (6 agents - parallel)
1. **data-scientist**: Create StatisticsCalculator class
2. **javascript-pro**: Implement mathematical utility functions
3. **performance-engineer**: Optimize calculation algorithms and caching
4. **data-engineer**: Add data validation and error handling
5. **backend-developer**: Integrate statistics with GraphManager
6. **algorithm-specialist**: Implement advanced statistical methods

### Phase 5a: Testing Suite (8 agents - parallel)
1. **test-automator**: Generate unit tests for calculator
2. **algorithm-tester**: Mathematical accuracy tests
3. **performance-tester**: Performance and memory tests
4. **data-validator**: Data validation tests
5. **test-valid-endpoints**: Integration tests
6. **test-guardian**: Cache functionality tests
7. **precision-tester**: Floating point and rounding tests
8. **test-guardian-enforced**: Coverage enforcement

## Statistical Calculations Specifications

### Moving Average (30-day default)
- **Algorithm**: Simple Moving Average (SMA)
- **Period**: Configurable (default 30 data points)
- **Formula**: SMA = (P1 + P2 + ... + Pn) / n
- **Output**: Array of {x: timestamp, y: average} points

### Standard Deviation
- **Type**: Sample standard deviation
- **Period**: Configurable (default 30 data points)
- **Formula**: σ = √(Σ(xi - μ)² / (n-1))
- **Output**: Array of {x: timestamp, y: stddev} points

### Bollinger Bands
- **Components**: Upper band, Lower band, Middle band (SMA)
- **Formula**: 
  - Upper = SMA + (σ × multiplier)
  - Lower = SMA - (σ × multiplier)
  - Middle = SMA
- **Default Multiplier**: 1 (±1 standard deviation)

### Performance Optimizations
- **Caching**: Results cached with intelligent cache invalidation
- **Batch Processing**: Multiple calculations in single pass
- **Memory Management**: Limited cache size with LRU eviction
- **Data Validation**: Early validation to prevent errors

## Success Criteria
- [ ] StatisticsCalculator class implemented and functional
- [ ] 30-day moving average calculation accurate
- [ ] Standard deviation calculation mathematically correct
- [ ] Bollinger bands calculation working properly
- [ ] Cache system improving performance
- [ ] Data validation preventing errors
- [ ] Integration with GraphManager successful
- [ ] Mathematical accuracy verified against known values
- [ ] 100% test coverage across ALL test types
- [ ] All tests passing (0 failures)
- [ ] Performance benchmarks met (<50ms for 1000 points)
- [ ] Memory usage optimized and stable
- [ ] Precision maintained in calculations

## Quality Gates (Enforced by Guardian Agents)
1. **test-guardian**: Blocks without 100% coverage
2. **algorithm-validator**: Blocks mathematically incorrect calculations
3. **performance-monitor**: Blocks slow calculations (>50ms/1000 points)
4. **precision-validator**: Blocks floating point accuracy issues
5. **memory-monitor**: Blocks memory leaks
6. **data-validator**: Blocks invalid data handling

## Risk Mitigation
- **Mathematical errors**: Comprehensive accuracy testing
- **Performance issues**: Caching and optimization strategies
- **Memory leaks**: Proper cache management
- **Precision loss**: Controlled rounding and validation
- **Invalid data**: Robust validation and error handling
- **Cache invalidation**: Smart cache key generation

## Coordination with Phase 5b
- Provides StatisticsCalculator for Phase 5b rendering
- Statistical data structure ready for visualization
- Cache system optimized for real-time updates
- Integration points prepared for chart overlay rendering
- Performance optimized for continuous calculations

---
**REMEMBER**: This Phase 5a is atomic - only statistical calculation algorithms. Chart rendering and visualization are handled in Phase 5b (parallel execution).