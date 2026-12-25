import { describe, expect, it } from 'vitest';
import { digitSlotFromEvent, isTypingTarget, spaceBelongsToFocusedControl } from './keyboard';

function fakeKeyEvent(overrides: Partial<KeyboardEvent>): KeyboardEvent {
  return {
    code: '',
    key: '',
    shiftKey: false,
    ...overrides
  } as KeyboardEvent;
}

function fakeTarget(matchingSelectors: string[]): EventTarget {
  return {
    closest(selectorList: string) {
      const selectors = selectorList.split(',').map((item) => item.trim());
      return selectors.some((selector) => matchingSelectors.includes(selector)) ? {} : null;
    }
  } as unknown as EventTarget;
}

describe('digitSlotFromEvent', () => {
  it('resolves top-row digit codes regardless of Shift symbol', () => {
    expect(digitSlotFromEvent(fakeKeyEvent({ code: 'Digit1', key: '1' }))).toBe(1);
    expect(digitSlotFromEvent(fakeKeyEvent({ code: 'Digit1', key: '!', shiftKey: true }))).toBe(1);
    expect(digitSlotFromEvent(fakeKeyEvent({ code: 'Digit0', key: ')', shiftKey: true }))).toBe(0);
  });

  it('resolves numpad digits only without Shift', () => {
    expect(digitSlotFromEvent(fakeKeyEvent({ code: 'Numpad4', key: '4' }))).toBe(4);
    expect(
      digitSlotFromEvent(fakeKeyEvent({ code: 'Numpad4', key: 'ArrowLeft', shiftKey: true }))
    ).toBeNull();
  });

  it('returns null for non-digit keys', () => {
    expect(digitSlotFromEvent(fakeKeyEvent({ code: 'KeyA', key: 'a' }))).toBeNull();
    expect(digitSlotFromEvent(fakeKeyEvent({ code: 'Space', key: ' ' }))).toBeNull();
  });
});

describe('keyboard target classification', () => {
  it('safely handles null or non-Element event targets', () => {
    expect(isTypingTarget(null)).toBe(false);
    expect(spaceBelongsToFocusedControl(null)).toBe(false);
  });

  it('treats inputs as typing targets and transcript word buttons as play/pause targets', () => {
    const input = fakeTarget(['input']);
    const regularButton = fakeTarget(['button']);
    const wordButton = fakeTarget(['button', '[data-word]']);

    expect(isTypingTarget(input)).toBe(true);
    expect(spaceBelongsToFocusedControl(input)).toBe(true);
    expect(spaceBelongsToFocusedControl(regularButton)).toBe(true);
    expect(spaceBelongsToFocusedControl(wordButton)).toBe(false);
  });
});
