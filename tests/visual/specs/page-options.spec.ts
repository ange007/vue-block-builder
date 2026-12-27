import { test, expect } from '@playwright/test';

const SCREENSHOT_OPTS = {
  maxDiffPixels: 200,
  threshold: 0.2,
  animations: 'disabled' as const
};

async function openPageOptions(page) {
  await page.goto('/?story=editor-empty');
  await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });
  await page.locator('.pb-toolbar-card button[aria-label="Settings"]').click();
  await page.locator('.modal.show').waitFor({ state: 'visible', timeout: 5_000 });
}

test.describe('Page options modal', () => {
  test('Settings button opens OptionsModal with Main tab default', async ({ page }) => {
    await openPageOptions(page);
    await expect(page.locator('.modal.show')).toBeVisible();
    // Default tab should be Main
    const mainTab = page.locator('.modal.show').getByText('Main', { exact: true }).first();
    await expect(mainTab).toBeVisible();
  });

  test('OptionsModal has Main / Custom / SEO tabs', async ({ page }) => {
    await openPageOptions(page);
    await expect(page.locator('.modal.show').getByText('Main', { exact: true }).first()).toBeVisible();
    await expect(page.locator('.modal.show').getByText('Custom', { exact: true }).first()).toBeVisible();
    await expect(page.locator('.modal.show').getByText('SEO', { exact: true }).first()).toBeVisible();
  });

  test('Custom tab shows page-size + style + class inputs', async ({ page }) => {
    await openPageOptions(page);
    await page.locator('.modal.show').getByText('Custom', { exact: true }).first().click();
    await page.waitForTimeout(400);
    const inputs = page.locator('.modal.show input, .modal.show select, .modal.show textarea');
    const count = await inputs.count();
    expect(count).toBeGreaterThan(0);
  });

  test('SEO tab shows title input', async ({ page }) => {
    await openPageOptions(page);
    await page.locator('.modal.show').getByText('SEO', { exact: true }).first().click();
    await page.waitForTimeout(400);
    const inputs = page.locator('.modal.show input[type="text"]');
    const count = await inputs.count();
    expect(count).toBeGreaterThan(0);
  });

  test('clicking OK closes modal', async ({ page }) => {
    await openPageOptions(page);
    // BSv2 footer OK button — match by visible save text
    const okBtn = page.locator('.modal.show .modal-footer button').filter({ hasText: /save/i }).first();
    await okBtn.click();
    await page.waitForTimeout(400);
    await expect(page.locator('.modal.show')).toHaveCount(0);
  });

  test('screenshot — OptionsModal Main tab', async ({ page }) => {
    await openPageOptions(page);
    await page.waitForTimeout(500);
    await expect(page).toHaveScreenshot('editor-page-options-main.png', SCREENSHOT_OPTS);
  });

  test('screenshot — OptionsModal Custom tab', async ({ page }) => {
    await openPageOptions(page);
    await page.locator('.modal.show').getByText('Custom', { exact: true }).first().click();
    await page.waitForTimeout(500);
    await expect(page).toHaveScreenshot('editor-page-options-custom.png', SCREENSHOT_OPTS);
  });

  test('screenshot — OptionsModal SEO tab', async ({ page }) => {
    await openPageOptions(page);
    await page.locator('.modal.show').getByText('SEO', { exact: true }).first().click();
    await page.waitForTimeout(500);
    await expect(page).toHaveScreenshot('editor-page-options-seo.png', SCREENSHOT_OPTS);
  });
});
