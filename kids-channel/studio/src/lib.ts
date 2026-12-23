// Easing + closed-form spring: patterns adapted from kiselas/every-frame-is-code (MIT), 04-motion-easing.md
import {Easing, interpolate} from 'remotion';
export const FPS = 60;
export const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const seg = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
export const inOutCubic = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);
export const outExpo = (p: number) => (p >= 1 ? 1 : 1 - 2 ** (-10 * p));
export const outBack = (p: number, s = 1.70158) => 1 + (s + 1) * (p - 1) ** 3 + s * (p - 1) ** 2;
export const inOutSine = (p: number) => -(Math.cos(Math.PI * p) - 1) / 2;
export function springT(t: number, zeta = 0.45, omega = 14) {
  if (t <= 0) return 0;
  const wd = omega * Math.sqrt(1 - zeta * zeta);
  return 1 - Math.exp(-zeta * omega * t) * (Math.cos(wd * t) + ((zeta * omega) / wd) * Math.sin(wd * t));
}
export const ease = Easing.bezier(0.33, 0, 0.2, 1);
export const iv = (t: number, a: number, b: number, from: number, to: number, e = inOutCubic) =>
  interpolate(e(seg(t, a, b)), [0, 1], [from, to]);
// house palette (style bible)
export const P = {
  papyrus: '#F4E9D0', sand: '#E8C98F', terracotta: '#C8643C', teal: '#1FA3A6', lapis: '#22346B',
  gold: '#F6C343', ink: '#2B1A10', night: '#14122B', cream: '#FFF8EA',
};
// safe area for 9:16 (Shorts/TikTok/Reels UI): 48px outer margin, right rail 150px, bottom UI 420px, top 220px
export const SAFE = {left: 48, right: 150, top: 220, bottom: 420};
export type Word = {w: string; s: number; e: number; sent: number; hl: boolean};
export type Shot = {type: string; start: number; end: number; bg?: string; mid?: string; glb?: string;
  host?: {pose: string; expr: string; side: string; from: number; to: number} | null; counter?: boolean; credit?: string; transition?: string};
export type Data = {lang: string; channel: string; handle: string; words: Word[]; shots: Shot[]; end_start: number;
  total: number; frames: number; mouth: number[]; end_card: {line: string; sub: string; secs: number}; source: string};
