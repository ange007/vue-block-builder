import { test, expect } from '@playwright/test';

const SCREENSHOT_OPTS = {
  maxDiffPixels: 200,
  threshold: 0.2,
  animations: 'disabled' as const
};

// Sections that have `_canBeInserted = true` (filtered by usePageBuilder.getSectionComponents)
// — these are the user-pickable sections in the InsertModal Sections tab.
const SECTIONS_INSERTABLE = ['hero', 'cta', 'cards', 'vertical-cards', 'about', 'faq', 'price', 'statistics', 'slider'];

// Structural sections that exist in the registry but are excluded from the picker
// (no _canBeInserted=true). They can only be added programmatically / via schema.
const SECTIONS_STRUCTURAL = ['section', 'section-card', 'cards-row'];

const ELEMENTS = ['column', 'header', 'raw', 'text', 'image', 'button'];
const BLOCKS = ['card', 'faq-item', 'price-card', 'slide-item'];

// ──────────────────────────────────────────────────────────────────────────────
// Sections — exhaustive insertion via Add Section flow
// ──────────────────────────────────────────────────────────────────────────────
test.describe('Insertion — sections (insertable)', () => {
  for (const id of SECTIONS_INSERTABLE) {
    test(`can insert section "${id}"`, async ({ page }) => {
      await page.goto('/?story=editor-empty');
      await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });

      await page.locator('.pb-add-section button', { hasText: 'Add Section' }).click();
      await page.locator('.modal.show').waitFor({ state: 'visible', timeout: 5_000 });

      const card = page.locator(`.modal.show [data-pb-id="${id}"]`).first();
      await card.waitFor({ state: 'visible', timeout: 5_000 });
      await card.click();
      await page.waitForTimeout(400);

      const count = await page.locator('.pb-editor > div > .pb-base-element').count();
      expect(count).toBeGreaterThanOrEqual(1);
    });
  }

  test('structural sections are NOT in the picker', async ({ page }) => {
    await page.goto('/?story=editor-empty');
    await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });
    await page.locator('.pb-add-section button', { hasText: 'Add Section' }).click();
    await page.locator('.modal.show').waitFor({ state: 'visible' });
    for (const id of SECTIONS_STRUCTURAL) {
      await expect(page.locator(`.modal.show [data-pb-id="${id}"]`)).toHaveCount(0);
    }
  });

  test('screenshot — InsertModal Sections tab', async ({ page }) => {
    await page.goto('/?story=editor-empty');
    await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });
    await page.locator('.pb-add-section button', { hasText: 'Add Section' }).click();
    await page.locator('.modal.show').waitFor({ state: 'visible' });
    await page.waitForTimeout(400);
    await expect(page).toHaveScreenshot('editor-insert-modal-sections.png', SCREENSHOT_OPTS);
  });

  test('screenshot — empty editor after inserting Hero', async ({ page }) => {
    await page.goto('/?story=editor-empty');
    await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });
    await page.locator('.pb-add-section button', { hasText: 'Add Section' }).click();
    await page.locator('.modal.show').waitFor({ state: 'visible' });
    await page.locator('.modal.show [data-pb-id="hero"]').first().click();
    await page.waitForTimeout(500);
    await expect(page).toHaveScreenshot('editor-after-insert-hero.png', SCREENSHOT_OPTS);
  });
});

// ──────────────────────────────────────────────────────────────────────────────
// Blocks — Blocks tab is hidden everywhere in the new model (specialized sections
// forbid manual insertion; non-specialized parents reject blocks via canBeInsertedInto).
// Verify Blocks tab is absent.
// ──────────────────────────────────────────────────────────────────────────────
test.describe('Insertion — blocks (picker hidden)', () => {
  test('Blocks tab hidden when Insert opened from Hero (no eligible blocks)', async ({ page }) => {
    await page.goto('/?story=editor-populated');
    await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });
    await page.locator('.pb-editor > div > .pb-base-element').first().click();
    await page.waitForTimeout(200);
    await page
      .locator('.pb-toolbar-content button[aria-label="Insert new Element"]')
      .waitFor({ state: 'visible', timeout: 5_000 });
    await page.locator('.pb-toolbar-content button[aria-label="Insert new Element"]').click();
    await page.locator('.modal.show').waitFor({ state: 'visible' });

    const blocksTab = page.locator('.modal.show').getByText('Blocks', { exact: true });
    await expect(blocksTab).toHaveCount(0);
  });

  for (const id of BLOCKS) {
    test(`block "${id}" not present in any tab from Hero`, async ({ page }) => {
      await page.goto('/?story=editor-populated');
      await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });
      await page.locator('.pb-editor > div > .pb-base-element').first().click();
      await page.waitForTimeout(200);
      await page.locator('.pb-toolbar-content button[aria-label="Insert new Element"]').click();
      await page.locator('.modal.show').waitFor({ state: 'visible' });

      const card = page.locator(`.modal.show [data-pb-id="${id}"]`);
      await expect(card).toHaveCount(0);
    });
  }
});

// ──────────────────────────────────────────────────────────────────────────────
// Elements — Elements tab is gated by parent type.
// From a column → Text/Header/Image/Raw/Button accepted (Column itself not).
// From editor-rich story which has section→column→text.
// ──────────────────────────────────────────────────────────────────────────────
test.describe('Insertion — elements (picker gated by parent)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/?story=editor-rich');
    await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });

    // Click on the inner Text element, then Select Parent to land on column
    await page.getByText('Inner Text', { exact: false }).first().click();
    await page.waitForTimeout(200);
    await page.locator('.pb-toolbar-content button[aria-label="Select Parent"]').click();
    await page.waitForTimeout(200);
    await page
      .locator('.pb-toolbar-content button[aria-label="Insert new Element"]')
      .waitFor({ state: 'visible', timeout: 5_000 });
    await page.locator('.pb-toolbar-content button[aria-label="Insert new Element"]').click();
    await page.locator('.modal.show').waitFor({ state: 'visible' });
    await page.waitForTimeout(300);
  });

  // Column-only elements should be visible when parent is column
  for (const id of ['header', 'raw', 'text', 'image', 'button']) {
    test(`element "${id}" is visible in Elements tab from column parent`, async ({ page }) => {
      const card = page.locator(`.modal.show [data-pb-id="${id}"]`).first();
      await expect(card).toBeVisible({ timeout: 5_000 });
    });
  }

  test('column itself is NOT in Elements tab from column parent', async ({ page }) => {
    await expect(page.locator('.modal.show [data-pb-id="column"]')).toHaveCount(0);
  });

  test('screenshot — InsertModal Elements tab (column parent)', async ({ page }) => {
    await page.waitForTimeout(300);
    await expect(page).toHaveScreenshot('editor-insert-modal-elements.png', SCREENSHOT_OPTS);
  });
});
