// Detect if a string contains Hebrew characters
const HEBREW_REGEX = /[\u0590-\u05FF\uFB1D-\uFB4F]/;

export function containsHebrew(text: string): boolean {
  return HEBREW_REGEX.test(text);
}

export function getTextDirection(text: string): 'rtl' | 'ltr' {
  return containsHebrew(text) ? 'rtl' : 'ltr';
}
