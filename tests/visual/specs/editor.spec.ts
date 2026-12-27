import { test, expect, Page } from '@playwright/test';

const SCREENSHOT_OPTS = {
  maxDiffPixels: 200,
  threshold: 0.2,
  animations: 'disabled' as const
};

async function captureCriticalErrors(page: Page): Promise<string[]> {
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
// A. Empty editor
// ──────────────────────────────────────────────────────────────────────────────
test.describe('Editor — empty', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/?story=editor-empty');
    await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });
  });

  test('renders editor root', async ({ page }) => {
    await expect(page.locator('.pb-editor-main')).toBeVisible();
  });

  test('top toolbar visible with Save button', async ({ page }) => {
    await expect(page.locator('.pb-toolbar-card')).toBeVisible();
    await expect(
      page.locator('.pb-toolbar-card button[aria-label="Save"], .pb-toolbar-card button[title="Save"]').first()
    ).toBeVisible();
  });

  test('add-section card visible', async ({ page }) => {
    await expect(page.locator('.pb-add-section')).toBeVisible();
  });

  test('no critical Vue errors in console', async ({ page }) => {
    const errors = await captureCriticalErrors(page);

    await page.goto('/?story=editor-empty');
    await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });
    await page.waitForTimeout(500);
    const critical = filterCritical(errors);

    expect(critical, `Critical errors:\n${critical.join('\n')}`).toHaveLength(0);
  });

  test('screenshot baseline', async ({ page }) => {
    await page.waitForTimeout(300);
    await expect(page).toHaveScreenshot('editor-empty.png', SCREENSHOT_OPTS);
  });
});

// ──────────────────────────────────────────────────────────────────────────────
// B. Add a section via InsertModal
// ──────────────────────────────────────────────────────────────────────────────
test.describe('Editor — add section flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/?story=editor-empty');
    await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });
  });

  test('clicking Add Section opens InsertModal', async ({ page }) => {
    await page.locator('.pb-add-section button', { hasText: 'Add Section' }).click();
    await expect(page.locator('.modal.show')).toBeVisible({ timeout: 5_000 });
    await expect(page.locator('.modal.show .pb-insert-card').first()).toBeVisible();
  });

  test('clicking a section card adds it to editor', async ({ page }) => {
    const initialCount = await page.locator('.pb-section-row > .pb-base-element').count();

    await page.locator('.pb-add-section button', { hasText: 'Add Section' }).click();
    await page.locator('.modal.show').waitFor({ state: 'visible', timeout: 5_000 });
    await page.locator('.modal.show .pb-insert-card').first().click();
    await page.waitForTimeout(400);
    const newCount = await page.locator('.pb-section-row > .pb-base-element').count();

    expect(newCount).toBe(initialCount + 1);
  });
});

// ──────────────────────────────────────────────────────────────────────────────
// C. Populated editor — sanity render
// ──────────────────────────────────────────────────────────────────────────────
test.describe('Editor — populated', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/?story=editor-populated');
    await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });
  });

  test('2 sections render', async ({ page }) => {
    await expect(page.locator('.pb-section-row > .pb-base-element')).toHaveCount(2);
  });

  test('first section contains "My Hero Title"', async ({ page }) => {
    await expect(page.locator('.pb-section-row > .pb-base-element').first()).toContainText('My Hero Title');
  });

  test('screenshot baseline', async ({ page }) => {
    await page.waitForTimeout(300);
    await expect(page).toHaveScreenshot('editor-populated.png', SCREENSHOT_OPTS);
  });
});

// ──────────────────────────────────────────────────────────────────────────────
// D. Selection + element toolbar
// ──────────────────────────────────────────────────────────────────────────────
test.describe('Editor — selection', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/?story=editor-populated');
    await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });
  });

  test('clicking section adds .pb-selected class', async ({ page }) => {
    await page.locator('.pb-section-row > .pb-base-element').first().click();
    await expect(page.locator('.pb-editor .pb-selected')).toHaveCount(1);
  });

  test('floating toolbar appears after selection', async ({ page }) => {
    await page.locator('.pb-section-row > .pb-base-element').first().click();
    await expect(page.locator('.pb-toolbar-content')).toBeVisible({ timeout: 5_000 });
    await expect(page.locator('.pb-element-tools button[aria-label="Edit"]')).toBeVisible();
    await expect(page.locator('.pb-element-tools button[aria-label="Delete"]')).toBeVisible();
  });
});

// ──────────────────────────────────────────────────────────────────────────────
// E. Settings panel
// ──────────────────────────────────────────────────────────────────────────────
test.describe('Editor — options panel', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/?story=editor-populated');
    await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });
    await page.locator('.pb-section-row > .pb-base-element').first().click();
    await page.locator('.pb-element-tools button[aria-label="Edit"]').waitFor({ state: 'visible' });
  });

  test('clicking Edit opens .pb-options panel', async ({ page }) => {
    await page.locator('.pb-element-tools button[aria-label="Edit"]').click();
    await page.waitForTimeout(400);
    // Sidebar renders in either push (.pb-sidebar-push, ≥1024px) or drawer
    // (.pb-sidebar-drawer, <1024px) layout. The shared `.pb-options` class
    // identifies whichever variant is active.
    const sidebar = page.locator('.pb-options');

    await expect(sidebar).toBeVisible({ timeout: 5_000 });
  });

  test('options panel contains form inputs', async ({ page }) => {
    await page.locator('.pb-element-tools button[aria-label="Edit"]').click();
    await page.waitForTimeout(500);
    const inputs = page.locator('.pb-options input, .pb-options textarea, .pb-options select');
    const count = await inputs.count();

    expect(count).toBeGreaterThan(0);
  });

  test('screenshot with options panel open', async ({ page }) => {
    await page.locator('.pb-element-tools button[aria-label="Edit"]').click();
    await page.waitForTimeout(700);
    await expect(page).toHaveScreenshot('editor-options-panel.png', SCREENSHOT_OPTS);
  });
});

// ──────────────────────────────────────────────────────────────────────────────
// F. Delete element
// ──────────────────────────────────────────────────────────────────────────────
test.describe('Editor — delete', () => {
  // Deletion is immediate: there is no native confirm() dialog any more, so these
  // tests register no `page.once('dialog', …)` handler. If the builder regresses to
  // a blocking confirm, Playwright auto-dismisses it and the count stays at 2,
  // which fails the assertions below instead of hanging the run.
  test('section can be removed', async ({ page }) => {
    await page.goto('/?story=editor-populated');
    await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });
    await expect(page.locator('.pb-section-row > .pb-base-element')).toHaveCount(2);

    await page.locator('.pb-section-row > .pb-base-element').first().click();
    await page.locator('.pb-element-tools button[aria-label="Delete"]').waitFor({ state: 'visible' });

    await page.locator('.pb-element-tools button[aria-label="Delete"]').click();

    await expect(page.locator('.pb-section-row > .pb-base-element')).toHaveCount(1);
  });

  test('removing a section shows a Removed notice with Undo', async ({ page }) => {
    await page.goto('/?story=editor-populated');
    await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });
    await expect(page.locator('.pb-section-row > .pb-base-element')).toHaveCount(2);

    await page.locator('.pb-section-row > .pb-base-element').first().click();
    await page.locator('.pb-element-tools button[aria-label="Delete"]').waitFor({ state: 'visible' });
    await page.locator('.pb-element-tools button[aria-label="Delete"]').click();

    const notice = page.locator('.pb-status-bar__notice');

    await expect(notice).toBeVisible();
    await expect(notice).toContainText('Removed');

    await page.locator('.pb-status-bar__notice-undo').click();

    await expect(page.locator('.pb-section-row > .pb-base-element')).toHaveCount(2);
    await expect(page.locator('.pb-status-bar__notice')).toHaveCount(0);
  });

  test('notice dismisses itself after its lifetime', async ({ page }) => {
    await page.goto('/?story=editor-populated');
    await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });

    await page.locator('.pb-section-row > .pb-base-element').first().click();
    await page.locator('.pb-element-tools button[aria-label="Delete"]').waitFor({ state: 'visible' });
    await page.locator('.pb-element-tools button[aria-label="Delete"]').click();

    await expect(page.locator('.pb-status-bar__notice')).toBeVisible();
    // The notice lifetime is 6s; 8s leaves margin on a slow CI box.
    await expect(page.locator('.pb-status-bar__notice')).toHaveCount(0, { timeout: 8_000 });
  });

  test('screenshot after delete', async ({ page }) => {
    await page.goto('/?story=editor-populated');
    await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });
    await page.locator('.pb-section-row > .pb-base-element').first().click();
    await page.locator('.pb-element-tools button[aria-label="Delete"]').waitFor({ state: 'visible' });
    await page.locator('.pb-element-tools button[aria-label="Delete"]').click();
    await page.waitForTimeout(500);
    await expect(page).toHaveScreenshot('editor-after-delete.png', SCREENSHOT_OPTS);
  });
});

// ──────────────────────────────────────────────────────────────────────────────
// G. Move down (reorder via toolbar)
// ──────────────────────────────────────────────────────────────────────────────
test.describe('Editor — reorder', () => {
  test('move-down swaps first and second section', async ({ page }) => {
    await page.goto('/?story=editor-populated');
    await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });

    const firstBefore = await page.locator('.pb-section-row > .pb-base-element').first().innerText();

    expect(firstBefore).toContain('My Hero Title');

    await page.locator('.pb-section-row > .pb-base-element').first().click();
    await page.locator('.pb-element-tools button[aria-label="Move Right/Down"]').waitFor({ state: 'visible' });
    await page.locator('.pb-element-tools button[aria-label="Move Right/Down"]').click();
    await page.waitForTimeout(400);

    const firstAfter = await page.locator('.pb-section-row > .pb-base-element').first().innerText();

    expect(firstAfter).toContain('My CTA Title');
  });

  test('screenshot after move-down', async ({ page }) => {
    await page.goto('/?story=editor-populated');
    await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });
    await page.locator('.pb-section-row > .pb-base-element').first().click();
    await page.locator('.pb-element-tools button[aria-label="Move Right/Down"]').click();
    await page.waitForTimeout(500);
    await expect(page).toHaveScreenshot('editor-after-move-down.png', SCREENSHOT_OPTS);
  });
});

// ──────────────────────────────────────────────────────────────────────────────
// H. Page options modal
// ──────────────────────────────────────────────────────────────────────────────
test.describe('Editor — page options', () => {
  test('toolbar Settings button opens OptionsModal', async ({ page }) => {
    await page.goto('/?story=editor-empty');
    await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });

    await page.locator('.pb-toolbar-card button[aria-label="Settings"]').click();
    await expect(page.locator('.modal.show')).toBeVisible({ timeout: 5_000 });
  });
});

// ──────────────────────────────────────────────────────────────────────────────
// I. Sort boundaries
// ──────────────────────────────────────────────────────────────────────────────
test.describe('Editor — sort boundaries', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/?story=editor-populated');
    await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });
  });

  test('move-up on second section swaps with first', async ({ page }) => {
    await page.locator('.pb-section-row > .pb-base-element').nth(1).click();
    await page.locator('.pb-element-tools button[aria-label="Move Left/Up"]').waitFor({ state: 'visible' });
    await page.locator('.pb-element-tools button[aria-label="Move Left/Up"]').click();
    await page.waitForTimeout(400);
    const firstAfter = await page.locator('.pb-section-row > .pb-base-element').first().innerText();

    expect(firstAfter).toContain('My CTA Title');
  });

  test('move-up on first section wraps to last (roulette)', async ({ page }) => {
    await page.locator('.pb-section-row > .pb-base-element').first().click();
    await page.locator('.pb-element-tools button[aria-label="Move Left/Up"]').waitFor({ state: 'visible' });
    await page.locator('.pb-element-tools button[aria-label="Move Left/Up"]').click();
    await page.waitForTimeout(400);
    const firstAfter = await page.locator('.pb-section-row > .pb-base-element').first().innerText();

    // Roulette enabled in store: move-up at top wraps to bottom
    expect(firstAfter).toContain('My CTA Title');
  });

  test('move-down on last section wraps to first (roulette)', async ({ page }) => {
    await page.locator('.pb-section-row > .pb-base-element').nth(1).click();
    await page.locator('.pb-element-tools button[aria-label="Move Right/Down"]').waitFor({ state: 'visible' });
    await page.locator('.pb-element-tools button[aria-label="Move Right/Down"]').click();
    await page.waitForTimeout(400);
    const firstAfter = await page.locator('.pb-section-row > .pb-base-element').first().innerText();

    // Roulette enabled: move-down at bottom wraps to top
    expect(firstAfter).toContain('My CTA Title');
  });
});

// ──────────────────────────────────────────────────────────────────────────────
// J. Rich story baseline + Select Parent
// ──────────────────────────────────────────────────────────────────────────────
test.describe('Editor — rich story', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/?story=editor-rich');
    await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });
  });

  test('renders nested section→column→text', async ({ page }) => {
    await expect(page.locator('.pb-section-row > .pb-base-element').first()).toBeVisible();
    await expect(page.getByText('Inner Text')).toBeVisible();
  });

  test('screenshot baseline', async ({ page }) => {
    await page.waitForTimeout(300);
    await expect(page).toHaveScreenshot('editor-rich.png', SCREENSHOT_OPTS);
  });

  test('Select Parent walks up the tree', async ({ page }) => {
    // Click innermost text element
    await page.getByText('Inner Text').click();
    await page.waitForTimeout(200);
    await expect(page.locator('.pb-editor .pb-selected')).toHaveCount(1);

    // Walk up to parent (column)
    await page.locator('.pb-toolbar-content button[aria-label="Select Parent"]').click();
    await page.waitForTimeout(200);
    await expect(page.locator('.pb-editor .pb-selected')).toHaveCount(1);

    // Walk up to grandparent (section)
    await page.locator('.pb-toolbar-content button[aria-label="Select Parent"]').click();
    await page.waitForTimeout(200);
    await expect(page.locator('.pb-editor .pb-selected')).toHaveCount(1);
  });
});

// ──────────────────────────────────────────────────────────────────────────────
// K. Insert nested element via toolbar
// ──────────────────────────────────────────────────────────────────────────────
test.describe('Editor — insert nested element', () => {
  test('Insert Element button opens modal with at least Sections tab', async ({ page }) => {
    await page.goto('/?story=editor-populated');
    await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });

    // Hero is a leaf section with canBeInserted=true — Insert button should appear.
    // Per parent-type filter, Elements/Blocks tabs hide when no children accept this parent;
    // Sections tab always shows (sections aren't gated by parent type).
    await page.locator('.pb-section-row > .pb-base-element').first().click();
    await page.waitForTimeout(200);

    await page
      .locator('.pb-toolbar-content button[aria-label="Insert new Element"]')
      .waitFor({ state: 'visible', timeout: 5_000 });
    await page.locator('.pb-toolbar-content button[aria-label="Insert new Element"]').click();
    await expect(page.locator('.modal.show')).toBeVisible({ timeout: 5_000 });
    const tabCount = await page.locator('.modal.show .nav-tabs li, .modal.show [role="tablist"] [role="tab"]').count();

    expect(tabCount).toBeGreaterThanOrEqual(1);
    await expect(page.locator('.modal.show')).toContainText('Sections');
  });

  test('clicking section card in nested-insert modal closes modal', async ({ page }) => {
    await page.goto('/?story=editor-populated');
    await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });

    await page.locator('.pb-section-row > .pb-base-element').first().click();
    await page.waitForTimeout(200);

    await page
      .locator('.pb-toolbar-content button[aria-label="Insert new Element"]')
      .waitFor({ state: 'visible', timeout: 5_000 });
    await page.locator('.pb-toolbar-content button[aria-label="Insert new Element"]').click();
    await page.locator('.modal.show').waitFor({ state: 'visible' });

    // Switch to Sections tab and add a section — modal should close
    await page.locator('.modal.show').getByText('Sections', { exact: true }).first().click();
    await page.waitForTimeout(300);
    await page.locator('.modal.show [data-pb-id="cta"]').first().click();
    await page.waitForTimeout(400);

    await expect(page.locator('.modal.show')).toHaveCount(0);
  });
});

// ──────────────────────────────────────────────────────────────────────────────
// L. Live preview update (debounced 500ms)
// ──────────────────────────────────────────────────────────────────────────────
test.describe('Editor — live preview', () => {
  test('typing in title input updates preview after debounce', async ({ page }) => {
    await page.goto('/?story=editor-populated');
    await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });

    await page.locator('.pb-section-row > .pb-base-element').first().click();
    await page.locator('.pb-element-tools button[aria-label="Edit"]').waitFor({ state: 'visible' });
    await page.locator('.pb-element-tools button[aria-label="Edit"]').click();
    await page.waitForTimeout(400);

    const titleInput = page.locator('.pb-options input[type="text"], .pb-options textarea').first();

    await titleInput.waitFor({ state: 'visible', timeout: 5_000 });
    await titleInput.fill('Updated Hero Title');
    await page.waitForTimeout(700); // > 500ms debounce

    await expect(page.locator('.pb-section-row > .pb-base-element').first()).toContainText('Updated Hero Title');
  });
});

// ──────────────────────────────────────────────────────────────────────────────
// M. Element toolbar screenshot
// ──────────────────────────────────────────────────────────────────────────────
test.describe('Editor — element toolbar visuals', () => {
  test('screenshot of populated editor with first section selected', async ({ page }) => {
    await page.goto('/?story=editor-populated');
    await page.waitForSelector('.pb-editor-main', { timeout: 10_000 });
    await page.locator('.pb-section-row > .pb-base-element').first().click();
    await page.locator('.pb-toolbar-content').waitFor({ state: 'visible' });
    await page.waitForTimeout(400);
    await expect(page).toHaveScreenshot('editor-element-toolbar.png', SCREENSHOT_OPTS);
  });
});
