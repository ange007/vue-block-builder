import { describe, test, expect, beforeEach } from 'vitest';
import { clearRegistry, registerPlugin } from '../../../core/PluginRegistry';
import BaseElement from '../../../core/BaseElement';
import Cta from '../../../sections/Cta';
import Button from '../../../elements/Button';
import Text from '../../../elements/Text';
import Image from '../../../elements/Image';
import type { IFreeContentSlot, IBaseSchemaElement } from '../../../core/interfaces';

// API/classification spec for the Cta free slot (no .vue mounting): it mirrors
// hero-free-slots-api.spec.ts. The cross-adapter .vue render assertions
// (third button/video after fixed role children, no empty wrapper) are queued
// for stage s8, whose FILES list includes this file.
//
// Register Cta and the leaf elements its child slots reference so
// parseSchema() auto-init produces real children instead of inert placeholders.
beforeEach(() => {
  clearRegistry();
  registerPlugin({ name: 'test:sections', sections: [Cta] as any[] });
  registerPlugin({ name: 'test:elements', elements: [Button, Text, Image] as any[] });
});

// The leaf content elements the Cta free slot is allowed to accept.
const LEAF_ELEMENTS = ['button', 'text', 'video', 'image', 'raw'];

// The fixed roles declared by Cta.getChildSlots() — must stay unchanged.
const FIXED_ROLES = ['title', 'subtitle', 'button-primary', 'button-secondary', 'image'];

// Lightweight stand-in for a dropped child. Classification reads only its
// `role` prop and `meta`, so the identifier is irrelevant here.
class StubChild extends BaseElement {
  static _identifier = 'stub-child';
}

function makeChild(
  parent: Cta,
  props: Record<string, unknown> = {},
  meta?: Record<string, unknown>
): IBaseSchemaElement {
  const child = new StubChild(parent, {});

  if (props && Object.keys(props).length) {
    child.setProps(props);
  }

  if (meta) {
    child.setMeta(meta as any);
  }

  return child;
}

describe('Cta.getFreeContentSlots', () => {
  test('declares exactly one free content slot', () => {
    const cta = new Cta(undefined, {});
    const slots = cta.getFreeContentSlots();

    expect(Array.isArray(slots)).toBe(true);
    expect(slots.length).toBe(1);
  });

  test('the slot is an IFreeContentSlot positioned last with identifier content', () => {
    const cta = new Cta(undefined, {});
    const slot: IFreeContentSlot = cta.getFreeContentSlots()[0];

    expect(slot).toMatchObject({
      identifier: 'content',
      position: 'last'
    });
  });

  test('the slot accepts the five leaf content elements', () => {
    const cta = new Cta(undefined, {});
    const slot = cta.getFreeContentSlots()[0];
    const itemIdentifiers = slot.items!.map(item => item.identifier);

    expect(itemIdentifiers).toEqual(LEAF_ELEMENTS);
  });

  test('every allowed element is accepted by the slot', () => {
    const cta = new Cta(undefined, {});

    for (const leaf of LEAF_ELEMENTS) {
      expect(cta.hasFreeContentSlotFor(leaf)).toBe(true);
    }
  });

  test('nested / non-leaf sections are never accepted by the slot', () => {
    const cta = new Cta(undefined, {});

    for (const notLeaf of ['column', 'card', 'hero', 'cta', 'section']) {
      expect(cta.hasFreeContentSlotFor(notLeaf)).toBe(false);
    }
  });
});

describe('Cta.getChildSlots is unchanged', () => {
  test('still declares the same fixed roles', () => {
    const cta = new Cta(undefined, {});
    const fixedRoles = cta.getChildSlots().map(slot => slot.role);

    expect(fixedRoles).toEqual(FIXED_ROLES);
  });
});

describe('Cta.getFreeSlotChildren classification', () => {
  const cta = new Cta(undefined, {});

  test('excludes children whose role is a fixed role', () => {
    const children = [makeChild(cta, { role: 'title' }), makeChild(cta, { role: 'button-primary' })];

    expect(cta.getFreeSlotChildren(children)).toEqual([]);
  });

  test('includes children whose role is not a fixed role', () => {
    const children = [makeChild(cta, { role: 'tagline' })];

    expect(cta.getFreeSlotChildren(children)).toEqual(children);
  });

  test('includes a child with a missing role prop (never treated as fixed)', () => {
    const children = [makeChild(cta)];

    expect(cta.getFreeSlotChildren(children)).toEqual(children);
  });

  test('includes a child with a null role prop (never treated as fixed)', () => {
    const children = [makeChild(cta, { role: null })];

    expect(cta.getFreeSlotChildren(children)).toEqual(children);
  });

  test('includes a child with an empty-string role prop', () => {
    const children = [makeChild(cta, { role: '' })];

    expect(cta.getFreeSlotChildren(children)).toEqual(children);
  });

  test('a meta freeSlot mark forces inclusion even when the role is fixed', () => {
    const child = makeChild(cta, { role: 'title' }, { freeSlot: 'content' });

    expect(cta.getFreeSlotChildren([child])).toEqual([child]);
  });

  test('any truthy freeSlot meta value is treated as a free-slot mark', () => {
    const child = makeChild(cta, { role: 'title' }, { freeSlot: true });

    expect(cta.getFreeSlotChildren([child])).toEqual([child]);
  });

  test("a meta role of 'free-slot' forces inclusion even when the role is fixed", () => {
    const child = makeChild(cta, { role: 'button-primary' }, { role: 'free-slot' });

    expect(cta.getFreeSlotChildren([child])).toEqual([child]);
  });

  test('a meta mark alone (no fixed role) is included', () => {
    const child = makeChild(cta, {}, { freeSlot: 'content' });

    expect(cta.getFreeSlotChildren([child])).toEqual([child]);
  });

  test('preserves insertion order among free children', () => {
    const a = makeChild(cta);
    const b = makeChild(cta, { role: 'tagline' });
    const fixed = makeChild(cta, { role: 'subtitle' });
    const c = makeChild(cta, { role: 'extra' });

    const free = cta.getFreeSlotChildren([a, fixed, b, c]);

    expect(free).toEqual([a, b, c]);
  });

  test('returns an empty array when there are no free children', () => {
    const children = [makeChild(cta, { role: 'title' }), makeChild(cta, { role: 'image' })];

    expect(cta.getFreeSlotChildren(children)).toEqual([]);
  });

  test('returns an empty array for an empty children list', () => {
    expect(cta.getFreeSlotChildren([])).toEqual([]);
  });

  test('skips null/undefined entries defensively', () => {
    expect(cta.getFreeSlotChildren([null, undefined] as any)).toEqual([]);
  });

  test("defaults to the Cta's own auto-init'd items when called without arguments", () => {
    const fresh = new Cta(undefined, {});
    const autoItems = fresh.getItems().list();

    // parseSchema auto-inits one real child per slot whose element is registered
    // (title/header is skipped here — Header isn't registered in this suite),
    // each carrying a fixed role.
    expect(autoItems.length).toBe(4);
    expect(autoItems.map(item => item.getProp('role')).sort()).toEqual([
      'button-primary',
      'button-secondary',
      'image',
      'subtitle'
    ]);

    // Every child is role-bound, so none classify as free-slot content.
    expect(fresh.getFreeSlotChildren()).toEqual([]);
  });
});
