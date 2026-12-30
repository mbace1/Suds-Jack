// WHAT IS IN THEIR HANDS, as a small drawing (v56). One shape per weapon in a
// 24x24 box, thick dark line round a flat fill, so a sword on the ground is a
// sword and not a coloured dot. Canvas only; no state.
const P = {
  knife: [['#cfd6de', 'M4 20 L14 8 L18 5 L17 10 L8 18 Z'], ['#7a4a2c', 'M3 21 L7 16 L9 18 L5 22 Z']],
  machete: [['#cfd6de', 'M7 17 L17 4 Q22 4 20 9 L10 19 Z'], ['#4a3a2c', 'M3 22 L7 16 L10 19 L5 23 Z']],
  sword: [['#e4ebf2', 'M7 16 L20 2 L22 4 L9 18 Z'], ['#e8b53a', 'M4 13 L12 20 L10 22 L2 15 Z'], ['#7a3040', 'M2 23 L6 17 L8 19 L4 24 Z']],
  axe: [['#8a5a34', 'M4 22 L16 5 L18 7 L6 23 Z'], ['#d8402e', 'M12 3 Q20 1 23 9 L18 11 L12 6 Z'], ['#e4ebf2', 'M20 2 Q24 5 23 9 L21 9 Q22 5 18 2 Z']],
  crowbar: [['#c8402e', 'M4 22 L15 7 Q19 1 22 6 L20 8 Q18 5 17 9 L6 23 Z']],
  pipe: [['#8f9aa6', 'M4 21 L17 5 L20 8 L7 23 Z'], ['#5a646f', 'M15 3 L22 9 L20 12 L13 6 Z']],
  bat: [['#c98a4a', 'M3 22 L5 18 L16 4 Q20 1 22 4 Q23 8 19 10 L7 21 Z'], ['#4a3a2c', 'M2 23 L6 17 L8 20 L4 24 Z']],
  hammer: [['#8a5a34', 'M4 22 L14 8 L17 10 L7 23 Z'], ['#7f8994', 'M9 5 L15 1 L23 9 L18 14 Z']],
  'rail-hammer': [['#8a5a34', 'M3 22 L14 8 L16 10 L6 23 Z'], ['#7f8994', 'M8 5 L13 1 L23 10 L18 14 Z'], ['#c8402e', 'M13 9 L16 6 L18 8 L15 11 Z']],
  bottle: [['#4f9a5c', 'M3 19 L10 10 L14 9 L19 3 L22 6 L16 12 L15 15 L7 22 Z']],
  flail: [['#8a5a34', 'M3 22 L10 13 L12 15 L5 23 Z'], ['#5a646f', 'M11 13 L15 8 L16 9 L12 14 Z'], ['#7f8994', 'M14 6 L17 2 L21 3 L23 7 L20 11 L16 10 Z']],
  chain: [['#aab4bf', 'M3 20 Q2 15 7 15 Q8 9 13 11 Q13 4 19 6 L22 3 L23 6 L19 9 Q16 8 15 13 Q11 13 10 17 Q6 18 6 21 Z']],
  nunchucks: [['#c8402e', 'M2 14 L10 3 L13 5 L5 16 Z M12 21 L20 9 L23 11 L15 23 Z'], ['#aab4bf', 'M11 4 L21 10 L20 11 L10 5 Z']],
  stars: [['#dfe6ee', 'M12 1 L14 9 L23 12 L14 14 L12 23 L10 14 L1 12 L10 9 Z'], ['#5a646f', 'M12 10 L14 12 L12 14 L10 12 Z']],
  'throwing-knives': [['#dfe6ee', 'M3 13 L11 3 L12 6 L5 15 Z M9 20 L19 8 L21 11 L11 22 Z'], ['#c8402e', 'M2 14 L5 13 L6 15 L3 17 Z M8 21 L11 20 L12 22 L9 24 Z']],
  pistol: [['#4a525c', 'M3 7 L21 7 L21 12 L12 12 L11 20 L5 20 L6 12 L3 12 Z']],
  handgun: [['#5a626c', 'M3 7 L20 7 L20 12 L12 12 L11 19 L6 19 L6 12 L3 12 Z']],
  revolver: [['#aab4bf', 'M2 7 L22 7 L22 10 L13 11 L13 14 L10 14 L8 12 L3 13 Z'], ['#8a5a34', 'M3 12 L9 12 L7 21 L2 21 Z']],
  uzi: [['#3f464f', 'M2 6 L22 6 L22 11 L15 11 L14 22 L10 22 L10 11 L2 11 Z'], ['#6a727c', 'M22 7 L24 7 L24 9 L22 9 Z']],
  shotgun: [['#4a525c', 'M9 8 L24 6 L24 9 L10 12 Z'], ['#8a5a34', 'M1 14 L10 8 L12 12 L4 19 Z']],
  'sawn-off': [['#6a727c', 'M10 7 L21 6 L21 11 L11 12 Z'], ['#8a5a34', 'M3 16 L10 7 L13 12 L7 20 Z']],
  crossbow: [['#8a5a34', 'M3 20 L16 8 L18 10 L5 22 Z'], ['#5a646f', 'M8 3 Q19 4 21 16 L18 16 Q16 8 8 6 Z'], ['#dfe6ee', 'M14 9 L22 2 L20 7 Z']],
  fists: [['#d99a6c', 'M5 10 Q5 6 9 6 L18 6 Q21 7 21 11 L20 17 L9 19 Q5 17 5 13 Z']],
};
const paths = new Map();
export function drawArm(c, id, x, y, size, line = '#0b0b0f') {
  const parts = P[id] || P.fists;
  if (!paths.has(id)) paths.set(id, parts.map(([ink, d]) => [ink, new Path2D(d)]));
  c.save(); c.translate(x - size / 2, y - size / 2); c.scale(size / 24, size / 24);
  c.lineJoin = 'round'; c.strokeStyle = line; c.lineWidth = 4;
  for (const [, p] of paths.get(id)) c.stroke(p);
  for (const [ink, p] of paths.get(id)) { c.fillStyle = ink; c.fill(p); }
  c.restore();
}
export const ARMS = Object.keys(P);
const urls = new Map();
export function armURL(id) {
  if (!urls.has(id)) { const c = document.createElement('canvas'); c.width = c.height = 64; drawArm(c.getContext('2d'), id, 32, 32, 54); urls.set(id, c.toDataURL()); }
  return urls.get(id);
}
