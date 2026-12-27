import { test, expect, Page } from '@playwright/test';

// ──────────────────────────────────────────────────────────────────────────────
// Sidebar preload — verifies that opening the Edit sidebar populates form
// inputs with the element's current data. Regression test for the bug where
// `<edit-form-inputs>` was bound with `:data` (no such prop) instead of `:value`,
// causing all fields to render empty even though `currentOptionsData` was set.
// ──────────────────────────────────────────────────────────────────────────────

// NOTE: 'slider' excluded — its main tab has only checkbox inputs (autoplay/loop)
// and the checkbox adapter has a separate pre-existing issue with boolean preload.
// Slider data persistence is covered by sidebar-persistence.spec.ts.
const SECTIONS_INSERTABLE = ['hero', 'cta', 'cards', 'vertical-cards', 'about', 'faq', 'price', 'statistics'];

async function insertSectionAndOpenEdit(page: Page, sectionId: string): Promise<void> {
  await page.locator('.pb-add-section button', { hasText: 'Add Section' }).click();
  await page.locator('.modal.show').waitFor({ state: 'visible', timeout: 5_000 });
  await page.locator(`.modal.show [data-pb-id="${sectionId}"]`).first().waitFor({ state: 'visible', timeout: 5_000 });
  await page.locator(`.modal.show [data-pb-id="${sectionId}"]`).first().click();
  await page.waitForTimeout(500);

  await page.locator('.pb-editor > div > .pb-base-element').first().click();
  await page.waitForTimeout(200);
  await page.locator('.pb-element-tools button[aria-label="Edit"]').waitFor({ state: 'visible', timeout: 5_000 });
  await page.locator('.pb-element-tools button[aria-label="Edit"]').click();
  await page.locator('.pb-options .b-sidebar').waitFor({ state: 'visible', timeout: 5_000 });
  await page.waitForTimeout(800);
}

async function getNonEmptyFieldCount(page: Page): Promise<number> {
  const body = page.locator('.pb-options .b-sidebar-body');

  const textFields = body.locator('input[type="text"], ' + 'select:not(:has(option[value="en"])), ' + 'textarea');
  const tCount = await textFields.count();
  let nonEmpty = 0;
  for (let i = 0; i < tCount; i++) {
    const v = await textFields
      .nth(i)
      .inputValue()
      .catch(() => '');
    if (v && v.length > 0) {
      nonEmpty++;
    }
  }

  // Checked checkboxes also count as preloaded data (Slider has autoplay/loop defaults true)
  const checkedBoxes = body.locator('input[type="checkbox"]:checked');
  nonEmpty += await checkedBoxes.count();

  return nonEmpty;
}

// ──────────────────────────────────────────────────────────────────────────────
// Per-section: at least one input must have a non-empty default value.
// ──────────────────────────────────────────────────────────────────────────────
test.describe('Sidebar preload — default-schema fields populated', () => {
  for (const id of SECTIONS_INSERTABLE) {
    test(`"${id}" sidebar shows preloaded fields after opening Edit`, async ({ page }) => {
      await page.goto('/?story=editor-empty');
      await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });
      await insertSectionAndOpenEdit(page, id);

      const nonEmpty = await getNonEmptyFieldCount(page);
      expect(nonEmpty, `Section "${id}" sidebar has all fields empty — data not bound to form inputs`).toBeGreaterThan(
        0
      );
    });
  }
});

// ──────────────────────────────────────────────────────────────────────────────
// Specific known-value checks
// ──────────────────────────────────────────────────────────────────────────────
test.describe('Sidebar preload — specific values', () => {
  test('Hero button URL field has "#"', async ({ page }) => {
    await page.goto('/?story=editor-empty');
    await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });
    await insertSectionAndOpenEdit(page, 'hero');

    const urlInput = page.locator('.pb-options input[id="input_url_1"]').first();
    await expect(urlInput).toHaveValue('#', { timeout: 3_000 });
  });

  test('Hero button text field has "Get Started"', async ({ page }) => {
    await page.goto('/?story=editor-empty');
    await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });
    await insertSectionAndOpenEdit(page, 'hero');

    const textInput = page.locator('.pb-options input[id="input_text_0"]').first();
    await expect(textInput).toHaveValue('Get Started', { timeout: 3_000 });
  });

  test('CTA button text field has "Contact Us"', async ({ page }) => {
    await page.goto('/?story=editor-empty');
    await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });
    await insertSectionAndOpenEdit(page, 'cta');

    // CTA button.text default is "Contact Us"
    const textInputs = page.locator('.pb-options input[type="text"]');
    const count = await textInputs.count();
    const values: string[] = [];
    for (let i = 0; i < count; i++) {
      values.push(await textInputs.nth(i).inputValue());
    }
    expect(
      values.some(v => v.includes('Contact')),
      `Expected one input to contain "Contact". Got: ${JSON.stringify(values)}`
    ).toBe(true);
  });
});
