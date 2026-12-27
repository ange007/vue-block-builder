import { describe, test, expect, beforeEach } from 'vitest';
import { clearRegistry, registerPlugin } from '../../../core/PluginRegistry';
import Badge from '../../../elements/Badge';

beforeEach(() => {
  clearRegistry();
  registerPlugin({ name: 'test', elements: [Badge] as any });
});

describe('Badge element', () => {
  test('has identifier "badge"', () => {
    expect(Badge.getIdentifier()).toBe('badge');
  });

  test('canBeInsertedInto accepts column / hero / cta', () => {
    const b = new Badge(undefined, {});

    expect(b.canBeInsertedInto({ getIdentifier: () => 'column' } as any)).toBe(true);
    expect(b.canBeInsertedInto({ getIdentifier: () => 'hero' } as any)).toBe(true);
    expect(b.canBeInsertedInto({ getIdentifier: () => 'cta' } as any)).toBe(true);
    expect(b.canBeInsertedInto({ getIdentifier: () => 'section' } as any)).toBe(false);
  });

  test('Main tab inputs include text, variant, custom color pickers, pill', () => {
    const b = new Badge(undefined, {});
    const keys = b.getEditOptionsMainTab().map((i: any) => i.key);

    expect(keys).toEqual(['text', 'variant', 'bg-color', 'text-color', 'pill']);
  });

  test('color pickers are visible only when variant=custom', () => {
    const b = new Badge(undefined, {});
    const inputs = b.getEditOptionsMainTab() as any[];
    const bg = inputs.find((i: any) => i.key === 'bg-color');

    expect(bg.options.visible).toEqual({ variant: 'custom' });
    expect(bg.options.useThemeColors).toBe(true);
  });
});
