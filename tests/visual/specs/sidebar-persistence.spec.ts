import { test, expect, Page } from '@playwright/test';

// ──────────────────────────────────────────────────────────────────────────────
// Sidebar persistence — verifies that changing an input in the element options
// sidebar does NOT clear / wipe the section content.
//
// Regression test for the isFlatten bug: ElementSidebar.vue was missing
// `:is-flatten="false"` on <edit-form-inputs>, causing vue-edit-form-inputs
// Tabs to call `unflattenData('main', data)` which looked for dot-prefixed keys
// ('main.title') but the data had nested structure ({ main: { title: '...' } }),
// returning {} for every tab — wiping all element data on any sidebar change.
// ──────────────────────────────────────────────────────────────────────────────

const SECTIONS_INSERTABLE = ['hero', 'cta', 'cards', 'vertical-cards', 'about', 'faq', 'price', 'statistics', 'slider'];

// For each section, the text that must still be visible after a sidebar change.
// Text comes from non-main-input data (child blocks or secondary fields) that
// would disappear only if _data is completely wiped.
const SECTION_ANCHOR_TEXT: Record<string, string> = {
  hero: 'Your Hero Title',
  cta: 'Ready to get started',
  cards: 'Feature One',
  'vertical-cards': 'Service One',
  about: 'Our Story',
  faq: 'What is your product',
  price: 'Basic',
  statistics: '100+',
  slider: 'Slide One'
};

const BLOCK_TESTS = [
  { parentSection: 'faq', clickText: 'What is your product', blockName: 'faq-item', anchorText: 'How does it work' },
  { parentSection: 'cards', clickText: 'Feature One', blockName: 'card', anchorText: 'Feature Two' },
  { parentSection: 'price', clickText: 'Basic', blockName: 'price-card', anchorText: 'Pro' },
  { parentSection: 'vertical-cards', clickText: 'Service One', blockName: 'card', anchorText: 'Service Two' }
];

// ──────────────────────────────────────────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────────────────────────────────────────

async function insertSection(page: Page, sectionId: string): Promise<void> {
  await page.locator('.pb-add-section button', { hasText: 'Add Section' }).click();
  await page.locator('.modal.show').waitFor({ state: 'visible', timeout: 5_000 });
  await page.locator(`.modal.show [data-pb-id="${sectionId}"]`).first().waitFor({ state: 'visible', timeout: 5_000 });
  await page.locator(`.modal.show [data-pb-id="${sectionId}"]`).first().click();
  await page.waitForTimeout(500);
}

async function openSidebar(page: Page): Promise<void> {
  const editBtn = page.locator('.pb-element-tools button[aria-label="Edit"]');
  await editBtn.waitFor({ state: 'visible', timeout: 5_000 });
  await editBtn.click();
  await page.locator('.pb-options .b-sidebar').waitFor({ state: 'visible', timeout: 5_000 });
  await page.waitForTimeout(300);
}

/**
 * Attempts to change any visible input in the sidebar.
 * Returns true if an input was found and changed, false otherwise.
 * Priority: text input → number → select → checkbox → contenteditable
 */
async function changeSidebarInput(page: Page): Promise<boolean> {
  const body = page.locator('.pb-options .b-sidebar-body');

  const textInput = body.locator('input[type="text"]').first();
  if (await textInput.isVisible().catch(() => false)) {
    const current = await textInput.inputValue().catch(() => '');
    await textInput.fill(current + 'x');
    return true;
  }

  const numInput = body.locator('input[type="number"]').first();
  if (await numInput.isVisible().catch(() => false)) {
    await numInput.fill('42');
    return true;
  }

  // Bootstrap-vue select
  const selectEl = body.locator('select').first();
  if (await selectEl.isVisible().catch(() => false)) {
    const opts = await selectEl.locator('option').all();
    if (opts.length > 1) {
      const val = (await opts[opts.length > 2 ? 1 : 0].getAttribute('value')) ?? '';
      if (val) {
        await selectEl.selectOption(val);
        return true;
      }
    }
  }

  // Checkbox / toggle switch
  const checkbox = body.locator('input[type="checkbox"]').first();
  if (await checkbox.isVisible().catch(() => false)) {
    await checkbox.click();
    return true;
  }

  // Rich-text / editor (contenteditable)
  const editor = body.locator('[contenteditable="true"]').first();
  if (await editor.isVisible().catch(() => false)) {
    await editor.click();
    await page.keyboard.press('End');
    await page.keyboard.type('x');
    return true;
  }

  return false;
}

// ──────────────────────────────────────────────────────────────────────────────
// A. Sections — insert, open sidebar, change input, assert content preserved
// ──────────────────────────────────────────────────────────────────────────────
test.describe('Sidebar persistence — sections', () => {
  for (const id of SECTIONS_INSERTABLE) {
    test(`"${id}": content preserved after sidebar input change`, async ({ page }) => {
      await page.goto('/?story=editor-empty');
      await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });
      await insertSection(page, id);

      // Capture anchor text before any interaction
      const section = page.locator('.pb-editor > div > .pb-base-element').first();
      const anchorText = SECTION_ANCHOR_TEXT[id];

      // Select the section
      await section.click();
      await page.waitForTimeout(200);
      await openSidebar(page);

      const changed = await changeSidebarInput(page);
      expect(changed, `No visible inputs found in sidebar for section "${id}"`).toBe(true);

      // Wait for debounce (500ms) + buffer
      await page.waitForTimeout(700);

      // Section must still show anchor text — data wipe would remove it
      await expect(section).toContainText(anchorText, { timeout: 3_000 });

      // General non-empty safeguard
      const text = (await section.innerText()).replace(/\s+/g, ' ').trim();
      expect(text.length, `Section "${id}" content was cleared after sidebar change`).toBeGreaterThan(10);
    });
  }
});

// ──────────────────────────────────────────────────────────────────────────────
// B. Blocks — select child block, open sidebar, change input, assert sibling
//    block still visible (proves parent element data was not wiped)
// ──────────────────────────────────────────────────────────────────────────────
test.describe('Sidebar persistence — blocks', () => {
  for (const { parentSection, clickText, blockName, anchorText } of BLOCK_TESTS) {
    test(`"${blockName}" in "${parentSection}": sibling preserved after sidebar change`, async ({ page }) => {
      await page.goto('/?story=editor-empty');
      await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });
      await insertSection(page, parentSection);

      // Click the child block by its default text to select it
      await page.getByText(clickText, { exact: false }).first().click();
      await page.waitForTimeout(200);
      await openSidebar(page);

      const changed = await changeSidebarInput(page);
      expect(changed, `No visible inputs in sidebar for block "${blockName}"`).toBe(true);

      await page.waitForTimeout(700);

      // Sibling block (anchorText) must still be visible
      const section = page.locator('.pb-editor > div > .pb-base-element').first();
      await expect(section).toContainText(anchorText, { timeout: 3_000 });

      // General safeguard — section must still have content
      const text = (await section.innerText()).replace(/\s+/g, ' ').trim();
      expect(
        text.length,
        `Section "${parentSection}" content was cleared after editing "${blockName}" sidebar`
      ).toBeGreaterThan(10);
    });
  }
});

// ──────────────────────────────────────────────────────────────────────────────
// C. Elements — use EditorRichStory (section → column → text element)
// ──────────────────────────────────────────────────────────────────────────────
test.describe('Sidebar persistence — elements', () => {
  test('text element: sidebar change does not clear element content', async ({ page }) => {
    await page.goto('/?story=editor-rich');
    await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });

    // Click the text element (contains "Inner Text")
    await page.getByText('Inner Text', { exact: false }).first().click();
    await page.waitForTimeout(200);
    await openSidebar(page);

    const changed = await changeSidebarInput(page);
    expect(changed, 'No visible inputs in sidebar for text element').toBe(true);

    await page.waitForTimeout(700);

    // The section wrapper should still be visible and non-trivially non-empty
    const section = page.locator('.pb-editor > div > .pb-base-element').first();
    await expect(section).toBeVisible({ timeout: 3_000 });
    const text = (await section.innerText()).replace(/\s+/g, ' ').trim();
    expect(text.length, 'Text element content was cleared after sidebar change').toBeGreaterThan(5);
  });

  test('column element: sidebar change does not clear section structure', async ({ page }) => {
    await page.goto('/?story=editor-rich');
    await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });

    // Select the column (parent of text, so click text then Select Parent)
    await page.getByText('Inner Text', { exact: false }).first().click();
    await page.waitForTimeout(200);
    await page
      .locator('.pb-toolbar-content button[aria-label="Select Parent"]')
      .waitFor({ state: 'visible', timeout: 5_000 });
    await page.locator('.pb-toolbar-content button[aria-label="Select Parent"]').click();
    await page.waitForTimeout(200);
    await openSidebar(page);

    const changed = await changeSidebarInput(page);
    // Column might have no main-tab inputs; don't fail if none found — just verify structure
    if (changed) {
      await page.waitForTimeout(700);
    }

    const section = page.locator('.pb-editor > div > .pb-base-element').first();
    await expect(section).toBeVisible({ timeout: 3_000 });
    await expect(section).toContainText('Inner Text', { timeout: 3_000 });
  });
});
