import { describe, test, expect } from 'vitest';
import BaseElement from '../../../core/BaseElement';
import Video from '../../../elements/Video';
import Raw from '../../../elements/Raw';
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

// Locked composed section whose free slot accepts video only.
class LockedSectionVideoOnly extends BaseElement {
  static _identifier = 'locked-section-video-only';

  public allowsManualChildInsertion(): boolean {
    return false;
  }

  public getFreeContentSlots(): IFreeContentSlot[] {
    return [{ identifier: 'content', position: 'last', items: [{ identifier: 'video' }] }];
  }
}

// Locked composed section whose free slot accepts raw only.
class LockedSectionRawOnly extends BaseElement {
  static _identifier = 'locked-section-raw-only';

  public allowsManualChildInsertion(): boolean {
    return false;
  }

  public getFreeContentSlots(): IFreeContentSlot[] {
    return [{ identifier: 'content', position: 'last', items: [{ identifier: 'raw' }] }];
  }
}

describe('Video.canBeInsertedInto', () => {
  const video = new Video(undefined, {});

  test('accepts a column parent', () => {
    expect(video.canBeInsertedInto({ getIdentifier: () => 'column' } as any)).toBe(true);
  });

  test('accepts a locked parent whose free content slot accepts video', () => {
    expect(video.canBeInsertedInto(new LockedSectionWithFreeSlot(undefined, {}))).toBe(true);
  });

  test('accepts a locked parent whose free slot accepts only video', () => {
    expect(video.canBeInsertedInto(new LockedSectionVideoOnly(undefined, {}))).toBe(true);
  });

  test('rejects a locked parent without a free content slot', () => {
    expect(video.canBeInsertedInto(new LockedSectionWithoutFreeSlot(undefined, {}))).toBe(false);
  });

  test('rejects a locked parent whose free slot does not accept video', () => {
    expect(video.canBeInsertedInto(new LockedSectionRawOnly(undefined, {}))).toBe(false);
  });

  test('rejects a plain section without free-slot support', () => {
    expect(video.canBeInsertedInto({ getIdentifier: () => 'section' } as any)).toBe(false);
  });

  test('rejects a parent object that does not implement free slots', () => {
    expect(video.canBeInsertedInto({ getIdentifier: () => 'hero' } as any)).toBe(false);
  });
});

describe('Raw.canBeInsertedInto', () => {
  const raw = new Raw(undefined, {});

  test('accepts a column parent', () => {
    expect(raw.canBeInsertedInto({ getIdentifier: () => 'column' } as any)).toBe(true);
  });

  test('accepts a locked parent whose free content slot accepts raw', () => {
    expect(raw.canBeInsertedInto(new LockedSectionWithFreeSlot(undefined, {}))).toBe(true);
  });

  test('accepts a locked parent whose free slot accepts only raw', () => {
    expect(raw.canBeInsertedInto(new LockedSectionRawOnly(undefined, {}))).toBe(true);
  });

  test('rejects a locked parent without a free content slot', () => {
    expect(raw.canBeInsertedInto(new LockedSectionWithoutFreeSlot(undefined, {}))).toBe(false);
  });

  test('rejects a locked parent whose free slot does not accept raw', () => {
    expect(raw.canBeInsertedInto(new LockedSectionVideoOnly(undefined, {}))).toBe(false);
  });

  test('rejects a plain section without free-slot support', () => {
    expect(raw.canBeInsertedInto({ getIdentifier: () => 'section' } as any)).toBe(false);
  });

  test('rejects a parent object that does not implement free slots', () => {
    expect(raw.canBeInsertedInto({ getIdentifier: () => 'card' } as any)).toBe(false);
  });
});
