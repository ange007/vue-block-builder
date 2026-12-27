import { describe, test, expect } from 'vitest';
import BaseElement from '../../../core/BaseElement';
import type { IFreeContentSlot } from '../../../core/interfaces';

class FreeSlotSection extends BaseElement {
  static _identifier = 'free-slot-section';

  public allowsManualChildInsertion(): boolean {
    return false; // locked parent
  }

  public getFreeContentSlots(): IFreeContentSlot[] {
    return [
      {
        identifier: 'content',
        position: 'last',
        items: [
          { identifier: 'button' },
          { identifier: 'text' },
          { identifier: 'video' },
          { identifier: 'image' },
          { identifier: 'raw' }
        ]
      }
    ];
  }
}

class NoFreeSlotSection extends BaseElement {
  static _identifier = 'no-free-slot-section';

  public allowsManualChildInsertion(): boolean {
    return false; // locked parent
  }

  public getFreeContentSlots(): IFreeContentSlot[] {
    return [];
  }
}

class FreeSlotSectionOpen extends BaseElement {
  static _identifier = 'free-slot-section-open';

  public allowsManualChildInsertion(): boolean {
    return true; // not locked
  }

  public getFreeContentSlots(): IFreeContentSlot[] {
    return [
      {
        identifier: 'content',
        position: 'last',
        items: [{ identifier: 'button' }]
      }
    ];
  }
}

class RoleChild extends BaseElement {
  static _identifier = 'role-child';
}

class FreeSlotChild extends BaseElement {
  static _identifier = 'button';
}

class TagOnlyChild extends BaseElement {
  static _identifier = 'text';
}

function makeChild(ChildClass: any, parent: any, props: Record<string, unknown> = {}): any {
  const child = new ChildClass(parent, {});

  if (props && Object.keys(props).length) {
    child.setProps(props);
  }

  child.setParent(parent);

  return child;
}

describe('hasFreeContentSlotFor', () => {
  test('returns true for an accepted tag', () => {
    const parent = new FreeSlotSection(undefined, {});

    expect(parent.hasFreeContentSlotFor('button')).toBe(true);
    expect(parent.hasFreeContentSlotFor('text')).toBe(true);
    expect(parent.hasFreeContentSlotFor('video')).toBe(true);
    expect(parent.hasFreeContentSlotFor('image')).toBe(true);
    expect(parent.hasFreeContentSlotFor('raw')).toBe(true);
  });

  test('returns false for a tag not accepted by any slot', () => {
    const parent = new FreeSlotSection(undefined, {});

    expect(parent.hasFreeContentSlotFor('header')).toBe(false);
    expect(parent.hasFreeContentSlotFor('column')).toBe(false);
  });

  test('returns false when the section has no free content slots', () => {
    const parent = new NoFreeSlotSection(undefined, {});

    expect(parent.hasFreeContentSlotFor('button')).toBe(false);
  });

  test('returns false when slots are missing items', () => {
    class EmptySlotSection extends BaseElement {
      static _identifier = 'empty-slot-section';
      public getFreeContentSlots(): IFreeContentSlot[] {
        return [{ identifier: 'content', position: 'last' }];
      }
    }
    const parent = new EmptySlotSection(undefined, {});

    expect(parent.hasFreeContentSlotFor('button')).toBe(false);
  });
});

describe('isFreeSlotChild', () => {
  test('child with a role prop is not a free-slot child', () => {
    const parent = new FreeSlotSection(undefined, {});
    const child = makeChild(RoleChild, parent, { role: 'title' });

    expect(child.isFreeSlotChild()).toBe(false);
  });

  test('child without a role prop is a free-slot child', () => {
    const parent = new FreeSlotSection(undefined, {});
    const child = makeChild(FreeSlotChild, parent);

    expect(child.isFreeSlotChild()).toBe(true);
  });

  test('child with freeSlot meta role is a free-slot child', () => {
    const parent = new FreeSlotSection(undefined, {});
    const child = makeChild(RoleChild, parent);

    child.setMetaField('freeSlot', 'content');
    expect(child.isFreeSlotChild()).toBe(true);
  });

  test('child with an empty role prop is treated as free-slot', () => {
    const parent = new FreeSlotSection(undefined, {});
    const child = makeChild(FreeSlotChild, parent, { role: '' });

    expect(child.isFreeSlotChild()).toBe(true);
  });
});

describe('canBeMoved with locked parent and free slots', () => {
  test('fixed role child stays non-movable even if its tag is accepted', () => {
    const parent = new FreeSlotSection(undefined, {});
    const child = makeChild(ButtonElementStub, parent, { role: 'title' });

    expect(child.canBeMoved()).toBe(false);
  });

  test('free-slot child with accepted tag is movable', () => {
    const parent = new FreeSlotSection(undefined, {});
    const child = makeChild(FreeSlotChild, parent);

    expect(child.canBeMoved()).toBe(true);
  });

  test('free-slot child with unaccepted tag is not movable', () => {
    const parent = new FreeSlotSection(undefined, {});
    const child = makeChild(ColumnElementStub, parent);

    expect(child.canBeMoved()).toBe(false);
  });

  test('child under a parent with no free content slots stays non-movable', () => {
    const parent = new NoFreeSlotSection(undefined, {});
    const child = makeChild(FreeSlotChild, parent);

    expect(child.canBeMoved()).toBe(false);
  });
});

describe('canBeMoved with unlocked parent', () => {
  test('any child is movable when parent allows manual insertion', () => {
    const parent = new FreeSlotSectionOpen(undefined, {});
    const child = makeChild(RoleChild, parent, { role: 'title' });

    expect(child.canBeMoved()).toBe(true);
  });
});

// Stubs used as child element classes
class ButtonElementStub extends BaseElement {
  static _identifier = 'button';
}

class ColumnElementStub extends BaseElement {
  static _identifier = 'column';
}
