const PUNCTUATION_PATTERN = /[^\p{L}\p{N}\s']/gu;
const SENSE_SEPARATOR_PATTERN = /[;,/·|()[\]]+/;

function normalizeMeaning(value: string): string {
  return value
    .normalize('NFC')
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(PUNCTUATION_PATTERN, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Saved glosses list several senses ("a, an; article", "for, in favor of").
// Accept the answer when it equals a sense or is a whole phrase inside one.
export function isAnswerCorrect(answer: string, gloss: string): boolean {
  const normalizedAnswer = normalizeMeaning(answer);
  if (!normalizedAnswer) return false;

  const wholeGloss = normalizeMeaning(gloss);
  if (!wholeGloss) return false;

  const candidates = [
    wholeGloss,
    ...gloss.split(SENSE_SEPARATOR_PATTERN).map(normalizeMeaning).filter(Boolean)
  ];

  const paddedAnswer = ` ${normalizedAnswer} `;
  return candidates.some((candidate) => ` ${candidate} `.includes(paddedAnswer));
}
