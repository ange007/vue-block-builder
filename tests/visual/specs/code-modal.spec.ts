import { test, expect } from '@playwright/test';

const SCREENSHOT_OPTS = {
  maxDiffPixels: 200,
  threshold: 0.2,
  animations: 'disabled' as const
};

async function openCodeModal(page) {
  await page.goto('/?story=editor-populated');
  await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });
  await page.locator('.pb-editor > div > .pb-base-element').first().click();
  await page.locator('.pb-toolbar-content button[aria-label="Show Schema/Code"]').waitFor({ state: 'visible' });
  await page.locator('.pb-toolbar-content button[aria-label="Show Schema/Code"]').click();
  await page.locator('.modal.show').waitFor({ state: 'visible', timeout: 5_000 });
}

test.describe('Code modal', () => {
  test('Show Schema/Code button opens code modal', async ({ page }) => {
    await openCodeModal(page);
    await expect(page.locator('.modal.show')).toBeVisible();
  });

  test('default tab is Schema with serialized JSON', async ({ page }) => {
    await openCodeModal(page);
    await page.waitForTimeout(400);
    const modalText = await page.locator('.modal.show').innerText();
    // Expect serialized JSON to contain at minimum an "id" key
    expect(modalText).toMatch(/"id"\s*:\s*"/);
  });

  test('switching to HTML tab activates it', async ({ page }) => {
    await openCodeModal(page);
    // Tab links live inside the modal — second nav-link is HTML
    const tabs = page.locator('.modal.show .nav-tabs .nav-link');
    await expect(tabs).toHaveCount(2);
    await tabs.nth(1).click();
    await page.waitForTimeout(300);
    await expect(tabs.nth(1)).toHaveClass(/active/);
  });

  test('closing code modal hides it', async ({ page }) => {
    await openCodeModal(page);
    // BSv2 modal close button — header X or footer Cancel
    const closeBtn = page
      .locator('.modal.show .modal-header [aria-label="Close"], .modal.show .modal-header .close')
      .first();
    await closeBtn.click();
    await page.waitForTimeout(400);
    await expect(page.locator('.modal.show')).toHaveCount(0);
  });

  // Schema-tab screenshot intentionally omitted: serialized JSON contains random UUIDs,
  // making pixel-stable snapshots impossible without masking the entire codemirror area.

  test('screenshot — code modal HTML tab', async ({ page }) => {
    await openCodeModal(page);
    const tabs = page.locator('.modal.show .nav-tabs .nav-link');
    await tabs.nth(1).click();
    await page.waitForTimeout(500);
    await expect(page).toHaveScreenshot('editor-code-modal-html.png', SCREENSHOT_OPTS);
  });
});
