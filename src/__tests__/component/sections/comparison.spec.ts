// @vitest-environment jsdom
import { describe, test, expect, vi } from 'vitest';

import { ADAPTERS, mountSections } from './mountDataSection';

describe.each(ADAPTERS)('comparison, %s render', adapter => {
  test('reads its own words in the language of the page', async () => {
    const page = await mountSections(
      [
        {
          identifier: 'comparison',
          data: {
            main: {
              columns: [{ title: 'A' }, { title: 'B', highlight: true }],
              rows: [{ criterion: 'Reviews', values: 'cross\ncheck' }]
            }
          }
        }
      ],
      { adapter, locale: 'uk' }
    );

    await vi.waitFor(() => expect(page.find('table').exists()).toBe(true));
    const spoken = page.findAll('.pb-ds-sr').map(node => node.text());

    expect(page.find('.pb-comparison__badge').text()).toBe('Рекомендуємо');
    expect(spoken).toContain('Ні');
    expect(spoken).toContain('Так');
  });
});
