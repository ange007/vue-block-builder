import { describe, test, expect, beforeEach } from 'vitest';

import { bigPage } from '../../../perf/big-page';
import { SchemaElementList } from '../../../core/SchemaParser';
import { walkTree } from '../../../core/treeUtils';
import { clearRegistry, registerPlugin } from '../../../core/PluginRegistry';
import Section from '../../../sections/Section';
import Column from '../../../elements/Column';
import Header from '../../../elements/Header';
import Text from '../../../elements/Text';
import Button from '../../../elements/Button';
import Image from '../../../elements/Image';

beforeEach(() => {
  clearRegistry();
  registerPlugin({
    name: 'test',
    elements: [Column, Header, Text, Button, Image] as any,
    sections: [Section] as any
  });
});

describe('bigPage', () => {
  test('generates the requested number of sections', () => {
    expect(bigPage(150)).toHaveLength(150);
    expect(bigPage(3)).toHaveLength(3);
  });

  test('parses into 150 sections with 2 columns of 4 blocks each', () => {
    const list = new SchemaElementList(null).parse(bigPage(150));

    expect(list.count()).toBe(150);
    expect(list.parseErrors).toEqual([]);

    list.list().forEach((section, sectionIndex) => {
      expect(section.getIdentifier()).toBe('section');
      expect(section.getData('main.title.en')).toBe(`Section ${sectionIndex + 1}`);
      expect(section.getItems().count()).toBe(2);

      const columns = section.getItems().list();

      columns.forEach((column, columnIndex) => {
        expect(column.getIdentifier()).toBe('column');
        expect(column.getItems().map(block => block.getIdentifier())).toEqual(['header', 'text', 'button', 'image']);

        // the text proves the section/column a block belongs to is preserved on parse
        expect(column.getItems().list()[0].getData('main.text.en')).toBe(
          `Heading s${sectionIndex + 1}c${columnIndex + 1}`
        );
      });
    });
  });

  test('a page of 150 sections holds 1650 nodes', () => {
    const list = new SchemaElementList(null).parse(bigPage(150));

    let nodes = 0;

    walkTree(list, () => {
      nodes += 1;
    });

    // 150 sections + 300 columns + 1200 blocks.
    expect(nodes).toBe(1650);
  });

  test('the generated schema round-trips through toArray unchanged in shape', () => {
    const list = new SchemaElementList(null).parse(bigPage(2));
    const array = list.toArray() as any[];

    expect(array).toHaveLength(2);

    array.forEach((section, index) => {
      expect(section.identifier).toBe('section');
      expect(section.items).toHaveLength(2);

      section.items.forEach((column: any) => {
        expect(column.identifier).toBe('column');
        expect(column.items.map((block: any) => block.identifier)).toEqual(['header', 'text', 'button', 'image']);
      });

      expect(section.data.main.title.en).toBe(`Section ${index + 1}`);
    });
  });
});
