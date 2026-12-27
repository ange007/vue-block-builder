import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

/**
 * The library's built-in content is neutral: no block's default text, label or fallback names one
 * product's domain (GPS/NFC tags, timesheets, a hryvnia price, a CMS menu flag, a "Get Demo" button).
 * Those belong to the host that wants them - through its own presets, the editor's
 * `pageSettingsSchema` prop, or the page's saved data.
 *
 * Values an already-saved page may rely on live in core/legacy-defaults.ts, outside these folders.
 */
const ROOT = resolve(__dirname, '../..');
const FOLDERS = ['sections', 'blocks', 'elements'];
const PRODUCT_WORDING = /₴|\bGPS\b|\bNFC\b|timesheet|show_in_menu|Get Demo/i;

function files(dir: string): string[] {
  return readdirSync(dir).flatMap(name => {
    const path = join(dir, name);

    return statSync(path).isDirectory() ? files(path) : /\.(ts|vue)$/.test(name) ? [path] : [];
  });
}

describe('built-in content is neutral', () => {
  it('sections, blocks and elements name no product-specific wording', () => {
    const hits: string[] = [];

    for (const folder of FOLDERS) {
      for (const file of files(join(ROOT, folder))) {
        readFileSync(file, 'utf8')
          .split('\n')
          .forEach((line, i) => {
            if (PRODUCT_WORDING.test(line)) {
              hits.push(`${file.slice(ROOT.length + 1)}:${i + 1}: ${line.trim().slice(0, 100)}`);
            }
          });
      }
    }

    expect(hits).toEqual([]);
  });
});
