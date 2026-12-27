import { describe, test, expect } from 'vitest';
import BaseSchemaElement from '../../../core/BaseSchemaElement';

class TestElement extends BaseSchemaElement {
  static _identifier = 'test-element';
  static getEditTemplate() {
    return undefined;
  }
  static getRenderTemplate() {
    return undefined;
  }
  static getIcon() {
    return 'box';
  }
  static getTitle() {
    return 'Test';
  }
  static getDescription() {
    return '';
  }
  public canBeInserted(): boolean {
    return true;
  }
  public canBeSelected(): boolean {
    return true;
  }
  public canBeMoved(): boolean {
    return true;
  }
  public canBeInsertedInto(): boolean {
    return true;
  }
  public allowsManualChildInsertion(): boolean {
    return true;
  }
  public getFreeContentSlots() {
    return [];
  }
  public getStructuralChildrenConfig() {
    return null;
  }
}

describe('BaseSchemaElement meta', () => {
  test('default meta is empty', () => {
    const el = new (TestElement as any)();

    expect(el.getMeta()).toEqual({});
    expect(el.getMetaField('name')).toBeUndefined();
  });

  test('parseSchema reads meta', () => {
    const el = new (TestElement as any)(undefined, { meta: { name: 'Hero — Homepage' } });

    expect(el.getMetaField('name')).toBe('Hero — Homepage');
  });

  test('setMetaField writes and reads', () => {
    const el = new (TestElement as any)();

    el.setMetaField('name', 'Custom name');
    expect(el.getMetaField('name')).toBe('Custom name');
  });

  test('setMetaField with empty string removes key', () => {
    const el = new (TestElement as any)(undefined, { meta: { name: 'Foo' } });

    el.setMetaField('name', '');
    expect(el.getMetaField('name')).toBeUndefined();
    expect(el.getMeta().name).toBeUndefined();
  });

  test('toObject includes meta only when non-empty', () => {
    const empty = new (TestElement as any)();
    const out1: any = empty.toObject();

    expect(out1.meta).toBeUndefined();

    const named = new (TestElement as any)(undefined, { meta: { name: 'X' } });
    const out2: any = named.toObject();

    expect(out2.meta).toEqual({ name: 'X' });
  });
});
