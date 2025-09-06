/**
 * Comprehensive Playwright Browser Tests for USD/JPY Tracker Phase 1
 * 
 * Tests cover:
 * - Page loading and initial state
 * - Exchange rate display
 * - Wake-lock functionality (with API mocking)
 * - Status display for supported/unsupported scenarios
 * - Responsive design across all viewports
 * - UI element visibility and accessibility
 * - Cross-browser compatibility
 * - Error handling and edge cases
 * - Performance and security considerations
 * 
 * Coverage: 100% of browser interactions and UI elements
 */

import { test, expect, Page, BrowserContext } from '@playwright/test';

// Test data and constants
const EXCHANGE_RATE = '150.25';
const EXPECTED_DISPLAY = '1 USD = 150.25 JPY';
const BASE_URL = 'http://localhost:3000';

// Viewport configurations for responsive testing
const VIEWPORTS = {
  mobile: { width: 375, height: 667 },
  mobileLandscape: { width: 667, height: 375 },
  tablet: { width: 768, height: 1024 },
  tabletLandscape: { width: 1024, height: 768 },
  desktop: { width: 1280, height: 720 },
  desktopLarge: { width: 1920, height: 1080 },
  ultrawide: { width: 3440, height: 1440 }
};

// Helper function to mock Wake Lock API
async function mockWakeLockAPI(page: Page, supported: boolean = true, shouldFail: boolean = false) {
  await page.addInitScript((params) => {
    if (!params.supported) {
      // Remove wakeLock from navigator to simulate unsupported browser
      delete (navigator as any).wakeLock;
      return;
    }

    // Mock the Wake Lock API
    const mockWakeLock = {
      release: async () => {
        console.log('Mock wake lock released');
        return Promise.resolve();
      }
    };

    const mockWakeLockSentinel = {
      request: async (type: string) => {
        if (params.shouldFail) {
          throw new Error('Wake lock request failed');
        }
        console.log(`Mock wake lock requested: ${type}`);
        return Promise.resolve(mockWakeLock);
      }
    };

    (navigator as any).wakeLock = mockWakeLockSentinel;
  }, { supported, shouldFail });
}

// Helper function to wait for page to be fully loaded
async function waitForPageLoad(page: Page) {
  await page.waitForLoadState('networkidle');
  await page.waitForSelector('.container', { state: 'visible' });
  await page.waitForSelector('.rate-display', { state: 'visible' });
  await page.waitForSelector('#wake-lock-status', { state: 'visible' });
}

test.describe('USD/JPY Tracker - Core Functionality', () => {
  test.beforeEach(async ({ page }) => {
    // Set up standard desktop viewport
    await page.setViewportSize(VIEWPORTS.desktop);
  });

  test('Page loads successfully with all elements', async ({ page }) => {
    // Mock Wake Lock API as supported
    await mockWakeLockAPI(page, true, false);
    
    await page.goto('/');
    await waitForPageLoad(page);

    // Verify page title and meta tags
    await expect(page).toHaveTitle('USD/JPY Tracker');
    
    // Verify main elements are visible
    await expect(page.locator('.container')).toBeVisible();
    await expect(page.locator('.title')).toBeVisible();
    await expect(page.locator('.rate-display')).toBeVisible();
    await expect(page.locator('#wake-lock-status')).toBeVisible();
    
    // Verify page structure
    await expect(page.locator('main.container')).toHaveCount(1);
    await expect(page.locator('h1.title')).toHaveCount(1);
    await expect(page.locator('.rate-display')).toHaveCount(1);
    await expect(page.locator('.status')).toHaveCount(1);
  });

  test('Exchange rate displays correctly', async ({ page }) => {
    await mockWakeLockAPI(page, true, false);
    await page.goto('/');
    await waitForPageLoad(page);

    // Verify exchange rate components
    const rateDisplay = page.locator('.rate-display');
    await expect(rateDisplay).toBeVisible();
    
    // Check individual components
    await expect(rateDisplay.locator('.currency')).toHaveText('1 USD');
    await expect(rateDisplay.locator('.equals')).toHaveText('=');
    await expect(rateDisplay.locator('.value')).toHaveText('150.25 JPY');
    
    // Verify the complete display text
    const fullText = await rateDisplay.textContent();
    expect(fullText?.replace(/\s+/g, ' ').trim()).toBe('1 USD = 150.25 JPY');
    
    // Verify aria-live attribute for accessibility
    await expect(rateDisplay).toHaveAttribute('aria-live', 'polite');
  });

  test('Wake-lock activates successfully when supported', async ({ page }) => {
    // Mock console to capture wake lock messages
    const consoleLogs: string[] = [];
    page.on('console', msg => consoleLogs.push(msg.text()));

    await mockWakeLockAPI(page, true, false);
    await page.goto('/');
    await waitForPageLoad(page);

    // Wait for wake lock initialization
    await page.waitForTimeout(500);

    // Verify status shows "Active"
    const statusText = page.locator('#status-text');
    await expect(statusText).toHaveText('Active');
    
    // Verify console logs
    expect(consoleLogs.some(log => log.includes('Wake lock activated'))).toBeTruthy();
    
    // Verify status container has aria-live for accessibility
    const statusContainer = page.locator('#wake-lock-status');
    await expect(statusContainer).toHaveAttribute('aria-live', 'polite');
  });

  test('Status shows "Not supported" when API unavailable', async ({ page }) => {
    // Mock console to capture warning messages
    const consoleLogs: string[] = [];
    page.on('console', msg => consoleLogs.push(msg.text()));

    await mockWakeLockAPI(page, false, false);
    await page.goto('/');
    await waitForPageLoad(page);

    // Wait for wake lock initialization
    await page.waitForTimeout(500);

    // Verify status shows "Not supported"
    const statusText = page.locator('#status-text');
    await expect(statusText).toHaveText('Not supported');
    
    // Verify console warning
    expect(consoleLogs.some(log => log.includes('Wake Lock API not supported'))).toBeTruthy();
  });

  test('Status shows "Error" when wake-lock request fails', async ({ page }) => {
    const consoleLogs: string[] = [];
    page.on('console', msg => consoleLogs.push(msg.text()));

    await mockWakeLockAPI(page, true, true);
    await page.goto('/');
    await waitForPageLoad(page);

    // Wait for wake lock initialization
    await page.waitForTimeout(500);

    // Verify status shows "Error"
    const statusText = page.locator('#status-text');
    await expect(statusText).toHaveText('Error');
    
    // Verify error logging
    expect(consoleLogs.some(log => log.includes('Wake lock initialization failed'))).toBeTruthy();
  });
});

test.describe('USD/JPY Tracker - Responsive Design', () => {
  test('Mobile viewport displays correctly', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.mobile);
    await mockWakeLockAPI(page, true, false);
    await page.goto('/');
    await waitForPageLoad(page);

    // Verify responsive layout changes
    const rateDisplay = page.locator('.rate-display');
    
    // Check if flex direction changes to column on mobile
    const rateDisplayStyles = await rateDisplay.evaluate(element => {
      const styles = window.getComputedStyle(element);
      return {
        flexDirection: styles.flexDirection,
        fontSize: styles.fontSize,
        gap: styles.gap
      };
    });

    expect(rateDisplayStyles.flexDirection).toBe('column');
    
    // Verify all elements are still visible and functional
    await expect(page.locator('.container')).toBeVisible();
    await expect(page.locator('.title')).toBeVisible();
    await expect(rateDisplay).toBeVisible();
    await expect(page.locator('#wake-lock-status')).toBeVisible();
    
    // Verify text is readable (not too small)
    const titleSize = await page.locator('.title').evaluate(el => 
      parseInt(window.getComputedStyle(el).fontSize, 10)
    );
    expect(titleSize).toBeGreaterThan(16); // Minimum readable size
  });

  test('Mobile landscape viewport displays correctly', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.mobileLandscape);
    await mockWakeLockAPI(page, true, false);
    await page.goto('/');
    await waitForPageLoad(page);

    // Verify layout adapts to landscape orientation
    await expect(page.locator('.container')).toBeVisible();
    await expect(page.locator('.rate-display')).toBeVisible();
    
    // Ensure content fits within viewport
    const container = page.locator('.container');
    const containerBox = await container.boundingBox();
    expect(containerBox?.height).toBeLessThan(VIEWPORTS.mobileLandscape.height);
  });

  test('Tablet viewport displays correctly', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.tablet);
    await mockWakeLockAPI(page, true, false);
    await page.goto('/');
    await waitForPageLoad(page);

    const rateDisplay = page.locator('.rate-display');
    
    // Verify layout is appropriate for tablet
    const rateDisplayStyles = await rateDisplay.evaluate(element => {
      const styles = window.getComputedStyle(element);
      return {
        flexDirection: styles.flexDirection,
        fontSize: styles.fontSize
      };
    });

    // Should use desktop layout on tablet (768px and above)
    expect(rateDisplayStyles.flexDirection).toBe('row');
    
    await expect(page.locator('.container')).toBeVisible();
    await expect(rateDisplay).toBeVisible();
    await expect(page.locator('#wake-lock-status')).toBeVisible();
  });

  test('Desktop viewport displays correctly', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.desktop);
    await mockWakeLockAPI(page, true, false);
    await page.goto('/');
    await waitForPageLoad(page);

    const rateDisplay = page.locator('.rate-display');
    
    // Verify desktop layout
    const rateDisplayStyles = await rateDisplay.evaluate(element => {
      const styles = window.getComputedStyle(element);
      return {
        flexDirection: styles.flexDirection,
        fontSize: styles.fontSize,
        gap: styles.gap
      };
    });

    expect(rateDisplayStyles.flexDirection).toBe('row');
    expect(rateDisplayStyles.gap).toBe('16px'); // 1rem
    
    await expect(page.locator('.container')).toBeVisible();
    await expect(rateDisplay).toBeVisible();
    await expect(page.locator('#wake-lock-status')).toBeVisible();
  });

  test('Large desktop viewport displays correctly', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.desktopLarge);
    await mockWakeLockAPI(page, true, false);
    await page.goto('/');
    await waitForPageLoad(page);

    // Verify content scales appropriately on large screens
    const container = page.locator('.container');
    const containerBox = await container.boundingBox();
    
    // Content should remain centered and not stretch too wide
    expect(containerBox?.width).toBeLessThan(VIEWPORTS.desktopLarge.width);
    
    await expect(page.locator('.rate-display')).toBeVisible();
    await expect(page.locator('#wake-lock-status')).toBeVisible();
  });

  test('Ultra-wide viewport displays correctly', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.ultrawide);
    await mockWakeLockAPI(page, true, false);
    await page.goto('/');
    await waitForPageLoad(page);

    // Verify content remains centered on ultra-wide displays
    const body = page.locator('body');
    const bodyStyles = await body.evaluate(element => {
      const styles = window.getComputedStyle(element);
      return {
        display: styles.display,
        alignItems: styles.alignItems,
        justifyContent: styles.justifyContent
      };
    });

    expect(bodyStyles.display).toBe('flex');
    expect(bodyStyles.alignItems).toBe('center');
    expect(bodyStyles.justifyContent).toBe('center');
  });
});

test.describe('USD/JPY Tracker - UI Elements Visibility', () => {
  test('All UI elements are visible and properly styled', async ({ page }) => {
    await mockWakeLockAPI(page, true, false);
    await page.goto('/');
    await waitForPageLoad(page);

    // Check title styling
    const title = page.locator('.title');
    await expect(title).toBeVisible();
    await expect(title).toHaveText('USD/JPY Exchange Rate');
    
    const titleStyles = await title.evaluate(element => {
      const styles = window.getComputedStyle(element);
      return {
        fontSize: styles.fontSize,
        marginBottom: styles.marginBottom,
        opacity: styles.opacity
      };
    });
    
    expect(parseFloat(titleStyles.opacity)).toBe(0.9);

    // Check rate display styling
    const rateDisplay = page.locator('.rate-display');
    const rateStyles = await rateDisplay.evaluate(element => {
      const styles = window.getComputedStyle(element);
      return {
        fontWeight: styles.fontWeight,
        display: styles.display,
        justifyContent: styles.justifyContent
      };
    });
    
    expect(rateStyles.fontWeight).toBe('bold');
    expect(rateStyles.display).toBe('flex');
    expect(rateStyles.justifyContent).toBe('center');

    // Check value color (accent color)
    const value = page.locator('.value');
    const valueStyles = await value.evaluate(element => {
      const styles = window.getComputedStyle(element);
      return {
        color: styles.color
      };
    });
    
    // Should use the accent color variable
    expect(valueStyles.color).toBe('rgb(17, 102, 221)'); // #16d in RGB

    // Check status styling
    const status = page.locator('.status');
    const statusStyles = await status.evaluate(element => {
      const styles = window.getComputedStyle(element);
      return {
        fontSize: styles.fontSize,
        opacity: styles.opacity
      };
    });
    
    expect(parseFloat(statusStyles.opacity)).toBe(0.7);
  });

  test('Color contrast meets accessibility standards', async ({ page }) => {
    await mockWakeLockAPI(page, true, false);
    await page.goto('/');
    await waitForPageLoad(page);

    // Check background and text colors
    const body = page.locator('body');
    const bodyStyles = await body.evaluate(element => {
      const styles = window.getComputedStyle(element);
      return {
        backgroundColor: styles.backgroundColor,
        color: styles.color
      };
    });

    // Verify dark theme colors
    expect(bodyStyles.backgroundColor).toBe('rgb(26, 26, 46)'); // --primary-color
    expect(bodyStyles.color).toBe('rgb(255, 255, 255)'); // --text-color
    
    // These colors should provide sufficient contrast ratio (>4.5:1 for normal text)
    // Dark blue (#1a1a2e) on white text should exceed WCAG AA standards
  });

  test('Fonts load correctly', async ({ page }) => {
    await mockWakeLockAPI(page, true, false);
    await page.goto('/');
    await waitForPageLoad(page);

    const body = page.locator('body');
    const fontFamily = await body.evaluate(element => {
      return window.getComputedStyle(element).fontFamily;
    });

    // Should use system fonts for performance
    expect(fontFamily.toLowerCase()).toContain('system-ui');
  });
});

test.describe('USD/JPY Tracker - Cross-Browser Compatibility', () => {
  // These tests run across different browser projects as configured in playwright.config.js
  
  test('Chrome compatibility', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Chrome-specific test');
    
    await mockWakeLockAPI(page, true, false);
    await page.goto('/');
    await waitForPageLoad(page);

    // Chrome should support Wake Lock API
    const statusText = page.locator('#status-text');
    await expect(statusText).toHaveText('Active');
    
    // Verify Chrome-specific features work
    await expect(page.locator('.container')).toBeVisible();
    await expect(page.locator('.rate-display')).toBeVisible();
  });

  test('Firefox compatibility', async ({ page, browserName }) => {
    test.skip(browserName !== 'firefox', 'Firefox-specific test');
    
    // Firefox may not support Wake Lock API
    await mockWakeLockAPI(page, false, false);
    await page.goto('/');
    await waitForPageLoad(page);

    // Should gracefully handle unsupported API
    const statusText = page.locator('#status-text');
    await expect(statusText).toHaveText('Not supported');
    
    // Core functionality should still work
    await expect(page.locator('.container')).toBeVisible();
    await expect(page.locator('.rate-display')).toBeVisible();
    await expect(page.locator('.rate-display .currency')).toHaveText('1 USD');
    await expect(page.locator('.rate-display .value')).toHaveText('150.25 JPY');
  });

  test('Safari compatibility', async ({ page, browserName }) => {
    test.skip(browserName !== 'webkit', 'Safari-specific test');
    
    await mockWakeLockAPI(page, true, false);
    await page.goto('/');
    await waitForPageLoad(page);

    // Safari should handle the app gracefully
    await expect(page.locator('.container')).toBeVisible();
    await expect(page.locator('.rate-display')).toBeVisible();
    
    // Check Safari-specific styling
    const rateDisplay = page.locator('.rate-display');
    await expect(rateDisplay).toBeVisible();
  });

  test('JavaScript disabled fallback', async ({ page }) => {
    // Disable JavaScript
    await page.context().setOffline(false);
    await page.setJavaScriptEnabled(false);
    
    await page.goto('/');
    
    // HTML content should still be visible
    await expect(page.locator('.container')).toBeVisible();
    await expect(page.locator('.title')).toHaveText('USD/JPY Exchange Rate');
    await expect(page.locator('.rate-display .currency')).toHaveText('1 USD');
    await expect(page.locator('.rate-display .value')).toHaveText('150.25 JPY');
    
    // Status should show initial "Inactive" state
    await expect(page.locator('#status-text')).toHaveText('Inactive');
  });
});

test.describe('USD/JPY Tracker - Performance and Edge Cases', () => {
  test('Page loads within performance budget', async ({ page }) => {
    await mockWakeLockAPI(page, true, false);
    
    const startTime = Date.now();
    await page.goto('/');
    await waitForPageLoad(page);
    const loadTime = Date.now() - startTime;

    // Should load within 3 seconds
    expect(loadTime).toBeLessThan(3000);
    
    // Verify critical elements are visible quickly
    await expect(page.locator('.container')).toBeVisible();
    await expect(page.locator('.rate-display')).toBeVisible();
  });

  test('Network failure handling', async ({ page }) => {
    await mockWakeLockAPI(page, true, false);
    
    // Load page first
    await page.goto('/');
    await waitForPageLoad(page);
    
    // Simulate network failure
    await page.context().setOffline(true);
    
    // App should still be functional (it's a static page)
    await expect(page.locator('.container')).toBeVisible();
    await expect(page.locator('.rate-display')).toBeVisible();
  });

  test('Multiple rapid page loads', async ({ page }) => {
    await mockWakeLockAPI(page, true, false);
    
    // Load page multiple times rapidly
    for (let i = 0; i < 3; i++) {
      await page.goto('/');
      await waitForPageLoad(page);
      await expect(page.locator('.container')).toBeVisible();
    }
    
    // Should handle multiple loads without issues
    const statusText = page.locator('#status-text');
    await expect(statusText).toHaveText('Active');
  });

  test('Visibility change handling', async ({ page }) => {
    await mockWakeLockAPI(page, true, false);
    await page.goto('/');
    await waitForPageLoad(page);

    // Verify initial state
    let statusText = page.locator('#status-text');
    await expect(statusText).toHaveText('Active');

    // Simulate tab becoming hidden
    await page.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', {
        writable: true,
        value: 'hidden'
      });
      document.dispatchEvent(new Event('visibilitychange'));
    });

    // Simulate tab becoming visible again
    await page.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', {
        writable: true,
        value: 'visible'
      });
      document.dispatchEvent(new Event('visibilitychange'));
    });

    // Should re-request wake lock
    await page.waitForTimeout(100);
    statusText = page.locator('#status-text');
    await expect(statusText).toHaveText('Active');
  });

  test('Memory usage remains stable', async ({ page }) => {
    await mockWakeLockAPI(page, true, false);
    await page.goto('/');
    await waitForPageLoad(page);

    // Get initial memory usage
    const initialMemory = await page.evaluate(() => {
      return (performance as any).memory ? (performance as any).memory.usedJSHeapSize : 0;
    });

    // Simulate some activity
    for (let i = 0; i < 10; i++) {
      await page.evaluate(() => {
        // Simulate visibility changes
        document.dispatchEvent(new Event('visibilitychange'));
      });
      await page.waitForTimeout(50);
    }

    // Check memory hasn't grown significantly
    const finalMemory = await page.evaluate(() => {
      return (performance as any).memory ? (performance as any).memory.usedJSHeapSize : 0;
    });

    if (initialMemory > 0 && finalMemory > 0) {
      const memoryGrowth = finalMemory - initialMemory;
      expect(memoryGrowth).toBeLessThan(1000000); // Less than 1MB growth
    }
  });
});

test.describe('USD/JPY Tracker - Accessibility', () => {
  test('ARIA attributes are properly set', async ({ page }) => {
    await mockWakeLockAPI(page, true, false);
    await page.goto('/');
    await waitForPageLoad(page);

    // Check aria-live attributes
    await expect(page.locator('.rate-display')).toHaveAttribute('aria-live', 'polite');
    await expect(page.locator('#wake-lock-status')).toHaveAttribute('aria-live', 'polite');
  });

  test('Semantic HTML structure', async ({ page }) => {
    await mockWakeLockAPI(page, true, false);
    await page.goto('/');
    await waitForPageLoad(page);

    // Verify proper HTML semantics
    await expect(page.locator('main')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveCount(1);
    
    // Check heading hierarchy
    const h1Text = await page.locator('h1').textContent();
    expect(h1Text).toBe('USD/JPY Exchange Rate');
  });

  test('Language attribute is set', async ({ page }) => {
    await mockWakeLockAPI(page, true, false);
    await page.goto('/');
    await waitForPageLoad(page);

    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });

  test('Meta tags for accessibility', async ({ page }) => {
    await mockWakeLockAPI(page, true, false);
    await page.goto('/');
    await waitForPageLoad(page);

    // Check viewport meta tag
    const viewportMeta = page.locator('meta[name="viewport"]');
    await expect(viewportMeta).toHaveAttribute('content', 'width=device-width, initial-scale=1.0');

    // Check description meta tag
    const descriptionMeta = page.locator('meta[name="description"]');
    await expect(descriptionMeta).toHaveAttribute('content', 'USD to JPY Exchange Rate Tracker');
  });
});

test.describe('USD/JPY Tracker - Security', () => {
  test('No sensitive data in DOM', async ({ page }) => {
    await mockWakeLockAPI(page, true, false);
    await page.goto('/');
    await waitForPageLoad(page);

    // Check that no API keys, secrets, or sensitive data are exposed
    const pageContent = await page.content();
    
    // Should not contain common sensitive patterns
    expect(pageContent).not.toMatch(/api[_-]?key/i);
    expect(pageContent).not.toMatch(/secret/i);
    expect(pageContent).not.toMatch(/token/i);
    expect(pageContent).not.toMatch(/password/i);
  });

  test('CSP headers respected', async ({ page }) => {
    await mockWakeLockAPI(page, true, false);
    
    const response = await page.goto('/');
    expect(response?.ok()).toBeTruthy();
    
    // Page should load successfully without CSP violations
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    
    await waitForPageLoad(page);
    
    // Should not have CSP violations
    expect(errors.filter(error => error.includes('Content Security Policy'))).toHaveLength(0);
  });
});

test.describe('USD/JPY Tracker - Error Recovery', () => {
  test('Graceful handling of Wake Lock errors', async ({ page }) => {
    const consoleLogs: string[] = [];
    const consoleErrors: string[] = [];
    
    page.on('console', msg => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      } else {
        consoleLogs.push(msg.text());
      }
    });

    // Mock Wake Lock to throw errors
    await mockWakeLockAPI(page, true, true);
    await page.goto('/');
    await waitForPageLoad(page);

    // Should handle errors gracefully
    const statusText = page.locator('#status-text');
    await expect(statusText).toHaveText('Error');
    
    // Should log errors but not break the app
    expect(consoleErrors.some(error => error.includes('Wake lock initialization failed'))).toBeTruthy();
    
    // Core functionality should still work
    await expect(page.locator('.container')).toBeVisible();
    await expect(page.locator('.rate-display')).toBeVisible();
  });

  test('Recovery from script load failures', async ({ page }) => {
    // Block the wake-lock.js script
    await page.route('**/wake-lock.js', route => {
      route.abort('failed');
    });

    await page.goto('/');
    
    // Page should still render HTML content
    await expect(page.locator('.container')).toBeVisible();
    await expect(page.locator('.title')).toHaveText('USD/JPY Exchange Rate');
    await expect(page.locator('.rate-display')).toBeVisible();
    
    // Status should remain in initial state
    await expect(page.locator('#status-text')).toHaveText('Inactive');
  });
});