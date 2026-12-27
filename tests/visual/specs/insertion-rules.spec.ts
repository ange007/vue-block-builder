import { test, expect } from '@playwright/test';

// ──────────────────────────────────────────────────────────────────────────────
// Insertion rules — verifies the new parent-child gating:
//   - Basic elements (text/header/button/image/raw) only insert into Column
//   - Column only inserts into Section
//   - Specialized sections (Price/Cards/Faq/Slider/VerticalCards) hide
//     manual-insertion picker tabs entirely (children managed via sidebar)
// ──────────────────────────────────────────────────────────────────────────────

test.describe('Insertion rules — element gating by parent type', () => {
  test('Elements tab visible & populated when parent is column (editor-rich)', async ({ page }) => {
    await page.goto('/?story=editor-rich');
    await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });

    // editor-rich: section → column → text. Click text → Select Parent → column
    await page.getByText('Inner Text', { exact: false }).first().click();
    await page.waitForTimeout(200);
    await page.locator('.pb-toolbar-content button[aria-label="Select Parent"]').click();
    await page.waitForTimeout(200);

    await page.locator('.pb-toolbar-content button[aria-label="Insert new Element"]').click();
    await page.locator('.modal.show').waitFor({ state: 'visible' });
    await page.waitForTimeout(300);

    // Each column-only element should be in Elements tab
    for (const id of ['text', 'header', 'button', 'image', 'raw']) {
      await expect(page.locator(`.modal.show [data-pb-id="${id}"]`).first()).toBeVisible();
    }

    // Column itself NOT in Elements tab (Column accepts only section)
    await expect(page.locator('.modal.show [data-pb-id="column"]')).toHaveCount(0);
  });

  test('Elements tab hidden when parent is Hero (no element accepts Hero)', async ({ page }) => {
    await page.goto('/?story=editor-populated');
    await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });

    await page.locator('.pb-editor > div > .pb-base-element').first().click();
    await page.waitForTimeout(200);
    await page.locator('.pb-toolbar-content button[aria-label="Insert new Element"]').click();
    await page.locator('.modal.show').waitFor({ state: 'visible' });

    // Elements tab should NOT appear (no eligible elements)
    const elementsTab = page.locator('.modal.show').getByText('Elements', { exact: true });
    await expect(elementsTab).toHaveCount(0);
  });

  test('Sections tab always shows for non-specialized parents', async ({ page }) => {
    await page.goto('/?story=editor-populated');
    await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });
    await page.locator('.pb-editor > div > .pb-base-element').first().click();
    await page.waitForTimeout(200);
    await page.locator('.pb-toolbar-content button[aria-label="Insert new Element"]').click();
    await page.locator('.modal.show').waitFor({ state: 'visible' });

    await expect(page.locator('.modal.show').getByText('Sections', { exact: true })).toBeVisible();
  });
});

test.describe('Insertion rules — specialized sections hide picker', () => {
  const SPECIALIZED = ['price', 'cards', 'vertical-cards', 'faq', 'slider'];

  for (const sectionId of SPECIALIZED) {
    test(`"${sectionId}" hides Insert button (allowsManualChildInsertion=false)`, async ({ page }) => {
      await page.goto('/?story=editor-empty');
      await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });

      // Insert the specialized section
      await page.locator('.pb-add-section button', { hasText: 'Add Section' }).click();
      await page.locator('.modal.show').waitFor({ state: 'visible' });
      await page.locator(`.modal.show [data-pb-id="${sectionId}"]`).first().click();
      await page.waitForTimeout(500);

      // Click first element (might be section OR an inner child block).
      // Walk up parent chain via Select Parent until root (section level).
      await page.locator('.pb-editor > div > .pb-base-element').first().click();
      await page.waitForTimeout(200);

      for (let i = 0; i < 5; i++) {
        const sp = page.locator('.pb-toolbar-content button[aria-label="Select Parent"]');
        if ((await sp.count()) === 0) {
          break;
        }
        await sp.click();
        await page.waitForTimeout(200);
      }

      // Insert button should NOT be visible (allowsManualChildInsertion=false)
      await expect(page.locator('.pb-toolbar-content button[aria-label="Insert new Element"]')).toHaveCount(0);
    });
  }
});

test.describe('Insertion rules — addElement defensive validation', () => {
  test('clicking section tab from Hero parent still works (sections always allowed)', async ({ page }) => {
    await page.goto('/?story=editor-populated');
    await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });

    const initial = await page.locator('.pb-editor > div > .pb-base-element').count();

    await page.locator('.pb-editor > div > .pb-base-element').first().click();
    await page.waitForTimeout(200);
    await page.locator('.pb-toolbar-content button[aria-label="Insert new Element"]').click();
    await page.locator('.modal.show').waitFor({ state: 'visible' });

    // Switch to Sections tab and add CTA
    await page.locator('.modal.show').getByText('Sections', { exact: true }).first().click();
    await page.waitForTimeout(300);
    await page.locator('.modal.show [data-pb-id="cta"]').first().click();
    await page.waitForTimeout(400);

    // Section count went up
    const after = await page.locator('.pb-editor > div > .pb-base-element').count();
    expect(after).toBeGreaterThan(initial);
  });
});
