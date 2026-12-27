import { describe, test, expect, beforeEach } from 'vitest';
import { bigPage } from '../../../perf/big-page';
import { SchemaElementList } from '../../../core/SchemaParser';
import { walkTree } from '../../../core/treeUtils';
import { clearRegistry, registerPlugin } from '../../../core/PluginRegistry';
import { initHistory, push, undo, applyCurrentEntry } from '../../../store/history';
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

describe('big-page-timings', () => {
  test('a 150-section page survives a history push, an edit and an undo', () => {
    // 1. Parse
    const startParse = performance.now();
    const list = new SchemaElementList(null).parse(bigPage(150));
    const endParse = performance.now();

    console.info(`[PERF] Parse 150 sections: ${endParse - startParse}ms`);

    let nodes = 0;

    walkTree(list, () => {
      nodes += 1;
    });
    expect(nodes).toBe(1650);

    // Init history
    let state = initHistory(list.toArray());

    // 2. Edit
    // Blocks per column are header, text, button, image, so index 1 is the text block.
    const columns = list.list()[0].getItems().list();
    const firstBlock = columns[0].getItems().list()[1];

    firstBlock.setData({ main: { text: { en: 'Edited text' } } });

    const builder = {
      toArray: () => list.toArray(),
      parse: (schema: any) => list.parse(schema)
    };

    // 3. Push
    const startPush = performance.now();

    state = push(state, builder);
    const endPush = performance.now();

    console.info(`[PERF] Push 150 sections: ${endPush - startPush}ms`);

    expect(state.entries.length).toBe(2);
    expect(state.currentIndex).toBe(1);

    // 4. Undo
    const startUndo = performance.now();

    state = undo(state, builder);
    const endUndo = performance.now();

    console.info(`[PERF] Undo 150 sections: ${endUndo - startUndo}ms`);

    expect(state.currentIndex).toBe(0);

    // Apply
    applyCurrentEntry(state, builder);

    // Assertions
    expect(state.entries.length).toBe(2);
    expect(state.currentIndex).toBe(0);

    let finalNodes = 0;

    walkTree(list, () => {
      finalNodes += 1;
    });
    expect(finalNodes).toBe(1650);

    // Should be original text again.
    // The first block is header (index 0), text block is index 1.
    const restoredColumns = list.list()[0].getItems().list();
    const restoredText = restoredColumns[0].getItems().list()[1];

    expect(restoredText.getData('main.text.en')).toBe('Paragraph s1c1');
  });
});
