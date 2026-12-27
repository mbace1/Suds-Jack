// two/exact.js — sine, cosine and friends that give the same bits on every machine.
// The language fixes + - * / and the square root to the last digit, but leaves sin, cos, atan2, exp, hypot and ** to the
// browser. A run is replayed from what the hands did, on any device, so the rules may only use what is written here.
// The series are the classic ones from Sun's fdlibm (public domain): good to about one unit in the last place.
const { round, sqrt, abs } = Math;
const kSin = (x, y) => { const z = x * x, v = z * x, r = 8.33333333332248946124e-3 + z * (-1.98412698298579493134e-4 + z * (2.75573137070700676789e-6 + z * (-2.50507602534068634195e-8 + z * 1.58969099521155010221e-10))); return x - ((z * (.5 * y - v * r) - y) + v * 1.66666666666666324348e-1); };
const kCos = (x, y) => { const z = x * x, r = z * (4.16666666666666019037e-2 + z * (-1.38888888888741095749e-3 + z * (2.48015872894767294178e-5 + z * (-2.75573143513906633035e-7 + z * (2.08757232129817482790e-9 - z * 1.13596475577881948265e-11))))), h = .5 * z, w = 1 - h; return w + (((1 - w) - h) + (z * r - x * y)); };
/** The part of x inside one quarter turn, in two pieces, and which quarter it was. Good up to a million radians. */
let lo = 0; const quarter = x => { const n = round(x * 6.36619772367581382433e-1), r0 = x - n * 1.57079632673412561417, a = n * 6.07710050630396597660e-11, r = r0 - a, w = n * 2.02226624879595063154e-21 - ((r0 - r) - a), y = r - w; lo = (r - y) - w; hi = y; return n & 3; }; let hi = 0;
export const sin = x => { const q = quarter(x); return q === 0 ? kSin(hi, lo) : q === 1 ? kCos(hi, lo) : q === 2 ? -kSin(hi, lo) : -kCos(hi, lo); };
export const cos = x => { const q = quarter(x); return q === 0 ? kCos(hi, lo) : q === 1 ? -kSin(hi, lo) : q === 2 ? -kCos(hi, lo) : kSin(hi, lo); };
const HI = [4.63647609000806093515e-1, 7.85398163397448278999e-1, 9.82793723247329054082e-1, 1.57079632679489655800], LO = [2.26987774529616870924e-17, 3.06161699786838301793e-17, 1.39033110312309984516e-17, 6.12323399573676603587e-17];
export const atan = v => {
  const a = abs(v); let x = a, i = -1; if (a > 1e17) return v > 0 ? HI[3] : -HI[3];
  if (a >= .4375) { if (a < .6875) { i = 0; x = (2 * a - 1) / (2 + a); } else if (a < 1.1875) { i = 1; x = (a - 1) / (a + 1); } else if (a < 2.4375) { i = 2; x = (a - 1.5) / (1 + 1.5 * a); } else { i = 3; x = -1 / a; } }
  const z = x * x, w = z * z, s = z * (3.33333333333329318027e-1 + w * (1.42857142725034663711e-1 + w * (9.09088713343650656196e-2 + w * (6.66107313738753120669e-2 + w * (4.97687799461593236017e-2 + w * 1.62858201153657823623e-2))))) + w * (-1.99999999998764832476e-1 + w * (-1.11111104054623557880e-1 + w * (-7.69187620504482999495e-2 + w * (-5.83357013379057348645e-2 - w * 3.65315727442169155270e-2)))), r = i < 0 ? x - x * s : HI[i] - ((x * s - LO[i]) - x);
  return v < 0 ? -r : r;
};
const PI = 3.141592653589793;
export const atan2 = (y, x) => (x > 0 ? atan(y / x) : x < 0 ? (y >= 0 ? atan(y / x) + PI : atan(y / x) - PI) : y > 0 ? PI / 2 : y < 0 ? -PI / 2 : 0);
export const acos = x => (x >= 1 ? 0 : x <= -1 ? PI : atan2(sqrt((1 - x) * (1 + x)), x));
/** e to the x, for the falling curves of the rules: anything below e^-700 is nothing. */
export const exp = x => { if (x < -700) return 0; const n = round(x * 1.44269504088896338700), r = (x - n * 6.93147180369123816490e-1) - n * 1.90821492927058770002e-10; let s = 1, t = 1; for (let i = 1; i < 15; i++) { t *= r / i; s += t; } const f = n < 0 ? .5 : 2; for (let i = abs(n); i > 0; i--) s *= f; return s; };
export const hypot = (x, y, z = 0) => sqrt(x * x + y * y + z * z);
export const sq = x => x * x;
