import { ThemeColor, VisualReactionMood } from '../types';

export const THEMES: ThemeColor[] = ['neon-pink', 'cyan', 'purple', 'emerald', 'amber', 'rose'];
export const MOODS: VisualReactionMood[] = ['wink', 'sass', 'blush', 'laugh', 'fire', 'heart', 'shock'];

/** Returns a safe http(s) address, or null when the text is not a web address. */
export function cleanUrl(raw: unknown): string | null {
  const text = String(raw ?? '').trim();
  if (!text) return null;
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:(?!\d)/i.test(text) ? text : `https://${text}`);
    return /^https?:$/.test(url.protocol) && url.hostname.includes('.') ? url.href : null;
  } catch {
    return null;
  }
}

export const pick = <T extends string>(value: unknown, allowed: T[]): T | null =>
  allowed.find((x) => x === String(value ?? '').toLowerCase().trim()) ?? null;
