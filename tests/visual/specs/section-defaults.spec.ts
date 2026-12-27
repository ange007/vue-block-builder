import { test, expect, Page } from '@playwright/test';

// ──────────────────────────────────────────────────────────────────────────────
// Section defaults — verifies that every insertable section and block renders
// with non-empty default content immediately after insertion.
// ──────────────────────────────────────────────────────────────────────────────

const SCREENSHOT_OPTS = {
  maxDiffPixels: 200,
  threshold: 0.2,
  animations: 'disabled' as const
};

const SECTIONS_INSERTABLE = ['hero', 'cta', 'cards', 'vertical-cards', 'about', 'faq', 'price', 'statistics', 'slider'];

// Text that must be visible inside the inserted section element.
// Derived from each class's getDefaultSchema().
const SECTION_EXPECTED_TEXT: Record<string, string> = {
  hero: 'Your Hero Title',
  cta: 'Ready to get started',
  cards: 'Our Features',
  'vertical-cards': 'Our Services',
  about: 'About Us',
  faq: 'Frequently Asked Questions',
  price: 'Pricing Plans',
  statistics: 'Key Numbers',
  slider: 'Slide One'
};

// Expected text from child block elements rendered inside their parent section.
const SECTION_BLOCK_TEXT: Record<string, string> = {
  cards: 'Feature One',
  'vertical-cards': 'Service One',
  faq: 'What is your product',
  price: 'Basic'
};

async function insertSection(page: Page, sectionId: string): Promise<void> {
  await page.locator('.pb-add-section button', { hasText: 'Add Section' }).click();
  await page.locator('.modal.show').waitFor({ state: 'visible', timeout: 5_000 });
  await page.locator(`.modal.show [data-pb-id="${sectionId}"]`).first().waitFor({ state: 'visible', timeout: 5_000 });
  await page.locator(`.modal.show [data-pb-id="${sectionId}"]`).first().click();
  await page.waitForTimeout(500);
}

function captureErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', msg => {
    if (msg.type() === 'error' || (msg.type() === 'warning' && msg.text().includes('[Vue warn]'))) {
      errors.push(msg.text());
    }
  });
  return errors;
}

function filterCritical(errors: string[]): string[] {
  return errors.filter(
    e =>
      e.includes('Error in setup') ||
      e.includes('Error in render') ||
      e.includes('is not a function') ||
      e.includes('Cannot read properties') ||
      e.includes('Failed to mount component')
  );
}

// ──────────────────────────────────────────────────────────────────────────────
// A. Non-empty content — generic (inner-text length check)
// ──────────────────────────────────────────────────────────────────────────────
test.describe('Section defaults — non-empty content', () => {
  for (const id of SECTIONS_INSERTABLE) {
    test(`"${id}" renders with content after insertion`, async ({ page }) => {
      const errors = captureErrors(page);

      await page.goto('/?story=editor-empty');
      await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });
      await insertSection(page, id);

      const section = page.locator('.pb-editor > div > .pb-base-element').first();
      await expect(section).toBeVisible({ timeout: 5_000 });

      const text = (await section.innerText()).replace(/\s+/g, ' ').trim();
      expect(text.length, `Section "${id}" has no visible text after insertion (got: "${text}")`).toBeGreaterThan(10);

      const critical = filterCritical(errors);
      expect(critical, `Critical Vue errors in "${id}":\n${critical.join('\n')}`).toHaveLength(0);
    });
  }
});

// ──────────────────────────────────────────────────────────────────────────────
// B. Specific expected text from getDefaultSchema()
// ──────────────────────────────────────────────────────────────────────────────
test.describe('Section defaults — expected text', () => {
  for (const [id, expectedText] of Object.entries(SECTION_EXPECTED_TEXT)) {
    test(`"${id}" shows "${expectedText}"`, async ({ page }) => {
      await page.goto('/?story=editor-empty');
      await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });
      await insertSection(page, id);

      const section = page.locator('.pb-editor > div > .pb-base-element').first();
      await expect(section).toContainText(expectedText, { timeout: 5_000 });
    });
  }
});

// ──────────────────────────────────────────────────────────────────────────────
// C. Block children default content inside parent sections
// ──────────────────────────────────────────────────────────────────────────────
test.describe('Section defaults — child block content', () => {
  for (const [id, expectedText] of Object.entries(SECTION_BLOCK_TEXT)) {
    test(`"${id}" section renders child block with "${expectedText}"`, async ({ page }) => {
      await page.goto('/?story=editor-empty');
      await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });
      await insertSection(page, id);

      const section = page.locator('.pb-editor > div > .pb-base-element').first();
      await expect(section).toContainText(expectedText, { timeout: 5_000 });
    });
  }

  test('slider section renders 2 slide children', async ({ page }) => {
    await page.goto('/?story=editor-empty');
    await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });
    await insertSection(page, 'slider');
    const section = page.locator('.pb-editor > div > .pb-base-element').first();
    await expect(section).toContainText('Slide One', { timeout: 5_000 });
    await expect(section).toContainText('Slide Two', { timeout: 5_000 });
  });

  test('price section renders 3 plan children (Basic, Pro, Enterprise)', async ({ page }) => {
    await page.goto('/?story=editor-empty');
    await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });
    await insertSection(page, 'price');
    const section = page.locator('.pb-editor > div > .pb-base-element').first();
    await expect(section).toContainText('Basic', { timeout: 5_000 });
    await expect(section).toContainText('Pro', { timeout: 5_000 });
    await expect(section).toContainText('Enterprise', { timeout: 5_000 });
  });

  test('faq section renders 3 question children', async ({ page }) => {
    await page.goto('/?story=editor-empty');
    await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });
    await insertSection(page, 'faq');
    const section = page.locator('.pb-editor > div > .pb-base-element').first();
    await expect(section).toContainText('What is your product', { timeout: 5_000 });
    await expect(section).toContainText('How does it work', { timeout: 5_000 });
    await expect(section).toContainText('How do I get started', { timeout: 5_000 });
  });

  test('cards section renders 3 card children', async ({ page }) => {
    await page.goto('/?story=editor-empty');
    await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });
    await insertSection(page, 'cards');
    const section = page.locator('.pb-editor > div > .pb-base-element').first();
    await expect(section).toContainText('Feature One', { timeout: 5_000 });
    await expect(section).toContainText('Feature Two', { timeout: 5_000 });
    await expect(section).toContainText('Feature Three', { timeout: 5_000 });
  });

  test('statistics section renders 4 stat items', async ({ page }) => {
    await page.goto('/?story=editor-empty');
    await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });
    await insertSection(page, 'statistics');
    const section = page.locator('.pb-editor > div > .pb-base-element').first();
    await expect(section).toContainText('100+', { timeout: 5_000 });
    await expect(section).toContainText('5+', { timeout: 5_000 });
    await expect(section).toContainText('99%', { timeout: 5_000 });
    await expect(section).toContainText('24/7', { timeout: 5_000 });
  });

  test('about section renders story and mission items', async ({ page }) => {
    await page.goto('/?story=editor-empty');
    await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });
    await insertSection(page, 'about');
    const section = page.locator('.pb-editor > div > .pb-base-element').first();
    await expect(section).toContainText('Our Story', { timeout: 5_000 });
    await expect(section).toContainText('Our Mission', { timeout: 5_000 });
  });
});
