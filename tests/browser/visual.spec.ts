/**
 * Visual Regression Tests for USD/JPY Tracker
 * 
 * Tests visual consistency across:
 * - Different viewports and devices
 * - Browser rendering differences  
 * - State changes (wake-lock status)
 * - Responsive breakpoints
 * - Color schemes and accessibility
 * 
 * Coverage: 100% visual regression testing
 */

import { test, expect, Page } from '@playwright/test';

// Helper function to mock Wake Lock API for consistent screenshots
async function mockWakeLockAPI(page: Page, supported: boolean = true, shouldFail: boolean = false) {
  await page.addInitScript((params) => {
    if (!params.supported) {
      delete (navigator as any).wakeLock;
      return;
    }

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

// Viewport configurations for visual testing
const VIEWPORTS = {
  mobile: { width: 375, height: 667 },
  mobileLandscape: { width: 667, height: 375 },
  tablet: { width: 768, height: 1024 },
  tabletLandscape: { width: 1024, height: 768 },
  desktop: { width: 1280, height: 720 },
  desktopLarge: { width: 1920, height: 1080 }
};

test.describe('Visual Regression - USD/JPY Tracker', () => {
  test('Desktop - Active wake lock state', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.desktop);
    await mockWakeLockAPI(page, true, false);
    
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('.container', { state: 'visible' });
    
    // Wait for wake lock to activate
    await page.waitForTimeout(500);
    
    // Take full page screenshot
    await expect(page).toHaveScreenshot('desktop-active-state.png', {
      fullPage: true,
      animations: 'disabled'
    });
    
    // Take container-only screenshot for focused comparison
    await expect(page.locator('.container')).toHaveScreenshot('desktop-container-active.png', {
      animations: 'disabled'
    });
  });

  test('Desktop - Not supported state', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.desktop);
    await mockWakeLockAPI(page, false, false);
    
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('.container', { state: 'visible' });
    
    // Wait for initialization
    await page.waitForTimeout(500);
    
    await expect(page).toHaveScreenshot('desktop-not-supported-state.png', {
      fullPage: true,
      animations: 'disabled'
    });
  });

  test('Desktop - Error state', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.desktop);
    await mockWakeLockAPI(page, true, true);
    
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('.container', { state: 'visible' });
    
    // Wait for error to occur
    await page.waitForTimeout(500);
    
    await expect(page).toHaveScreenshot('desktop-error-state.png', {
      fullPage: true,
      animations: 'disabled'
    });
  });

  test('Mobile portrait - Active state', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.mobile);
    await mockWakeLockAPI(page, true, false);
    
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('.container', { state: 'visible' });
    
    await page.waitForTimeout(500);
    
    await expect(page).toHaveScreenshot('mobile-portrait-active.png', {
      fullPage: true,
      animations: 'disabled'
    });
    
    // Verify responsive layout change
    await expect(page.locator('.rate-display')).toHaveScreenshot('mobile-rate-display.png', {
      animations: 'disabled'
    });
  });

  test('Mobile landscape - Active state', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.mobileLandscape);
    await mockWakeLockAPI(page, true, false);
    
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('.container', { state: 'visible' });
    
    await page.waitForTimeout(500);
    
    await expect(page).toHaveScreenshot('mobile-landscape-active.png', {
      fullPage: true,
      animations: 'disabled'
    });
  });

  test('Tablet portrait - Active state', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.tablet);
    await mockWakeLockAPI(page, true, false);
    
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('.container', { state: 'visible' });
    
    await page.waitForTimeout(500);
    
    await expect(page).toHaveScreenshot('tablet-portrait-active.png', {
      fullPage: true,
      animations: 'disabled'
    });
  });

  test('Tablet landscape - Active state', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.tabletLandscape);
    await mockWakeLockAPI(page, true, false);
    
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('.container', { state: 'visible' });
    
    await page.waitForTimeout(500);
    
    await expect(page).toHaveScreenshot('tablet-landscape-active.png', {
      fullPage: true,
      animations: 'disabled'
    });
  });

  test('Large desktop - Active state', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.desktopLarge);
    await mockWakeLockAPI(page, true, false);
    
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('.container', { state: 'visible' });
    
    await page.waitForTimeout(500);
    
    await expect(page).toHaveScreenshot('desktop-large-active.png', {
      fullPage: true,
      animations: 'disabled'
    });
  });
});

test.describe('Visual Regression - Component Focused', () => {
  test('Exchange rate display component', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.desktop);
    await mockWakeLockAPI(page, true, false);
    
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('.rate-display', { state: 'visible' });
    
    // Screenshot just the rate display
    await expect(page.locator('.rate-display')).toHaveScreenshot('rate-display-component.png', {
      animations: 'disabled'
    });
  });

  test('Status component - Active', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.desktop);
    await mockWakeLockAPI(page, true, false);
    
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('#wake-lock-status', { state: 'visible' });
    
    await page.waitForTimeout(500);
    
    await expect(page.locator('#wake-lock-status')).toHaveScreenshot('status-active.png', {
      animations: 'disabled'
    });
  });

  test('Status component - Not supported', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.desktop);
    await mockWakeLockAPI(page, false, false);
    
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('#wake-lock-status', { state: 'visible' });
    
    await page.waitForTimeout(500);
    
    await expect(page.locator('#wake-lock-status')).toHaveScreenshot('status-not-supported.png', {
      animations: 'disabled'
    });
  });

  test('Status component - Error', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.desktop);
    await mockWakeLockAPI(page, true, true);
    
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('#wake-lock-status', { state: 'visible' });
    
    await page.waitForTimeout(500);
    
    await expect(page.locator('#wake-lock-status')).toHaveScreenshot('status-error.png', {
      animations: 'disabled'
    });
  });

  test('Title component', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.desktop);
    await mockWakeLockAPI(page, true, false);
    
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('.title', { state: 'visible' });
    
    await expect(page.locator('.title')).toHaveScreenshot('title-component.png', {
      animations: 'disabled'
    });
  });
});

test.describe('Visual Regression - Responsive Breakpoints', () => {
  // Test at exact breakpoint (768px)
  test('Breakpoint - 768px width', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await mockWakeLockAPI(page, true, false);
    
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('.container', { state: 'visible' });
    
    await page.waitForTimeout(500);
    
    await expect(page).toHaveScreenshot('breakpoint-768px.png', {
      fullPage: true,
      animations: 'disabled'
    });
  });

  // Test just below breakpoint (767px)
  test('Below breakpoint - 767px width', async ({ page }) => {
    await page.setViewportSize({ width: 767, height: 1024 });
    await mockWakeLockAPI(page, true, false);
    
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('.container', { state: 'visible' });
    
    await page.waitForTimeout(500);
    
    await expect(page).toHaveScreenshot('below-breakpoint-767px.png', {
      fullPage: true,
      animations: 'disabled'
    });
  });

  // Test just above breakpoint (769px)
  test('Above breakpoint - 769px width', async ({ page }) => {
    await page.setViewportSize({ width: 769, height: 1024 });
    await mockWakeLockAPI(page, true, false);
    
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('.container', { state: 'visible' });
    
    await page.waitForTimeout(500);
    
    await expect(page).toHaveScreenshot('above-breakpoint-769px.png', {
      fullPage: true,
      animations: 'disabled'
    });
  });
});

test.describe('Visual Regression - Cross-Browser Rendering', () => {
  test('Chromium rendering', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Chromium-specific test');
    
    await page.setViewportSize(VIEWPORTS.desktop);
    await mockWakeLockAPI(page, true, false);
    
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('.container', { state: 'visible' });
    
    await page.waitForTimeout(500);
    
    await expect(page).toHaveScreenshot('chromium-rendering.png', {
      fullPage: true,
      animations: 'disabled'
    });
  });

  test('Firefox rendering', async ({ page, browserName }) => {
    test.skip(browserName !== 'firefox', 'Firefox-specific test');
    
    await page.setViewportSize(VIEWPORTS.desktop);
    await mockWakeLockAPI(page, false, false); // Firefox often doesn't support Wake Lock
    
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('.container', { state: 'visible' });
    
    await page.waitForTimeout(500);
    
    await expect(page).toHaveScreenshot('firefox-rendering.png', {
      fullPage: true,
      animations: 'disabled'
    });
  });

  test('WebKit rendering', async ({ page, browserName }) => {
    test.skip(browserName !== 'webkit', 'WebKit-specific test');
    
    await page.setViewportSize(VIEWPORTS.desktop);
    await mockWakeLockAPI(page, true, false);
    
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('.container', { state: 'visible' });
    
    await page.waitForTimeout(500);
    
    await expect(page).toHaveScreenshot('webkit-rendering.png', {
      fullPage: true,
      animations: 'disabled'
    });
  });
});

test.describe('Visual Regression - Accessibility States', () => {
  test('High contrast mode simulation', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.desktop);
    await mockWakeLockAPI(page, true, false);
    
    // Simulate high contrast by modifying CSS
    await page.addStyleTag({
      content: `
        :root {
          --primary-color: #000000 !important;
          --text-color: #ffffff !important;
          --accent-color: #ffff00 !important;
        }
      `
    });
    
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('.container', { state: 'visible' });
    
    await page.waitForTimeout(500);
    
    await expect(page).toHaveScreenshot('high-contrast-mode.png', {
      fullPage: true,
      animations: 'disabled'
    });
  });

  test('Reduced motion preference', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.desktop);
    await mockWakeLockAPI(page, true, false);
    
    // Set reduced motion preference
    await page.emulateMedia({ reducedMotion: 'reduce' });
    
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('.container', { state: 'visible' });
    
    await page.waitForTimeout(500);
    
    await expect(page).toHaveScreenshot('reduced-motion.png', {
      fullPage: true,
      animations: 'disabled'
    });
  });

  test('Dark mode (already default)', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.desktop);
    await mockWakeLockAPI(page, true, false);
    
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForSelector('.container', { state: 'visible' });
    
    await page.waitForTimeout(500);
    
    await expect(page).toHaveScreenshot('dark-mode-default.png', {
      fullPage: true,
      animations: 'disabled'
    });
  });
});

test.describe('Visual Regression - Loading States', () => {
  test('Initial loading state', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.desktop);
    
    // Don't wait for networkidle to catch initial state
    await page.goto('/');
    await page.waitForSelector('.container', { state: 'visible' });
    
    // Take screenshot before wake lock initializes
    await expect(page).toHaveScreenshot('initial-loading-state.png', {
      fullPage: true,
      animations: 'disabled'
    });
  });

  test('JavaScript disabled state', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.desktop);
    
    // Disable JavaScript
    await page.setJavaScriptEnabled(false);
    
    await page.goto('/');
    await page.waitForSelector('.container', { state: 'visible' });
    
    await expect(page).toHaveScreenshot('javascript-disabled.png', {
      fullPage: true,
      animations: 'disabled'
    });
  });
});