import { describe, test, expect, beforeEach } from 'vitest';
import BaseElement from '../../../core/BaseElement';
import { clearRegistry, registerPlugin } from '../../../core/PluginRegistry';
import Header from '../../../elements/Header';
import Text from '../../../elements/Text';
import Column from '../../../elements/Column';

beforeEach(() => {
  clearRegistry();
  registerPlugin({ name: 'test', elements: [Header, Text, Column] as any });
});

class TestSection extends BaseElement {
  static _identifier = 'test-section';

  public getChildSlots() {
    return [
      { role: 'title', identifier: 'header', defaultData: { text: 'T' } },
      { role: 'subtitle', identifier: 'text', defaultData: { text: 'S' } }
    ];
  }
}

describe('parseSchema auto-init from slots', () => {
  test('instantiating with no items[] populates _items from slots', () => {
    const el = new TestSection(undefined, {});
    const items = el.getItems().list();

    expect(items.length).toBe(2);
    expect(items[0].getProp('role')).toBe('title');
    expect(items[0].getIdentifier()).toBe('header');
    expect(items[1].getProp('role')).toBe('subtitle');
  });

  test('instantiating with explicit items[] does NOT auto-init from slots', () => {
    const el = new TestSection(undefined, {
      items: [{ identifier: 'header', props: { role: 'title' }, data: { main: { text: 'Custom' } } }]
    });
    const items = el.getItems().list();

    expect(items.length).toBe(1);
    expect(items[0].getData('main.text')).toBe('Custom');
  });

  test('empty getChildSlots() leaves _items empty', () => {
    class Plain extends BaseElement {
      static _identifier = 'plain';
    }
    const el = new Plain(undefined, {});

    expect(el.getItems().list().length).toBe(0);
  });
});
