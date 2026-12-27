import { describe, it, expect } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
import { STORIES } from '../../../tests/visual/stories/index';

describe('playground stories index', () => {
  const storiesDir = path.resolve(__dirname, '../../../tests/visual/stories');

  const toPascal = (name: string): string =>
    name
      .split('-')
      .map(s => s.charAt(0).toUpperCase() + s.slice(1))
      .join('');

  it('lists the served stories in order, the generic one last', () => {
    expect(STORIES).toEqual([
      'hero',
      'cta',
      'cards',
      'about',
      'statistics',
      'faq',
      'slider',
      'price',
      'editor-empty',
      'editor-populated',
      'editor-rich',
      'editor-siblings',
      'section'
    ]);
    expect(new Set(STORIES).size).toBe(STORIES.length);
  });

  it('every story but the generic one has its component beside it', () => {
    const nonGeneric = STORIES.filter(s => s !== 'section');

    for (const name of nonGeneric) {
      const file = path.join(storiesDir, `${toPascal(name)}Story.vue`);

      expect(fs.existsSync(file), `missing component for ${name}: ${file}`).toBe(true);
    }
  });
});
