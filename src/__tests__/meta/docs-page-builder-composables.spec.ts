import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('docs page-builder composables factual accuracy', () => {
  const composablesDoc = fs.readFileSync(
    path.resolve(__dirname, '../../../docs/page-builder/composables-api.md'),
    'utf8'
  );

  // The profile actions live in src/store/profiles.ts since the store was composed (s6).
  const STORE_ALIASES_PATH = path.resolve(__dirname, '../../../src/store/profiles.ts');
  const shortcutsPath = path.resolve(__dirname, '../../../src/composables/useKeyboardShortcuts.ts');

  it('composables-api.md lists the real bound Ctrl shortcuts instead of "intentionally unbound"', () => {
    expect(composablesDoc).not.toContain('intentionally unbound');

    // Every bound Ctrl/Cmd shortcut documented in src/composables/useKeyboardShortcuts.ts
    // must appear in the doc so consumers don't assume they're browser-reserved.
    for (const shortcut of [
      'Ctrl`/`Cmd`+`Z`',
      'Ctrl`/`Cmd`+`Shift`+`Z`',
      'Ctrl`/`Cmd`+`Y`',
      'Ctrl`/`Cmd`+`C`',
      'Ctrl`/`Cmd`+`X`',
      'Ctrl`/`Cmd`+`V`',
      'Ctrl`/`Cmd`+`D`',
      'Ctrl`/`Cmd`+`S`',
      'Ctrl`/`Cmd`+`K`'
    ]) {
      expect(composablesDoc).toContain(shortcut);
    }
  });

  it('source actually binds Ctrl/Cmd Z/Y/C/X/V/D/S/K', () => {
    const source = fs.readFileSync(shortcutsPath, 'utf8');

    for (const key of ['z', 'y', 'k', 'c', 'x', 'd', 'v']) {
      expect(source).toContain(`key === '${key}'`);
    }

    // Ctrl/Cmd+S is checked before the editable-target guard via the raw key
    expect(source).toContain("e.key.toLowerCase() === 's'");
  });

  it('store uses setProfiles, not addTheme/removeTheme (non-deprecated API)', () => {
    const storeSource = fs.readFileSync(STORE_ALIASES_PATH, 'utf8');

    expect(storeSource).toContain('setProfiles(');
    expect(storeSource).toContain('setActiveProfile(');
    expect(storeSource).toContain('setProfilePalette(');

    // addTheme / removeTheme do not exist as real (non-deprecated) methods
    expect(storeSource).not.toContain('addTheme(');
    expect(storeSource).not.toContain('removeTheme(');

    // deprecated aliases exist but delegate to the profile methods
    expect(storeSource).toContain('/** @deprecated use setProfiles */');
  });
});
