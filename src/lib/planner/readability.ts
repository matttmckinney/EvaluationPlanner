// Reading level of survey items (Flesch-Kincaid grade). E-6 asks for grade 8 or lower.

export function syllables(word: string): number {
  let w = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!w) return 0;
  if (w.length <= 3) return 1;
  w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").replace(/^y/, "");
  const groups = w.match(/[aeiouy]{1,2}/g);
  return Math.max(1, groups ? groups.length : 1);
}

export function gradeLevel(text: string): number {
  const words = text.match(/[A-Za-z][A-Za-z'-]*/g) ?? [];
  if (!words.length) return 0;
  const sentences = Math.max(1, (text.match(/[.!?]+(\s|$)/g) ?? []).length);
  const syl = words.reduce((n, w) => n + syllables(w), 0);
  const g = 0.39 * (words.length / sentences) + 11.8 * (syl / words.length) - 15.59;
  return Math.max(0, Math.round(g * 10) / 10);
}

const DOUBLE = /\b(and|or)\b/i;
const LEADING = /\b(don't you|wouldn't you|isn't it|agree that|how much did .* help)\b/i;

/** Problems with one survey item: reading level, two ideas at once, leading wording. */
export function itemProblems(text: string): string[] {
  const t = text.trim();
  if (!t) return [];
  const p: string[] = [];
  const g = gradeLevel(t);
  if (g > 8) p.push(`Reads at grade ${g}; aim for 8 or lower`);
  if (DOUBLE.test(t) && /\?/.test(t)) p.push("May ask two things at once (and/or)");
  if (LEADING.test(t)) p.push("Wording may lead the answer");
  return p;
}
