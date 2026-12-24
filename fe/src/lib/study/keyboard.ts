export function digitSlotFromEvent(event: KeyboardEvent): number | null {
  const codeMatch = /^Digit([0-9])$/.exec(event.code);
  if (codeMatch) return Number(codeMatch[1]);

  if (!event.shiftKey) {
    const numpadMatch = /^Numpad([0-9])$/.exec(event.code);
    if (numpadMatch) return Number(numpadMatch[1]);
    if (/^[0-9]$/.test(event.key)) return Number(event.key);
  }

  return null;
}

export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return target.closest('input, textarea, select, [contenteditable="true"]') !== null;
}

export function spaceBelongsToFocusedControl(target: EventTarget | null): boolean {
  if (isTypingTarget(target)) return true;
  if (!(target instanceof Element)) return false;

  // Word buttons keep focus after a click; space must resume playback, not reopen the word.
  if (target.closest('[data-word]')) return false;

  return target.closest('button, a, summary, [role="button"]') !== null;
}
