/**
 * Custom Jest Matchers for USD/JPY Tracker Testing
 * Provides domain-specific testing utilities
 */

// Custom matchers for exchange rate testing
expect.extend({
  // Validate exchange rate data structure
  toBeValidExchangeRate(received) {
    const isObject = received && typeof received === 'object';
    const hasRate = typeof received.rate === 'number' && received.rate > 0;
    const hasTimestamp = received.timestamp && !isNaN(Date.parse(received.timestamp));
    const hasSource = typeof received.source === 'string' && received.source.length > 0;
    const hasCurrencyPair = received.currency_pair === 'USD/JPY';
    
    const isValid = isObject && hasRate && hasTimestamp && hasSource && hasCurrencyPair;
    
    return {
      pass: isValid,
      message: () => {
        if (!isValid) {
          const missing = [];
          if (!isObject) missing.push('must be an object');
          if (!hasRate) missing.push('must have valid rate (positive number)');
          if (!hasTimestamp) missing.push('must have valid timestamp');
          if (!hasSource) missing.push('must have source string');
          if (!hasCurrencyPair) missing.push('must have currency_pair "USD/JPY"');
          
          return `Expected valid exchange rate object. Issues: ${missing.join(', ')}`;
        }
        return 'Exchange rate object is valid';
      }
    };
  },
  
  // Validate exchange rate is within reasonable range
  toBeReasonableExchangeRate(received, min = 100, max = 200) {
    const rate = typeof received === 'object' ? received.rate : received;
    const isNumber = typeof rate === 'number';
    const isInRange = isNumber && rate >= min && rate <= max;
    
    return {
      pass: isInRange,
      message: () => isInRange
        ? `Exchange rate ${rate} is within reasonable range (${min}-${max})`
        : `Exchange rate ${rate} is outside reasonable range (${min}-${max})`
    };
  },
  
  // Validate timestamp is recent
  toBeRecentTimestamp(received, maxAgeMs = 24 * 60 * 60 * 1000) { // 24 hours default
    const timestamp = typeof received === 'object' ? received.timestamp : received;
    const date = new Date(timestamp);
    const now = new Date();
    const age = now.getTime() - date.getTime();
    const isRecent = age <= maxAgeMs && age >= 0;
    
    return {
      pass: isRecent,
      message: () => isRecent
        ? `Timestamp ${timestamp} is recent (${Math.round(age / 1000)}s ago)`
        : `Timestamp ${timestamp} is not recent (${Math.round(age / 1000)}s ago, max: ${Math.round(maxAgeMs / 1000)}s)`
    };
  },
  
  // Validate API response structure
  toBeValidApiResponse(received) {
    const isObject = received && typeof received === 'object';
    const hasStatus = typeof received.status === 'string';
    const hasValidStatus = ['success', 'error'].includes(received.status);
    const hasData = received.status === 'success' ? !!received.data : true;
    const hasMessage = received.status === 'error' ? typeof received.message === 'string' : true;
    
    const isValid = isObject && hasStatus && hasValidStatus && hasData && hasMessage;
    
    return {
      pass: isValid,
      message: () => {
        if (!isValid) {
          const issues = [];
          if (!isObject) issues.push('must be an object');
          if (!hasStatus) issues.push('must have status field');
          if (!hasValidStatus) issues.push('status must be "success" or "error"');
          if (!hasData) issues.push('success responses must have data');
          if (!hasMessage) issues.push('error responses must have message');
          
          return `Expected valid API response. Issues: ${issues.join(', ')}`;
        }
        return 'API response is valid';
      }
    };
  },
  
  // Validate WebSocket message
  toBeValidWebSocketMessage(received) {
    const isObject = received && typeof received === 'object';
    const hasType = typeof received.type === 'string';
    const hasPayload = received.payload !== undefined;
    const hasTimestamp = received.timestamp && !isNaN(Date.parse(received.timestamp));
    
    const isValid = isObject && hasType && hasPayload && hasTimestamp;
    
    return {
      pass: isValid,
      message: () => isValid
        ? 'WebSocket message is valid'
        : 'WebSocket message is invalid (must have type, payload, and timestamp)'
    };
  },
  
  // Performance testing matcher
  toBePerformant(received, maxTime = 1000) {
    const time = typeof received === 'object' ? received.responseTime : received;
    const isPerformant = typeof time === 'number' && time <= maxTime;
    
    return {
      pass: isPerformant,
      message: () => isPerformant
        ? `Response time ${time}ms is performant (≤${maxTime}ms)`
        : `Response time ${time}ms is not performant (>${maxTime}ms)`
    };
  },
  
  // Security testing matcher
  toHaveSecurityHeaders(received) {
    const headers = received.headers || received;
    const requiredHeaders = [
      'x-content-type-options',
      'x-frame-options',
      'x-xss-protection',
      'strict-transport-security'
    ];
    
    const missingHeaders = requiredHeaders.filter(header => {
      const value = typeof headers.get === 'function' 
        ? headers.get(header)
        : headers[header] || headers[header.toLowerCase()];
      return !value;
    });
    
    return {
      pass: missingHeaders.length === 0,
      message: () => missingHeaders.length === 0
        ? 'All required security headers are present'
        : `Missing security headers: ${missingHeaders.join(', ')}`
    };
  },
  
  // Accessibility testing matcher
  toBeAccessibleElement(received) {
    // Basic accessibility checks
    const element = received;
    const hasAriaLabel = element.ariaLabel || element.getAttribute?.('aria-label');
    const hasAriaRole = element.role || element.getAttribute?.('role');
    const hasTabIndex = element.tabIndex !== undefined || element.getAttribute?.('tabindex');
    const hasProperTag = ['button', 'a', 'input', 'textarea', 'select'].includes(element.tagName?.toLowerCase());
    
    // Element should either have proper semantic tag or ARIA attributes
    const isAccessible = hasProperTag || (hasAriaLabel && hasAriaRole);
    
    return {
      pass: isAccessible,
      message: () => isAccessible
        ? 'Element has proper accessibility attributes'
        : 'Element lacks proper accessibility attributes (needs semantic tag or ARIA label/role)'
    };
  },
  
  // Coverage testing matcher
  toHaveFullCoverage(received, threshold = 100) {
    const coverage = received.coverage || received;
    const metrics = ['lines', 'functions', 'branches', 'statements'];
    const insufficientMetrics = metrics.filter(metric => 
      !coverage[metric] || coverage[metric] < threshold
    );
    
    return {
      pass: insufficientMetrics.length === 0,
      message: () => insufficientMetrics.length === 0
        ? `Coverage meets ${threshold}% threshold for all metrics`
        : `Coverage below ${threshold}% for: ${insufficientMetrics.join(', ')}`
    };
  },
  
  // Error handling matcher
  toHandleErrorsGracefully(received) {
    const hasErrorHandler = typeof received.catch === 'function' || received.error;
    const hasErrorMessage = received.error ? typeof received.error.message === 'string' : true;
    const hasErrorCode = received.error ? typeof received.error.code === 'string' : true;
    
    const handlesErrors = hasErrorHandler && hasErrorMessage && hasErrorCode;
    
    return {
      pass: handlesErrors,
      message: () => handlesErrors
        ? 'Function handles errors gracefully'
        : 'Function does not handle errors gracefully'
    };
  },
  
  // Load testing matcher
  toHandleLoad(received, maxUsers = 100, maxResponseTime = 2000) {
    const { users, averageResponseTime, errorRate } = received;
    const canHandleUsers = users <= maxUsers;
    const hasGoodPerformance = averageResponseTime <= maxResponseTime;
    const hasLowErrorRate = errorRate <= 0.01; // 1% error rate threshold
    
    const canHandleLoad = canHandleUsers && hasGoodPerformance && hasLowErrorRate;
    
    return {
      pass: canHandleLoad,
      message: () => {
        if (canHandleLoad) {
          return `System handles load well (${users} users, ${averageResponseTime}ms avg, ${Math.round(errorRate * 100)}% errors)`;
        }
        const issues = [];
        if (!canHandleUsers) issues.push(`too many users (${users} > ${maxUsers})`);
        if (!hasGoodPerformance) issues.push(`slow response (${averageResponseTime}ms > ${maxResponseTime}ms)`);
        if (!hasLowErrorRate) issues.push(`high error rate (${Math.round(errorRate * 100)}% > 1%)`);
        return `System cannot handle load: ${issues.join(', ')}`;
      }
    };
  }
});

// Export for use in tests
export default expect;