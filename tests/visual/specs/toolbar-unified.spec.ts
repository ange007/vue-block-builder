import { test, expect } from '@playwright/test';

// ──────────────────────────────────────────────────────────────────────────────
// Unified toolbar — verifies the merged 3-zone layout.
// Element actions live inside `.pb-toolbar-card` center; standalone floating
// `.pb-toolbar` no longer exists. Right zone shows breadcrumb when something
// is selected; sticky position keeps it in view on scroll.
// ──────────────────────────────────────────────────────────────────────────────

test.describe('Toolbar unified — element actions inside global toolbar', () => {
  test('element actions render inside .pb-toolbar-card after selection', async ({ page }) => {
    await page.goto('/?story=editor-populated');
    await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });

    // No selection → no element actions visible
    await expect(page.locator('.pb-toolbar-card .pb-toolbar-content')).toHaveCount(0);

    await page.locator('.pb-editor > div > .pb-base-element').first().click();
    await page.waitForTimeout(200);

    // Element actions appear inside global toolbar card
    await expect(page.locator('.pb-toolbar-card .pb-toolbar-content')).toBeVisible();
    await expect(page.locator('.pb-toolbar-card button[aria-label="Edit"]')).toBeVisible();
    await expect(page.locator('.pb-toolbar-card button[aria-label="Delete"]')).toBeVisible();
  });

  test('standalone floating .pb-toolbar wrapper does not exist', async ({ page }) => {
    await page.goto('/?story=editor-populated');
    await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });

    await page.locator('.pb-editor > div > .pb-base-element').first().click();
    await page.waitForTimeout(200);

    // The old wrapper (`.pb-toolbar` not inside `.pb-toolbar-card`) is gone.
    // pb-toolbar-content lives only inside pb-toolbar-card now.
    const orphanContent = page.locator('.pb-toolbar-content:not(.pb-toolbar-card .pb-toolbar-content)');
    await expect(orphanContent).toHaveCount(0);
  });
});

test.describe('Toolbar unified — sticky behavior', () => {
  test('global toolbar stays in viewport when canvas scrolled', async ({ page }) => {
    await page.goto('/?story=editor-populated');
    await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });

    const cardBefore = await page.locator('.pb-toolbar-card').boundingBox();
    expect(cardBefore).not.toBeNull();

    // Scroll page far down
    await page.evaluate(() => window.scrollTo(0, 2000));
    await page.waitForTimeout(300);

    const cardAfter = await page.locator('.pb-toolbar-card').boundingBox();
    expect(cardAfter).not.toBeNull();

    // With sticky, top position remains within viewport (close to 0)
    expect(cardAfter!.y).toBeLessThan(50);
  });
});

test.describe('Toolbar unified — breadcrumb', () => {
  test('breadcrumb shows when element is selected', async ({ page }) => {
    await page.goto('/?story=editor-rich');
    await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });

    await page.getByText('Inner Text', { exact: false }).first().click();
    await page.waitForTimeout(300);

    const breadcrumb = page.locator('.pb-toolbar-card .pb-breadcrumb');
    await expect(breadcrumb).toBeVisible();

    const segments = page.locator('.pb-toolbar-card .pb-breadcrumb-segment');
    const count = await segments.count();
    expect(count).toBeGreaterThanOrEqual(2);
  });

  test('breadcrumb is hidden when nothing selected', async ({ page }) => {
    await page.goto('/?story=editor-empty');
    await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });

    await expect(page.locator('.pb-toolbar-card .pb-breadcrumb')).toHaveCount(0);
  });

  test('clicking breadcrumb segment selects that ancestor', async ({ page }) => {
    await page.goto('/?story=editor-rich');
    await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });

    await page.getByText('Inner Text', { exact: false }).first().click();
    await page.waitForTimeout(300);

    // Click the first (root) breadcrumb segment — should select the section
    const firstSegment = page.locator('.pb-toolbar-card .pb-breadcrumb-segment').first();
    const labelBefore = await firstSegment.textContent();
    await firstSegment.click();
    await page.waitForTimeout(300);

    // After click, the active segment label should match the clicked one
    // (because clicked ancestor is now the deepest selected → it becomes the only/active segment)
    const active = page.locator('.pb-toolbar-card .pb-breadcrumb-active');
    await expect(active).toHaveCount(1);
    const labelAfter = await active.textContent();
    // The deepest selected element should be what we clicked
    expect((labelAfter ?? '').trim()).toBe((labelBefore ?? '').trim());
  });
});
