import { describe, test, expect } from 'vitest';
import BaseSection from '../../core/BaseSection';

class TestSection extends BaseSection {
  static _identifier = 'test-section';

  protected getSectionSpecificOptions() {
    return [{ type: 'text', key: 'foo', label: 'Foo' }];
  }
}

describe('BaseSection', () => {
  test('Main tab includes common options + specific options', () => {
    const sec = new TestSection(undefined, {});
    const inputs = sec.getEditOptionsMainTab();
    const keys = inputs.map((i: any) => i.key);

    expect(keys).toContain('size');
    expect(keys).toContain('min-height');
    expect(keys).toContain('foo');
  });

  test('readStyles includes min-height when set', () => {
    const sec = new TestSection(undefined, {
      data: { main: { 'min-height': 60 } }
    });
    const styles = sec.readStyles() as any;

    expect(styles['min-height']).toBe('60vh');
  });

  test('readStyles includes background-image from additional.style.bg-image', () => {
    const sec = new TestSection(undefined, {
      data: { additional: { style: { 'bg-image': '/foo.jpg' } } }
    });
    const styles = sec.readStyles() as any;

    expect(styles['background-image']).toBe('url(/foo.jpg)');
    expect(styles['background-size']).toBe('cover');
    expect(styles['background-position']).toBe('center');
  });

  test('readStyles emits no background-image when bg-image empty', () => {
    const sec = new TestSection(undefined, {});
    const styles = sec.readStyles() as any;

    expect(styles['background-image']).toBeUndefined();
  });

  test('usedEditOptionsAdditionalSections includes style/paddings/margins/border', () => {
    const sec = new TestSection(undefined, {});
    const list = sec.usedEditOptionsAdditionalSections();

    expect(list).toEqual(expect.arrayContaining(['style', 'paddings', 'margins', 'border']));
  });
});

import type { IDataSourceConfig } from '../../core/interfaces';

class DataSourceSection extends BaseSection {
  static _identifier = 'ds-section';
  public getDataSourceConfig(): IDataSourceConfig | null {
    return {
      mode: 'items',
      childIdentifier: 'card',
      sample: [{ title: 'Example' }],
      description: 'Returns array of cards'
    };
  }
}

describe('BaseSection — Data Source UI', () => {
  test('getDataSourceConfig returns null by default', () => {
    const sec = new TestSection(undefined, {});

    expect(sec.getDataSourceConfig()).toBeNull();
  });

  test('no dataSource tab when getDataSourceConfig returns null', () => {
    const sec = new TestSection(undefined, {});
    const tabs = sec.getEditOptionsAdditionalTab() as any[];
    const ds = tabs.find((t: any) => t.key === 'dataSource');

    expect(ds).toBeUndefined();
  });

  test('Data Source inputs surfaced via getEditOptionsDataSourceTab when section opts in', () => {
    const sec = new DataSourceSection(undefined, {});
    const inputs = sec.getEditOptionsDataSourceTab() as any[];
    const keys = inputs.map((i: any) => i.key);

    expect(keys).toContain('url');
    expect(keys).toContain('path');
  });

  test('getEditOptionsDataSourceTab returns [] when section opts out', () => {
    const sec = new TestSection(undefined, {});

    expect(sec.getEditOptionsDataSourceTab()).toEqual([]);
  });

  test('Data Source tab url input contains section description as help', () => {
    const sec = new DataSourceSection(undefined, {});
    const inputs = sec.getEditOptionsDataSourceTab() as any[];
    const urlInput = inputs.find((i: any) => i.key === 'url');

    expect(urlInput.help).toBe('Returns array of cards');
  });
});
