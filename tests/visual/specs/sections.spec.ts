import { test, expect } from '@playwright/test';

const STORIES = [
  { name: 'hero', selector: 'section.pb-hero', label: 'Hero' },
  { name: 'cta', selector: 'section.pb-cta', label: 'CTA' },
  { name: 'cards', selector: 'section.pb-cards-section', label: 'Cards' },
  { name: 'about', selector: 'section.pb-about-section', label: 'About' },
  { name: 'statistics', selector: 'section.pb-statistics-section', label: 'Statistics' },
  { name: 'faq', selector: 'section.pb-faq-section', label: 'FAQ' },
  { name: 'slider', selector: 'section.pb-slider-section', label: 'Slider' },
  { name: 'price', selector: 'section.pb-price-section', label: 'Price' }
];

test('index page loads all story links', async ({ page }) => {
  await page.goto('/');
  for (const { name } of STORIES) {
    await expect(page.locator(`a[href*="story=${name}"]`)).toBeVisible();
  }
});

for (const { name, selector, label } of STORIES) {
  test.describe(label, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/?story=${name}`);
      await page.waitForSelector(selector, { timeout: 10_000 });
    });

    test('renders section root element', async ({ page }) => {
      await expect(page.locator(selector).first()).toBeVisible();
    });

    test('no Vue errors in console', async ({ page }) => {
      const errors: string[] = [];
      page.on('console', msg => {
        if (msg.type() === 'error' || (msg.type() === 'warning' && msg.text().includes('[Vue warn]'))) {
          errors.push(msg.text());
        }
      });
      await page.goto(`/?story=${name}`);
      await page.waitForSelector(selector, { timeout: 10_000 });
      await page.waitForTimeout(300);

      const critical = errors.filter(
        e =>
          e.includes('Error in setup') ||
          e.includes('Error in render') ||
          e.includes('is not a function') ||
          e.includes('Cannot read properties')
      );
      expect(critical, `Vue errors in ${label}: ${critical.join('\n')}`).toHaveLength(0);
    });

    test(`screenshot matches`, async ({ page }) => {
      await expect(page).toHaveScreenshot(`${name}.png`, {
        maxDiffPixels: 200,
        threshold: 0.2
      });
    });
  });
}

test.describe('Hero specific', () => {
  test('renders badge when provided', async ({ page }) => {
    await page.goto('/?story=hero');
    await page.waitForSelector('section.pb-hero');
    await expect(page.locator('.pb-hero-badge').first()).toBeVisible();
    await expect(page.locator('.pb-hero-badge').first()).toContainText('New');
  });

  test('centered layout renders centered class', async ({ page }) => {
    await page.goto('/?story=hero');
    await page.waitForSelector('.pb-hero--centered');
    await expect(page.locator('.pb-hero--centered')).toBeVisible();
    await expect(page.locator('.pb-hero-centered')).toBeVisible();
  });

  test('primary button is visible', async ({ page }) => {
    await page.goto('/?story=hero');
    await expect(
      page.locator('.pb-hero').first().locator('button, a').filter({ hasText: 'Get Started' })
    ).toBeVisible();
  });
});

test.describe('CTA specific', () => {
  test('title renders via v-html', async ({ page }) => {
    await page.goto('/?story=cta');
    await page.waitForSelector('section.pb-cta');
    await expect(page.locator('.pb-cta-title strong')).toBeVisible();
  });
});

test.describe('Statistics specific', () => {
  test('stat values render', async ({ page }) => {
    await page.goto('/?story=statistics');
    await page.waitForSelector('section.pb-statistics-section');
    await expect(page.locator('.pb-stat-value').first()).toBeVisible();
    await expect(page.locator('.pb-stat-value').first()).toContainText('10K+');
  });
});

test.describe('FAQ specific', () => {
  test('FAQ items render', async ({ page }) => {
    await page.goto('/?story=faq');
    await page.waitForSelector('section.pb-faq-section');
    await expect(page.locator('details, .pb-faq-item').first()).toBeVisible();
  });
});
