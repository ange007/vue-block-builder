import { describe, test, expect, beforeEach, vi } from 'vitest';
import { clearRegistry, registerPlugin } from '../../../core/PluginRegistry';

// Mock Vue SFCs to avoid SFC compilation in node env
vi.mock('../../../sections/render/Hero.vue', () => ({ default: {} }));
vi.mock('../../../sections/edit/HeroEdit.vue', () => ({ default: {} }));
vi.mock('../../../elements/render/Header.vue', () => ({ default: {} }));
vi.mock('../../../elements/render/Text.vue', () => ({ default: {} }));
vi.mock('../../../elements/edit/HeaderEdit.vue', () => ({ default: {} }));
vi.mock('../../../elements/edit/TextEdit.vue', () => ({ default: {} }));
vi.mock('../../../elements/edit/BaseEditElement.vue', () => ({ default: {} }));

import Hero from '../../../sections/Hero';
import Header from '../../../elements/Header';
import Text from '../../../elements/Text';

beforeEach(() => {
  clearRegistry();
  registerPlugin({
    name: 'test:sections',
    sections: [Hero] as any[]
  });
  registerPlugin({
    name: 'test:elements',
    elements: [Header, Text] as any[]
  });
});

describe('BaseElement.findChildByRole / hasRole', () => {
  test('findChildByRole returns child whose props.role matches', () => {
    const hero = new Hero(undefined, {
      items: [
        { identifier: 'header', props: { role: 'title' }, data: { main: { text: 'T' } } },
        { identifier: 'text', props: { role: 'subtitle' }, data: { main: { text: 'S' } } }
      ]
    });
    const title = hero.findChildByRole('title');

    expect(title).toBeTruthy();
    expect(title?.getIdentifier()).toBe('header');
  });

  test('findChildByRole returns undefined when role missing', () => {
    const hero = new Hero(undefined, { items: [] });

    expect(hero.findChildByRole('nonexistent-role')).toBeUndefined();
  });

  test('hasRole reports true when child exists', () => {
    const hero = new Hero(undefined, {
      items: [{ identifier: 'header', props: { role: 'title' } }]
    });

    expect(hero.hasRole('title')).toBe(true);
    expect(hero.hasRole('subtitle')).toBe(false);
  });
});
