import { describe, test, expect, beforeEach } from 'vitest';
import { clearRegistry, registerPlugin } from '../../../core/PluginRegistry';
import BaseElement from '../../../core/BaseElement';
import Card from '../../../blocks/Card';
import Button from '../../../elements/Button';
import Text from '../../../elements/Text';
import Image from '../../../elements/Image';
import Video from '../../../elements/Video';
import Raw from '../../../elements/Raw';
import Header from '../../../elements/Header';
import type { IFreeContentSlot, IBaseSchemaElement } from '../../../core/interfaces';

// Register the real elements Card's child slots reference (button/text/image/video/raw/header) so parseSchema() auto-init produces real children instead of inert placeholders.
beforeEach(() => {
  clearRegistry();
  registerPlugin({ name: 'test:sections', sections: [] as any[] });
  registerPlugin({ name: 'test:elements', elements: [Button, Text, Image, Video, Raw, Header] as any[] });
});

// The leaf content elements the Card free slot is allowed to accept.
const LEAF_ELEMENTS = ['button', 'text', 'video', 'image', 'raw'];

// The fixed roles declared by Card.getChildSlots() — must stay unchanged.
const FIXED_ROLES = ['header-bar', 'image', 'title', 'content', 'footer-bar', 'button'];

// Lightweight stand-in for a dropped child. Classification reads only its
// `role` prop and `meta`, so the identifier is irrelevant here.
class StubChild extends BaseElement {
  static _identifier = 'stub-child';
}

function makeChild(
  parent: Card,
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

describe('Card.getFreeContentSlots', () => {
  test('declares exactly one free content slot', () => {
    const card = new Card(undefined, {});
    const slots = card.getFreeContentSlots();

    expect(Array.isArray(slots)).toBe(true);
    expect(slots.length).toBe(1);
  });

  test('the slot is an IFreeContentSlot positioned last with identifier content', () => {
    const card = new Card(undefined, {});
    const slot: IFreeContentSlot = card.getFreeContentSlots()[0];

    expect(slot).toMatchObject({
      identifier: 'content',
      position: 'last'
    });
  });

  test('the slot accepts the five leaf content elements', () => {
    const card = new Card(undefined, {});
    const slot = card.getFreeContentSlots()[0];
    const itemIdentifiers = slot.items!.map(item => item.identifier);

    expect(itemIdentifiers).toEqual(LEAF_ELEMENTS);
  });

  test('every allowed element is accepted by the slot', () => {
    const card = new Card(undefined, {});

    for (const leaf of LEAF_ELEMENTS) {
      expect(card.hasFreeContentSlotFor(leaf)).toBe(true);
    }
  });

  test('nested / non-leaf sections are never accepted by the slot', () => {
    const card = new Card(undefined, {});

    for (const notLeaf of ['column', 'card', 'hero', 'cta', 'section']) {
      expect(card.hasFreeContentSlotFor(notLeaf)).toBe(false);
    }
  });
});

describe('Card.getChildSlots is unchanged', () => {
  test('still declares the same fixed roles', () => {
    const card = new Card(undefined, {});
    const fixedRoles = card.getChildSlots().map(slot => slot.role);

    expect(fixedRoles).toEqual(FIXED_ROLES);
  });
});

describe('Card.getFreeSlotChildren classification', () => {
  const card = new Card(undefined, {});

  test('excludes children whose role is a fixed role', () => {
    const children = [makeChild(card, { role: 'title' }), makeChild(card, { role: 'button' })];

    expect(card.getFreeSlotChildren(children)).toEqual([]);
  });

  test('includes children whose role is not a fixed role', () => {
    const children = [makeChild(card, { role: 'tagline' })];

    expect(card.getFreeSlotChildren(children)).toEqual(children);
  });

  test('includes a child with a missing role prop (never treated as fixed)', () => {
    const children = [makeChild(card)];

    expect(card.getFreeSlotChildren(children)).toEqual(children);
  });

  test('includes a child with a null role prop (never treated as fixed)', () => {
    const children = [makeChild(card, { role: null })];

    expect(card.getFreeSlotChildren(children)).toEqual(children);
  });

  test('includes a child with an empty-string role prop', () => {
    const children = [makeChild(card, { role: '' })];

    expect(card.getFreeSlotChildren(children)).toEqual(children);
  });

  test('a meta freeSlot mark forces inclusion even when the role is fixed', () => {
    const child = makeChild(card, { role: 'title' }, { freeSlot: 'content' });

    expect(card.getFreeSlotChildren([child])).toEqual([child]);
  });

  test("a meta role of 'free-slot' forces inclusion even when the role is fixed", () => {
    const child = makeChild(card, { role: 'button' }, { role: 'free-slot' });

    expect(card.getFreeSlotChildren([child])).toEqual([child]);
  });

  test('a meta mark alone (no fixed role) is included', () => {
    const child = makeChild(card, {}, { freeSlot: 'content' });

    expect(card.getFreeSlotChildren([child])).toEqual([child]);
  });

  test('preserves insertion order among free children', () => {
    const a = makeChild(card);
    const b = makeChild(card, { role: 'tagline' });
    const fixed = makeChild(card, { role: 'title' });
    const c = makeChild(card, { role: 'extra' });

    const free = card.getFreeSlotChildren([a, fixed, b, c]);

    expect(free).toEqual([a, b, c]);
  });

  test('returns an empty array when there are no free children', () => {
    const children = [makeChild(card, { role: 'title' }), makeChild(card, { role: 'image' })];

    expect(card.getFreeSlotChildren(children)).toEqual([]);
  });

  test('returns an empty array for an empty children list', () => {
    expect(card.getFreeSlotChildren([])).toEqual([]);
  });

  test('filters out null/undefined entries in the children list', () => {
    const holes = [null, undefined] as unknown as IBaseSchemaElement[];

    expect(card.getFreeSlotChildren(holes)).toEqual([]);
  });

  test("defaults to the Card's own auto-init'd items when called without arguments", () => {
    const fresh = new Card(undefined, {});
    const autoItems = fresh.getItems().list();

    // parseSchema auto-inits one child per slot, each carrying a fixed role.
    expect(autoItems.length).toBe(6);
    expect(autoItems.map(item => item.getProp('role'))).toEqual(FIXED_ROLES);

    // Every child is role-bound, so none classify as free-slot content.
    expect(fresh.getFreeSlotChildren()).toEqual([]);
  });
});
