import { describe, test, expect, beforeEach, vi } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import * as _ from 'lodash-es';
import { clearRegistry, registerPlugin, registerVariants, getVariantsFor } from '../../../core/PluginRegistry';
import { SchemaElementList } from '../../../core/SchemaParser';

// Mock Vue SFCs to avoid SFC compilation in node env
vi.mock('../../../sections/render/Hero.vue', () => ({ default: {} }));
vi.mock('../../../sections/edit/HeroEdit.vue', () => ({ default: {} }));
vi.mock('../../../elements/render/Header.vue', () => ({ default: {} }));
vi.mock('../../../elements/render/Text.vue', () => ({ default: {} }));
vi.mock('../../../elements/render/Image.vue', () => ({ default: {} }));
vi.mock('../../../elements/render/Button.vue', () => ({ default: {} }));
vi.mock('../../../elements/render/Badge.vue', () => ({ default: {} }));
vi.mock('../../../elements/edit/BaseEditElement.vue', () => ({ default: {} }));

import Hero from '../../../sections/Hero';
import Header from '../../../elements/Header';
import Text from '../../../elements/Text';
import Image from '../../../elements/Image';
import Button from '../../../elements/Button';
import Badge from '../../../elements/Badge';
import heroVariants from '../../../sections/variants/hero';

beforeEach(() => {
  setActivePinia(createPinia());
  clearRegistry();
  registerPlugin({
    name: 'test:blocks',
    sections: [Hero] as any[],
    elements: [Header, Text, Image, Button, Badge] as any[]
  });
});

describe('PluginRegistry — design variants', () => {
  test('getVariantsFor returns the class-level static getVariants()', () => {
    const variants = getVariantsFor('hero');

    expect(Object.keys(variants)).toEqual(Object.keys(heroVariants));
    // `label` is an i18n KEY, not resolved text — InsertModal.vue's `trOrRaw()`
    // resolves it at display time (see sections/variants/hero.ts).
    expect(variants['split-dark'].label).toBe('page-builder.sections.hero.variants.split-dark.label');
  });

  test('host-registered variants merge with and override class-level ones', () => {
    registerVariants('hero', {
      'brand-launch': { label: 'Brand Launch', schema: { data: { main: {} } } },
      'split-dark': { label: 'Overridden', schema: { data: { main: {} } } }
    });

    const variants = getVariantsFor('hero');

    expect(variants['brand-launch'].label).toBe('Brand Launch');
    expect(variants['split-dark'].label).toBe('Overridden');
    expect(variants['centered-dark']).toBeTruthy();
  });

  test('registerPlugin({ variants }) registers host variants', () => {
    registerPlugin({
      name: 'test:host-variants',
      variants: { hero: { corp: { label: 'Corporate', schema: {} } } }
    });

    expect(getVariantsFor('hero').corp.label).toBe('Corporate');
  });

  test('identifiers without variants return an empty object', () => {
    expect(getVariantsFor('text')).toEqual({});
  });
});

describe('Variant insertion via SchemaParser', () => {
  test('addByName with a variant schema layers it over getDefaultSchema()', () => {
    const list = new SchemaElementList(null as any);
    const hero: any = list.addByName('hero', _.cloneDeep(heroVariants['split-dark'].schema));

    expect(hero).toBeTruthy();
    // Variant value wins over the default schema...
    expect(hero.getData('main.vertical-padding')).toBe('xl');
    expect(hero.getData('main.variant')).toBe('dark');
    // ...and the variant's explicit items replace slot auto-init.
    const roles = hero
      .getItems()
      .list()
      .map((c: any) => c.getProp('role'));

    expect(roles).toContain('badge');
    expect(roles).toContain('title');
    expect(roles).toContain('image');
    expect(hero.getData('additional.style.bg-gradient.type')).toBe('linear');
  });

  test('every insertion generates fresh ids (no id reuse across insertions)', () => {
    const list = new SchemaElementList(null as any);
    const a: any = list.addByName('hero', _.cloneDeep(heroVariants['centered-dark'].schema));
    const b: any = list.addByName('hero', _.cloneDeep(heroVariants['centered-dark'].schema));

    expect(a.getId()).not.toBe(b.getId());

    const aChildIds = a
      .getItems()
      .list()
      .map((c: any) => c.getId());
    const bChildIds = b
      .getItems()
      .list()
      .map((c: any) => c.getId());

    for (const id of aChildIds) {
      expect(bChildIds).not.toContain(id);
    }
  });

  test('mutating one insertion does not leak into the shared variant definition', () => {
    const original = _.cloneDeep(heroVariants['minimal-light'].schema);
    const list = new SchemaElementList(null as any);
    const hero: any = list.addByName('hero', _.cloneDeep(heroVariants['minimal-light'].schema));

    hero.setData({ main: { 'vertical-padding': 'sm' } });

    expect(heroVariants['minimal-light'].schema).toEqual(original);
  });
});
