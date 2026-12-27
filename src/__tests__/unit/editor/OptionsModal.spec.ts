/**
 * Unit tests for OptionsModal's per-tab input builders (mainInputs/customInputs/
 * seoInputs/brandInputs/profilesInputs). Profiles used to be a bespoke
 * ProfilesManager component rendered as a plain sibling of the schema-driven
 * tabs — it's now its own schema-driven tab too (see OptionsModal.vue),
 * synced live to the page-builder store by watchers rather than through the
 * page's own persisted settings directly. Tests call the methods directly on
 * the component options object, no mounting needed (avoids jsdom requirement).
 */
import { describe, test, expect } from 'vitest';
import OptionsModalDef from '../../../editor/OptionsModal.vue';
import { pageSettingsPresets } from '../../../editor/pageSettings';

// Minimal $t mock: returns the key itself so we can verify exact key usage.
// To detect "wrong" top-level keys like $t('Pending'), we check the returned
// value equals the input key — meaning no translation was found.
function $t(key: string): string {
  // Simulate a realistic i18n that only knows the correct full-path keys
  const knownKeys: Record<string, string> = {
    'page-builder.options-modal.main.title': 'Main',
    'page-builder.options-modal.main.inputs.title': 'Title',
    'page-builder.options-modal.main.inputs.slug': 'Slug',
    'page-builder.options-modal.main.inputs.lang': 'Language',
    'page-builder.options-modal.main.inputs.status': 'Status',
    'page-builder.options-modal.main.inputs.show_in_menu': 'Show In Menu',
    'page-builder.options-modal.main.inputs.page-size': 'Page Size',
    'page-builder.options-modal.custom.title': 'Custom',
    'page-builder.options-modal.custom.inputs.style': 'Style',
    'page-builder.options-modal.custom.inputs.classes': 'Classes',
    'page-builder.options-modal.seo.title': 'SEO',
    'page-builder.seo.meta-title': 'Meta Title',
    'page-builder.seo.description': 'Description',
    'page-builder.seo.og-image': 'OG Image',
    'page-builder.seo.canonical': 'Canonical URL',
    'page-builder.seo.robots': 'Robots',
    'page-builder.brand.title': 'Brand',
    'page-builder.brand.colors': 'Color',
    'page-builder.brand.font-heading': 'Heading Font',
    'page-builder.brand.font-body': 'Body Font',
    'page-builder.brand.radius': 'Border Radius',
    // Correct locale paths for status and page-size labels
    'page-builder.elements.labels.Pending': 'Pending',
    'page-builder.elements.labels.Published': 'Published',
    'page-builder.elements.labels.Full': 'Full',
    'page-builder.elements.labels.Boxed': 'Boxed'
  };

  return knownKeys[key] ?? key; // Returns raw key if not found — test can detect this
}

const $i18n = { availableLocales: ['en', 'uk'], locale: 'en' };

function makeCtx(storeOverrides: Record<string, unknown> = {}) {
  const methods = (OptionsModalDef as any).methods;
  const ctx: any = {
    $t,
    $i18n,
    pageBuilderStore: { profiles: [], activeProfileId: '', ...storeOverrides }
  };

  // Bind every method to the same ctx so `this._brandTabLabel()` etc. work
  // when one method calls another (mirrors real component `this` binding).
  for (const key of Object.keys(methods)) {
    ctx[key] = methods[key].bind(ctx);
  }

  return ctx;
}

/** Flatten EFI schema inputs walking through `columns` / `column` containers. */
function flattenInputs(inputs: any[]): any[] {
  const out: any[] = [];

  for (const inp of inputs ?? []) {
    if (inp?.type === 'columns') {
      for (const col of inp.items ?? inp.inputs ?? []) {
        out.push(...flattenInputs(col.inputs ?? []));
      }

      continue;
    }

    if (inp?.type === 'column') {
      out.push(...flattenInputs(inp.inputs ?? []));

      continue;
    }

    if (inp?.type === 'compact-list' || inp?.type === 'list') {
      out.push(...flattenInputs(inp.inputs ?? []));

      continue;
    }

    out.push(inp);
  }

  return out;
}

function getItems(input: any): Record<string, string> {
  // Selects use top-level `items` (so SchemaParser normalizes to options array).
  return input?.items ?? input?.options?.items ?? input?.props?.items;
}

function getInput(inputs: any[], key: string) {
  return flattenInputs(inputs).find((i: any) => (i.key ?? i.model ?? i.name) === key);
}

describe('OptionsModal — every select uses top-level items (NOT options.items)', () => {
  // SchemaParser only normalizes top-level `items` → options array. Putting
  // items in options.items leaves the select with no renderable options,
  // resulting in an empty <select> with zero <option> children. This test
  // catches regressions where someone re-introduces InputBuilder.setOption('items', ...).
  test('every select input across all tabs has items at top level', () => {
    const ctx = makeCtx();
    const allInputs = [
      ...ctx.mainInputs(),
      ...ctx.customInputs(),
      ...ctx.seoInputs(),
      ...ctx.brandInputs(),
      ...ctx.profilesInputs()
    ];
    const selects = flattenInputs(allInputs).filter((i: any) => i.type === 'select');

    expect(selects.length).toBeGreaterThan(0);
    for (const sel of selects) {
      expect(sel.items, `select '${sel.key}' has no top-level items`).toBeDefined();
      const isObjectMap = sel.items && typeof sel.items === 'object' && !Array.isArray(sel.items);
      const isArray = Array.isArray(sel.items);

      expect(isObjectMap || isArray, `select '${sel.key}' items is invalid type`).toBe(true);
      expect(
        sel.options?.items,
        `select '${sel.key}' must NOT have options.items (use top-level items)`
      ).toBeUndefined();
    }
  });
});

describe('OptionsModal — main tab', () => {
  // The CMS fields (slug, status, show_in_menu) are the host's: the library ships only what every page has.
  test('without a host schema: title and lang only', () => {
    const ctx = makeCtx();
    const keys = ctx.mainInputs().map((i: any) => i.key ?? i.model);

    expect(keys).toEqual(['title', 'lang']);
  });

  test('the host schema adds slug, status and show_in_menu (the presets keep the old keys)', () => {
    const ctx = makeCtx();

    ctx.pageSettingsSchema = (defaults: any[], c: any) => [
      ...defaults,
      pageSettingsPresets.slug(c.t),
      pageSettingsPresets.status(c.t),
      pageSettingsPresets.showInMenu(c.t)
    ];
    const keys = ctx.mainInputs().map((i: any) => i.key ?? i.model);

    expect(keys).toEqual(['title', 'lang', 'slug', 'status', 'show_in_menu']);
  });

  test('the host schema may drop a default field, and it gets the editor locale', () => {
    const ctx = makeCtx();
    let seen: any;

    ctx.pageSettingsSchema = (defaults: any[], c: any) => {
      seen = c;

      return defaults.filter(i => i.key !== 'lang');
    };

    expect(ctx.mainInputs().map((i: any) => i.key)).toEqual(['title']);
    expect(seen.locale).toBe('en');
    expect(seen.availableLocales).toEqual(['en', 'uk']);
  });

  test('lang items is an object, not a raw array', () => {
    const ctx = makeCtx();
    const items = getItems(getInput(ctx.mainInputs(), 'lang'));

    expect(Array.isArray(items)).toBe(false);
    expect(typeof items).toBe('object');
  });

  test('status item labels resolve to readable strings, not raw keys', () => {
    const ctx = makeCtx();

    ctx.pageSettingsSchema = (defaults: any[], c: any) => [...defaults, pageSettingsPresets.status(c.t)];
    const items = getItems(getInput(ctx.mainInputs(), 'status'));
    const labels = Object.values(items) as string[];

    expect(labels.every(l => !l.includes('page-builder'))).toBe(true);
    expect(labels).toContain('Pending');
    expect(labels).toContain('Published');
  });
});

describe('OptionsModal — custom tab', () => {
  test('contains page-size, style, class inputs', () => {
    const ctx = makeCtx();
    const keys = ctx.customInputs().map((i: any) => i.key ?? i.model);

    expect(keys).toContain('page-size');
    expect(keys).toContain('style');
    expect(keys).toContain('class');
  });

  test('page-size item labels are readable strings', () => {
    const ctx = makeCtx();
    const items = getItems(getInput(ctx.customInputs(), 'page-size'));
    const labels = Object.values(items) as string[];

    expect(labels.every(l => !l.includes('page-builder'))).toBe(true);
    expect(labels).toContain('Full');
    expect(labels).toContain('Boxed');
  });
});

describe('OptionsModal — seo tab', () => {
  test('contains title, description, og-image, canonical, robots', () => {
    const ctx = makeCtx();
    const keys = ctx.seoInputs().map((i: any) => i.key ?? i.model);

    expect(keys).toContain('title');
    expect(keys).toContain('description');
    expect(keys).toContain('og-image');
    expect(keys).toContain('canonical');
    expect(keys).toContain('robots');
  });

  test('robots select has all four index/follow combinations', () => {
    const ctx = makeCtx();
    const items = getItems(getInput(ctx.seoInputs(), 'robots'));

    expect(items).toBeDefined();
    expect(Object.keys(items)).toEqual(
      expect.arrayContaining(['index,follow', 'noindex,follow', 'index,nofollow', 'noindex,nofollow'])
    );
  });
});

describe('OptionsModal — brand (profile palette) tab', () => {
  test('contains color1–5, font-heading, font-body, radius', () => {
    const ctx = makeCtx();
    const keys = flattenInputs(ctx.brandInputs()).map((i: any) => i.key ?? i.model);

    expect(keys).toContain('color1');
    expect(keys).toContain('color2');
    expect(keys).toContain('color3');
    expect(keys).toContain('color4');
    expect(keys).toContain('color5');
    expect(keys).toContain('font-heading');
    expect(keys).toContain('font-body');
    expect(keys).toContain('radius');
  });

  test('radius select has none / sm / md / lg options', () => {
    const ctx = makeCtx();
    const items = getItems(getInput(ctx.brandInputs(), 'radius'));

    expect(items).toBeDefined();
    expect(Object.keys(items)).toEqual(expect.arrayContaining(['none', 'sm', 'md', 'lg']));
  });

  test('color inputs use "color" type', () => {
    const ctx = makeCtx();
    const colorInputs = flattenInputs(ctx.brandInputs()).filter((i: any) => (i.key ?? i.model)?.startsWith('color'));

    expect(colorInputs.length).toBe(5);
    colorInputs.forEach((ci: any) => {
      expect(ci.type).toBe('color');
    });
  });
});

describe('OptionsModal — _brandTabLabel', () => {
  test('stays unchanged with 0 or 1 profiles', () => {
    const ctx = makeCtx({ profiles: [] });

    expect(ctx._brandTabLabel()).toBe('Brand');

    const ctx1 = makeCtx({ profiles: [{ id: 'default', name: 'Default' }], activeProfileId: 'default' });

    expect(ctx1._brandTabLabel()).toBe('Brand');
  });

  test('appends the active profile name once 2+ profiles exist', () => {
    const ctx = makeCtx({
      profiles: [
        { id: 'default', name: 'Default' },
        { id: 'dark', name: 'Dark' }
      ],
      activeProfileId: 'dark'
    });

    expect(ctx._brandTabLabel()).toBe('Brand (Dark)');
  });
});

describe('OptionsModal — profile <-> list item transforms', () => {
  test('_profileToItem flattens a selector-trigger profile', () => {
    const ctx = makeCtx();
    const item = ctx._profileToItem({
      id: 'dark',
      name: 'Dark',
      trigger: { type: 'selector', selector: 'body.dark-layout' }
    });

    expect(item).toEqual({
      id: 'dark',
      name: 'Dark',
      appearance: 'auto',
      triggerType: 'selector',
      triggerSelector: 'body.dark-layout',
      triggerPath: '',
      triggerEquals: ''
    });
  });

  test('_profileToItem upgrades a legacy class-trigger to an equivalent selector', () => {
    const ctx = makeCtx();
    const item = ctx._profileToItem({
      id: 'dark',
      name: 'Dark',
      trigger: { type: 'class', target: 'body', value: 'dark-layout' }
    });

    expect(item.triggerType).toBe('selector');
    expect(item.triggerSelector).toBe('body.dark-layout');
  });

  test('_profileToItem flattens a js-trigger profile', () => {
    const ctx = makeCtx();
    const item = ctx._profileToItem({
      id: 'dark',
      name: 'Dark',
      trigger: { type: 'js', path: 'window.__profile', equals: 'dark' }
    });

    expect(item.triggerType).toBe('js');
    expect(item.triggerPath).toBe('window.__profile');
    expect(item.triggerEquals).toBe('dark');
  });

  test('_profileToItem handles no trigger (manual-only profile)', () => {
    const ctx = makeCtx();
    const item = ctx._profileToItem({ id: 'default', name: 'Default', trigger: null });

    expect(item.triggerType).toBe('none');
  });

  test('_itemToProfile is the inverse of _profileToItem for selector triggers', () => {
    const ctx = makeCtx();
    const original = { id: 'dark', name: 'Dark', trigger: { type: 'selector', selector: 'body.dark-layout' } };

    expect(ctx._itemToProfile(ctx._profileToItem(original))).toEqual(original);
  });

  test('legacy class-trigger round-trips into the equivalent selector trigger', () => {
    const ctx = makeCtx();
    const legacy = { id: 'dark', name: 'Dark', trigger: { type: 'class', target: 'body', value: 'dark-layout' } };

    expect(ctx._itemToProfile(ctx._profileToItem(legacy))).toEqual({
      id: 'dark',
      name: 'Dark',
      trigger: { type: 'selector', selector: 'body.dark-layout' }
    });
  });

  test('_itemToProfile is the inverse of _profileToItem for js triggers', () => {
    const ctx = makeCtx();
    const original = { id: 'dark', name: 'Dark', trigger: { type: 'js', path: 'window.__profile', equals: 'dark' } };

    expect(ctx._itemToProfile(ctx._profileToItem(original))).toEqual(original);
  });

  test('_itemToProfile maps triggerType "none" to a null trigger', () => {
    const ctx = makeCtx();

    expect(ctx._itemToProfile({ id: 'default', name: 'Default', triggerType: 'none' }).trigger).toBeNull();
  });

  test('_itemToProfile assigns a fresh id for a brand-new (empty) row', () => {
    const ctx = makeCtx();
    const profile = ctx._itemToProfile({});

    expect(profile.id).toBeTruthy();
    expect(profile.name).toBe('');
    expect(profile.trigger).toBeNull();
  });
});
