import { describe, test, expect } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { SchemaElementList } from '../../../core/SchemaParser';
import Hero from '../../../sections/Hero';
import Cta from '../../../sections/Cta';

function makeList(): SchemaElementList {
  setActivePinia(createPinia());

  return new SchemaElementList(undefined as any);
}

describe('SchemaElementList.addAt', () => {
  test('inserts at index 0 (head)', () => {
    const list = makeList();

    list.add(Cta); // index 1
    list.add(Cta); // index 2
    const inserted = list.addAt(0, Hero);

    const items = list.list();

    expect(items.length).toBe(3);
    expect(items[0]).toBe(inserted);
    expect(items[0]?.getIndex()).toBe(1);
    expect(items[1]?.getIndex()).toBe(2);
    expect(items[2]?.getIndex()).toBe(3);
  });

  test('inserts at end (length)', () => {
    const list = makeList();

    list.add(Cta);
    list.add(Cta);
    const inserted = list.addAt(2, Hero);

    const items = list.list();

    expect(items[2]).toBe(inserted);
    expect(items[2]?.getIndex()).toBe(3);
  });

  test('inserts at middle', () => {
    const list = makeList();

    list.add(Cta);
    list.add(Cta);
    const inserted = list.addAt(1, Hero);

    const items = list.list();

    expect(items.length).toBe(3);
    expect(items[1]).toBe(inserted);
    expect(items[0]?.getIndex()).toBe(1);
    expect(items[1]?.getIndex()).toBe(2);
    expect(items[2]?.getIndex()).toBe(3);
  });

  test('clamps oversized index to end', () => {
    const list = makeList();

    list.add(Cta);
    const inserted = list.addAt(99, Hero);
    const items = list.list();

    expect(items[items.length - 1]).toBe(inserted);
  });

  test('clamps negative index to head', () => {
    const list = makeList();

    list.add(Cta);
    const inserted = list.addAt(-5, Hero);
    const items = list.list();

    expect(items[0]).toBe(inserted);
  });

  test('addByNameAt logs error for unknown identifier', () => {
    const list = makeList();
    const orig = console.error;
    let called = false;

    console.error = () => {
      called = true;
    };

    try {
      const result = list.addByNameAt(0, 'no-such-thing');

      expect(result).toBeUndefined();
      expect(called).toBe(true);
    } finally {
      console.error = orig;
    }
  });
});
