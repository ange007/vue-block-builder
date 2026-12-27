/**
 * UI Catalog — captures fresh full-page screenshots of every editor state
 * and viewport size. Output: tests/visual/ui-catalog/<name>.png
 *
 * Run: npx playwright test tests/visual/specs/ui-catalog.spec.ts --update-snapshots
 * Or:  npx playwright test ui-catalog --reporter=list
 */
import { test, Page, ViewportSize } from '@playwright/test';
import { resolve } from 'path';
import { fileURLToPath } from 'url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const OUT = resolve(__dirname, '../ui-catalog');

const VIEWPORTS: Record<string, ViewportSize> = {
  desktop: { width: 1440, height: 900 },
  laptop: { width: 1280, height: 800 },
  tablet: { width: 768, height: 1024 },
  mobile: { width: 390, height: 844 }
};

async function shot(page: Page, name: string) {
  await page.screenshot({
    path: `${OUT}/${name}.png`,
    fullPage: true,
    animations: 'disabled'
  });
}

async function gotoStory(page: Page, story: string) {
  await page.goto(`/?story=${story}`);
  await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });
  await page.waitForTimeout(300);
}

// ──────────────────────────────────────────────────────────────────────────────
// 1. Empty editor — desktop / tablet / mobile
// ──────────────────────────────────────────────────────────────────────────────
test.describe('catalog: empty editor viewports', () => {
  for (const [name, vp] of Object.entries(VIEWPORTS)) {
    test(`empty-${name}`, async ({ page }) => {
      await page.setViewportSize(vp);
      await gotoStory(page, 'editor-empty');
      await shot(page, `01-empty-${name}`);
    });
  }
});

// ──────────────────────────────────────────────────────────────────────────────
// 2. Populated editor — desktop / tablet / mobile
// ──────────────────────────────────────────────────────────────────────────────
test.describe('catalog: populated editor viewports', () => {
  for (const [name, vp] of Object.entries(VIEWPORTS)) {
    test(`populated-${name}`, async ({ page }) => {
      await page.setViewportSize(vp);
      await gotoStory(page, 'editor-populated');
      await shot(page, `02-populated-${name}`);
    });
  }
});

// ──────────────────────────────────────────────────────────────────────────────
// 3. Selection states (desktop)
// ──────────────────────────────────────────────────────────────────────────────
test.describe('catalog: selection states', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.desktop);
    await gotoStory(page, 'editor-populated');
  });

  test('section selected — element toolbar visible', async ({ page }) => {
    await page.locator('.pb-base-element').first().click();
    await page.waitForTimeout(300);
    await shot(page, '03-selection-section');
  });

  test('nested element selected (rich story)', async ({ page }) => {
    await gotoStory(page, 'editor-rich');
    await page.locator('.pb-base-element').nth(2).click();
    await page.waitForTimeout(300);
    await shot(page, '04-selection-nested');
  });
});

// ──────────────────────────────────────────────────────────────────────────────
// 4. Sidebar (options panel) open
// ──────────────────────────────────────────────────────────────────────────────
test.describe('catalog: sidebar', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.desktop);
    await gotoStory(page, 'editor-populated');
  });

  test('sidebar — main tab', async ({ page }) => {
    await page.locator('.pb-base-element').first().click();
    await page.waitForTimeout(200);
    await page.locator('button[title="Edit"]').first().click();
    await page.waitForTimeout(500);
    await shot(page, '05-sidebar-main');
  });

  test('sidebar — additional tab', async ({ page }) => {
    await page.locator('.pb-base-element').first().click();
    await page.waitForTimeout(200);
    await page.locator('button[title="Edit"]').first().click();
    await page.waitForTimeout(500);
    await page.getByText('Additional', { exact: true }).first().click();
    await page.waitForTimeout(300);
    await shot(page, '06-sidebar-additional');
  });

  test('sidebar — custom tab', async ({ page }) => {
    await page.locator('.pb-base-element').first().click();
    await page.waitForTimeout(200);
    await page.locator('button[title="Edit"]').first().click();
    await page.waitForTimeout(500);
    await page.getByText('Custom', { exact: true }).first().click();
    await page.waitForTimeout(300);
    await shot(page, '07-sidebar-custom');
  });
});

// ──────────────────────────────────────────────────────────────────────────────
// 5. Insert modal — section catalog
// ──────────────────────────────────────────────────────────────────────────────
test.describe('catalog: insert modal', () => {
  test('insert modal — sections', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.desktop);
    await gotoStory(page, 'editor-empty');
    await page.locator('.pb-add-section button').first().click();
    await page.waitForTimeout(400);
    await shot(page, '08-insert-modal-sections');
  });

  test('insert modal — elements (rich story)', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.desktop);
    await gotoStory(page, 'editor-rich');
    await page.locator('.pb-base-element').nth(2).click();
    await page.waitForTimeout(200);
    await page.locator('button[title="Insert new Element"]').first().click();
    await page.waitForTimeout(400);
    await shot(page, '09-insert-modal-elements');
  });
});

// ──────────────────────────────────────────────────────────────────────────────
// 6. Page-level options modal
// ──────────────────────────────────────────────────────────────────────────────
test.describe('catalog: page options modal', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.desktop);
    await gotoStory(page, 'editor-populated');
    await page.locator('button[title="Settings"]').first().click();
    await page.waitForTimeout(400);
  });

  test('page options — main', async ({ page }) => {
    await shot(page, '10-page-options-main');
  });

  test('page options — custom', async ({ page }) => {
    await page.getByText('Custom', { exact: true }).first().click();
    await page.waitForTimeout(300);
    await shot(page, '11-page-options-custom');
  });

  test('page options — seo', async ({ page }) => {
    await page.getByText('SEO', { exact: true }).first().click();
    await page.waitForTimeout(300);
    await shot(page, '12-page-options-seo');
  });
});

// ──────────────────────────────────────────────────────────────────────────────
// 7. Code modal
// ──────────────────────────────────────────────────────────────────────────────
test.describe('catalog: code modal', () => {
  test('code modal — schema', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.desktop);
    await gotoStory(page, 'editor-populated');
    await page.locator('.pb-base-element').first().click();
    await page.waitForTimeout(200);
    await page.locator('button[title="Show Schema/Code"]').first().click();
    await page.waitForTimeout(400);
    await shot(page, '13-code-modal-schema');
  });
});

// ──────────────────────────────────────────────────────────────────────────────
// 8. Editor — viewport stress at narrow widths (sidebar collision)
// ──────────────────────────────────────────────────────────────────────────────
test.describe('catalog: sidebar at narrow viewport', () => {
  test('sidebar open at tablet width', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.tablet);
    await gotoStory(page, 'editor-populated');
    await page.locator('.pb-base-element').first().click();
    await page.waitForTimeout(200);
    await page.locator('button[title="Edit"]').first().click();
    await page.waitForTimeout(500);
    await shot(page, '14-sidebar-tablet');
  });

  test('sidebar open at mobile width', async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.mobile);
    await gotoStory(page, 'editor-populated');
    await page.locator('.pb-base-element').first().click();
    await page.waitForTimeout(200);
    await page.locator('button[title="Edit"]').first().click();
    await page.waitForTimeout(500);
    await shot(page, '15-sidebar-mobile');
  });
});
