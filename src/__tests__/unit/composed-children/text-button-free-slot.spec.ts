import { describe, test, expect } from 'vitest';
import BaseElement from '../../../core/BaseElement';
import Text from '../../../elements/Text';
import Button from '../../../elements/Button';
import type { IFreeContentSlot } from '../../../core/interfaces';

// Locked composed section (Hero/Cta/Card-like) that declares a free content
// slot accepting all leaf content elements.
class LockedSectionWithFreeSlot extends BaseElement {
  static _identifier = 'locked-section-with-free-slot';

  public allowsManualChildInsertion(): boolean {
    return false;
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

// Locked composed section with no free content slot: cannot grow at all.
class LockedSectionWithoutFreeSlot extends BaseElement {
  static _identifier = 'locked-section-without-free-slot';

  public allowsManualChildInsertion(): boolean {
    return false;
  }
}

// Locked composed section whose free slot accepts buttons only.
class LockedSectionButtonsOnly extends BaseElement {
  static _identifier = 'locked-section-buttons-only';

  public allowsManualChildInsertion(): boolean {
    return false;
  }

  public getFreeContentSlots(): IFreeContentSlot[] {
    return [{ identifier: 'content', position: 'last', items: [{ identifier: 'button' }] }];
  }
}

describe('Text.canBeInsertedInto', () => {
  const text = new Text(undefined, {});

  test('accepts a column parent', () => {
    expect(text.canBeInsertedInto({ getIdentifier: () => 'column' } as any)).toBe(true);
  });

  test('accepts a locked parent whose free content slot accepts text', () => {
    expect(text.canBeInsertedInto(new LockedSectionWithFreeSlot(undefined, {}))).toBe(true);
  });

  test('rejects a locked parent without a free content slot', () => {
    expect(text.canBeInsertedInto(new LockedSectionWithoutFreeSlot(undefined, {}))).toBe(false);
  });

  test('rejects a locked parent whose free slot does not accept text', () => {
    expect(text.canBeInsertedInto(new LockedSectionButtonsOnly(undefined, {}))).toBe(false);
  });

  test('rejects a plain section without free-slot support', () => {
    expect(text.canBeInsertedInto({ getIdentifier: () => 'section' } as any)).toBe(false);
  });

  test('rejects a parent object that does not implement free slots', () => {
    expect(text.canBeInsertedInto({ getIdentifier: () => 'hero' } as any)).toBe(false);
  });
});

describe('Button.canBeInsertedInto', () => {
  const button = new Button(undefined, {});

  test('accepts a column parent', () => {
    expect(button.canBeInsertedInto({ getIdentifier: () => 'column' } as any)).toBe(true);
  });

  test('accepts a locked parent whose free content slot accepts button', () => {
    expect(button.canBeInsertedInto(new LockedSectionWithFreeSlot(undefined, {}))).toBe(true);
  });

  test('accepts a locked parent whose free slot accepts only button', () => {
    expect(button.canBeInsertedInto(new LockedSectionButtonsOnly(undefined, {}))).toBe(true);
  });

  test('rejects a locked parent without a free content slot', () => {
    expect(button.canBeInsertedInto(new LockedSectionWithoutFreeSlot(undefined, {}))).toBe(false);
  });

  test('rejects a plain section without free-slot support', () => {
    expect(button.canBeInsertedInto({ getIdentifier: () => 'section' } as any)).toBe(false);
  });

  test('rejects a parent object that does not implement free slots', () => {
    expect(button.canBeInsertedInto({ getIdentifier: () => 'card' } as any)).toBe(false);
  });
});
