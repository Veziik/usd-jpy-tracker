/**
 * Accessibility Testing Setup
 * Configures axe-core and accessibility testing tools
 */

import { configureAxe } from 'jest-axe';

// Configure axe-core for comprehensive accessibility testing
const axe = configureAxe({
  rules: {
    // Enable all accessibility rules
    'color-contrast': { enabled: true },
    'focus-order-semantics': { enabled: true },
    'keyboard-navigation': { enabled: true },
    'landmark-one-main': { enabled: true },
    'page-has-heading-one': { enabled: true },
    'region': { enabled: true },
    'skip-link': { enabled: true },
    'tabindex': { enabled: true },
    'valid-lang': { enabled: true },
    
    // WCAG 2.1 AA compliance
    'wcag2a': { enabled: true },
    'wcag2aa': { enabled: true },
    'wcag21a': { enabled: true },
    'wcag21aa': { enabled: true },
    
    // Additional accessibility checks
    'aria-allowed-attr': { enabled: true },
    'aria-hidden-focus': { enabled: true },
    'aria-labelledby': { enabled: true },
    'aria-required-attr': { enabled: true },
    'aria-roles': { enabled: true },
    'aria-valid-attr': { enabled: true },
    'aria-valid-attr-value': { enabled: true },
    'button-name': { enabled: true },
    'bypass': { enabled: true },
    'document-title': { enabled: true },
    'duplicate-id': { enabled: true },
    'form-field-multiple-labels': { enabled: true },
    'frame-title': { enabled: true },
    'html-has-lang': { enabled: true },
    'html-lang-valid': { enabled: true },
    'image-alt': { enabled: true },
    'input-image-alt': { enabled: true },
    'label': { enabled: true },
    'link-name': { enabled: true },
    'list': { enabled: true },
    'listitem': { enabled: true },
    'meta-refresh': { enabled: true },
    'meta-viewport': { enabled: true },
    'object-alt': { enabled: true },
    'role-img-alt': { enabled: true },
    'scrollable-region-focusable': { enabled: true },
    'server-side-image-map': { enabled: true },
    'svg-img-alt': { enabled: true },
    'td-headers-attr': { enabled: true },
    'th-has-data-cells': { enabled: true },
    'valid-lang': { enabled: true },
    'video-caption': { enabled: true }
  },
  tags: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'],
  // Include experimental rules for comprehensive coverage
  experimental: true,
  // Check all elements
  includedImpacts: ['minor', 'moderate', 'serious', 'critical']
});

// Global accessibility test utilities
global.a11yTestUtils = {
  // Test element accessibility
  testElementAccessibility: async (element) => {
    const results = await axe(element);
    expect(results).toHaveNoViolations();
    return results;
  },
  
  // Test page accessibility
  testPageAccessibility: async (page) => {
    const results = await axe(page);
    expect(results).toHaveNoViolations();
    
    // Additional checks
    await expect(page).toHaveTitle();
    await expect(page.locator('html')).toHaveAttribute('lang');
    
    return results;
  },
  
  // Test keyboard navigation
  testKeyboardNavigation: async (page, elements) => {
    for (const element of elements) {
      await page.keyboard.press('Tab');
      await expect(element).toBeFocused();
    }
  },
  
  // Test screen reader compatibility
  testScreenReaderSupport: async (element) => {
    // Check for proper ARIA labels
    const hasAriaLabel = await element.getAttribute('aria-label');
    const hasAriaLabelledBy = await element.getAttribute('aria-labelledby');
    const hasAriaDescribedBy = await element.getAttribute('aria-describedby');
    
    expect(hasAriaLabel || hasAriaLabelledBy || hasAriaDescribedBy).toBeTruthy();
  },
  
  // Test color contrast
  testColorContrast: async (element) => {
    const results = await axe(element, {
      rules: {
        'color-contrast': { enabled: true }
      }
    });
    expect(results).toHaveNoViolations();
  },
  
  // Test focus management
  testFocusManagement: async (page, triggerElement, targetElement) => {
    await triggerElement.click();
    await expect(targetElement).toBeFocused();
  }
};

// Custom accessibility matchers
expect.extend({
  toBeAccessible: async (element) => {
    try {
      const results = await axe(element);
      const violations = results.violations;
      
      if (violations.length === 0) {
        return {
          pass: true,
          message: () => 'Element is accessible'
        };
      }
      
      const violationMessages = violations.map(violation => 
        `${violation.id}: ${violation.description}`
      ).join('\n');
      
      return {
        pass: false,
        message: () => `Element has accessibility violations:\n${violationMessages}`
      };
    } catch (error) {
      return {
        pass: false,
        message: () => `Accessibility test failed: ${error.message}`
      };
    }
  },
  
  toHaveProperAriaLabel: async (element) => {
    const ariaLabel = await element.getAttribute('aria-label');
    const ariaLabelledBy = await element.getAttribute('aria-labelledby');
    
    const hasLabel = Boolean(ariaLabel || ariaLabelledBy);
    
    return {
      pass: hasLabel,
      message: () => hasLabel 
        ? 'Element has proper ARIA label'
        : 'Element is missing ARIA label or aria-labelledby'
    };
  }
});

// Setup for accessibility testing environment
beforeEach(() => {
  // Reset accessibility test state
  global.a11yTestState = {
    violationsFound: [],
    testsPassed: 0,
    testsFailed: 0
  };
});

afterEach(() => {
  // Report accessibility test results
  const { violationsFound, testsPassed, testsFailed } = global.a11yTestState;
  
  if (violationsFound.length > 0) {
    console.warn(`Accessibility violations found: ${violationsFound.length}`);
  }
  
  console.log(`Accessibility tests: ${testsPassed} passed, ${testsFailed} failed`);
});

// Export configured axe for use in tests
export { axe };
export default axe;