import { test, expect, Page } from '@playwright/test';

// ──────────────────────────────────────────────────────────────────────────────
// Children manager — sidebar-based structural list for specialized sections.
// Tests add / remove / reorder / flag-toggle on child blocks via the manager
// component (not the InsertModal picker, which is hidden for these sections).
// ──────────────────────────────────────────────────────────────────────────────

interface SectionMeta {
  sectionId: string;
  childIdentifier: string;
  defaultCount: number;
  sampleAnchor: string;
}

const SECTIONS: SectionMeta[] = [
  { sectionId: 'price', childIdentifier: 'price-card', defaultCount: 3, sampleAnchor: 'Pro' },
  { sectionId: 'cards', childIdentifier: 'card', defaultCount: 3, sampleAnchor: 'Feature One' },
  { sectionId: 'vertical-cards', childIdentifier: 'card', defaultCount: 2, sampleAnchor: 'Service One' },
  { sectionId: 'faq', childIdentifier: 'faq-item', defaultCount: 3, sampleAnchor: 'What is your product' },
  { sectionId: 'slider', childIdentifier: 'slide-item', defaultCount: 2, sampleAnchor: 'Slide One' }
];

// Walk up via Select Parent until we cannot any more (root level = section)
async function selectSectionRoot(page: Page): Promise<void> {
  for (let i = 0; i < 5; i++) {
    const sp = page.locator('.pb-toolbar-content button[aria-label="Select Parent"]');
    if ((await sp.count()) === 0) {
      break;
    }
    await sp.click();
    await page.waitForTimeout(200);
  }
}

async function insertSectionAndOpenSidebar(page: Page, sectionId: string): Promise<void> {
  await page.goto('/?story=editor-empty');
  await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });

  await page.locator('.pb-add-section button', { hasText: 'Add Section' }).click();
  await page.locator('.modal.show').waitFor({ state: 'visible' });
  await page.locator(`.modal.show [data-pb-id="${sectionId}"]`).first().click();
  await page.waitForTimeout(500);

  await page.locator('.pb-editor > div > .pb-base-element').first().click();
  await page.waitForTimeout(200);

  // Walk up to root section
  await selectSectionRoot(page);

  await page.locator('.pb-element-tools button[aria-label="Edit"]').click();
  await page.locator('.pb-options .b-sidebar').waitFor({ state: 'visible' });
  await page.waitForTimeout(500);
}

test.describe('Children manager — default rows match default schema', () => {
  for (const meta of SECTIONS) {
    test(`"${meta.sectionId}" shows ${meta.defaultCount} default rows`, async ({ page }) => {
      await insertSectionAndOpenSidebar(page, meta.sectionId);

      const rows = page.locator('.pb-children-manager .pb-cm-row');
      await expect(rows).toHaveCount(meta.defaultCount, { timeout: 5_000 });
    });
  }
});

test.describe('Children manager — add row creates new child', () => {
  for (const meta of SECTIONS) {
    test(`"${meta.sectionId}" + button creates ${meta.childIdentifier}`, async ({ page }) => {
      await insertSectionAndOpenSidebar(page, meta.sectionId);

      const initialCanvas = await page.locator('.pb-editor > div > .pb-base-element').count();

      await page.locator('.pb-children-manager .pb-cm-add').click();
      await page.waitForTimeout(400);

      const rows = page.locator('.pb-children-manager .pb-cm-row');
      await expect(rows).toHaveCount(meta.defaultCount + 1);

      // New child should appear in canvas (canvas count grows by 1)
      const after = await page.locator('.pb-editor > div > .pb-base-element').count();
      expect(after).toBeGreaterThan(initialCanvas);
    });
  }
});

test.describe('Children manager — remove row deletes child', () => {
  for (const meta of SECTIONS) {
    test(`"${meta.sectionId}" × button removes child`, async ({ page }) => {
      await insertSectionAndOpenSidebar(page, meta.sectionId);

      const initialCanvas = await page.locator('.pb-editor > div > .pb-base-element').count();

      // Click remove on first row
      await page.locator('.pb-children-manager .pb-cm-row .pb-cm-remove').first().click();
      await page.waitForTimeout(400);

      const rows = page.locator('.pb-children-manager .pb-cm-row');
      await expect(rows).toHaveCount(meta.defaultCount - 1);

      // Child element count drops in canvas
      const after = await page.locator('.pb-editor > div > .pb-base-element').count();
      expect(after).toBeLessThan(initialCanvas);
    });
  }
});

test.describe('Children manager — Price popular flag', () => {
  test('toggling popular flag updates child PriceCard data', async ({ page }) => {
    await insertSectionAndOpenSidebar(page, 'price');

    // First row is "Basic" with popular=false. Click its popular checkbox.
    const firstRow = page.locator('.pb-children-manager .pb-cm-row').first();
    const checkbox = firstRow.locator('input[type="checkbox"]').first();
    await expect(checkbox).not.toBeChecked();

    await checkbox.click();
    await page.waitForTimeout(400);

    await expect(checkbox).toBeChecked();
  });
});

test.describe('Children manager — display labels', () => {
  test('Price rows show plan titles ("Basic", "Pro", "Enterprise")', async ({ page }) => {
    await insertSectionAndOpenSidebar(page, 'price');

    const names = page.locator('.pb-children-manager .pb-cm-row .pb-cm-name');
    await expect(names).toHaveCount(3);
    const texts = await names.allTextContents();
    const joined = texts.join('|');
    expect(joined).toContain('Basic');
    expect(joined).toContain('Pro');
    expect(joined).toContain('Enterprise');
  });

  test('FAQ rows show question text', async ({ page }) => {
    await insertSectionAndOpenSidebar(page, 'faq');

    const names = page.locator('.pb-children-manager .pb-cm-row .pb-cm-name');
    const texts = (await names.allTextContents()).join('|');
    expect(texts).toContain('What is your product');
  });
});
