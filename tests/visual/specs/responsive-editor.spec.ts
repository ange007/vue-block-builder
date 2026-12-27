import { test, expect } from '@playwright/test';

const SHOTS = { animations: 'disabled' as const, threshold: 0.2 };

test.describe('Responsive Editor', () => {
  test('toggle Desktop→Tablet→Mobile reflows canvas', async ({ page }) => {
    await page.goto('/?story=editor-populated');
    await page.waitForSelector('.pb-editor-main');

    await expect(page).toHaveScreenshot('responsive-desktop.png', SHOTS);

    await page.locator('.pb-device-toggle button').nth(1).click();
    await page.waitForTimeout(300);
    await expect(page.locator('.pb-frame')).toHaveAttribute('data-device', 'tablet');
    await expect(page).toHaveScreenshot('responsive-tablet.png', SHOTS);

    await page.locator('.pb-device-toggle button').nth(2).click();
    await page.waitForTimeout(300);
    await expect(page.locator('.pb-frame')).toHaveAttribute('data-device', 'mobile');
    await expect(page).toHaveScreenshot('responsive-mobile.png', SHOTS);
  });

  test('override badge appears when tablet override set', async ({ page }) => {
    await page.goto('/?story=editor-populated');
    await page.locator('.pb-base-element').first().click();
    await page.locator('.pb-element-tools button[aria-label="Edit"]').waitFor({ state: 'visible' });
    await page.locator('.pb-element-tools button[aria-label="Edit"]').click();
    await page.locator('.pb-options .b-sidebar').waitFor({ state: 'visible', timeout: 5_000 });
    await page.waitForTimeout(400);

    // Switch to Tablet, change a value, wait for debounce, switch back to Desktop, see badge.
    await page.locator('.pb-device-toggle button').nth(1).click();
    await page.waitForTimeout(300);
    const minHeight = page.locator('.pb-options input[type="number"]').first();
    await minHeight.fill('200');
    await minHeight.press('Tab');
    await page.waitForTimeout(700); // > 500ms debounce
    await page.locator('.pb-device-toggle button').nth(0).click();
    await page.waitForTimeout(400);

    await expect(page.locator('.pb-override-badge').first()).toBeVisible();
  });

  test('inherit button removes tablet override', async ({ page }) => {
    await page.goto('/?story=editor-populated');
    await page.locator('.pb-base-element').first().click();
    await page.locator('.pb-element-tools button[aria-label="Edit"]').waitFor({ state: 'visible' });
    await page.locator('.pb-element-tools button[aria-label="Edit"]').click();
    await page.locator('.pb-options .b-sidebar').waitFor({ state: 'visible', timeout: 5_000 });
    await page.waitForTimeout(400);
    await page.locator('.pb-device-toggle button').nth(1).click();
    await page.waitForTimeout(300);

    // Set override via number input, wait for debounce + sidebar reload
    const input = page.locator('.pb-options input[type="number"]').first();
    await input.fill('200');
    await input.press('Tab');
    await page.waitForTimeout(700); // > 500ms debounce

    // Inherit button appears when override is active
    await page.locator('.pb-inherit-btn').first().waitFor({ state: 'visible', timeout: 5_000 });
    await page.locator('.pb-inherit-btn').first().click();
    await page.waitForTimeout(400);
    await expect(page.locator('.pb-inherit-btn')).toHaveCount(0);
  });
});
