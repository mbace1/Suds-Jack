// Toko Move — THE MOPED (v4.3, HARD LIFE; owner: "the moped scooters with fat wheels and tons of layers and
// handlebar mittens"). Drawn in code, in the painted street's colours: a hired moped, a cube of somebody's
// dinner, and a courier who puts on one more thing after every job. Pure strings: no DOM, no clock.
//
// `layers` is what he has on, in the order he found it (layers.js ids); each is a piece of the drawing, and
// the coat is cut wider for every one of them, so by the end of a shift he is round.
const C = { ink: '#1b2730', tyre: '#262c31', tread: '#3a4349', rim: '#8f9aa0', hub: '#59656c', frame: '#e6e1d3', frameD: '#c4bda9', battery: '#2b353c', seat: '#6b4a2f', seatD: '#523621',
  coat: '#1f3f66', coatD: '#17304f', coatL: '#2b5282', legs: '#22303a', legsD: '#19242c', boot: '#7b4f2c', bootD: '#5c3a1f', box: '#101418', boxD: '#0a0d10', boxL: '#1f272d', lime: '#c8ff3e', limeD: '#9fd021',
  cyan: '#33b2d2', white: '#ffffff', slush: '#c9d0d4', mud: '#8b8377' };
const wheel = (cx, cy, cls) => { const R = 80, knobs = Array.from({ length: 22 }, (_, i) => { const a = i / 22 * 360; return `<rect x="${cx - 8}" y="${cy - R - 5}" width="16" height="13" rx="3" transform="rotate(${a.toFixed(1)} ${cx} ${cy})"/>`; }).join('');
  const spokes = Array.from({ length: 5 }, (_, i) => `<path d="M${cx - 6} ${cy - 6} L${cx - 9} ${cy - 40} h18 L${cx + 6} ${cy - 6}Z" transform="rotate(${i * 72} ${cx} ${cy})"/>`).join('');
  return `<g class="mwheel ${cls}" style="transform-origin:${cx}px ${cy}px"><g fill="${C.tyre}">${knobs}<circle cx="${cx}" cy="${cy}" r="${R}"/></g><circle cx="${cx}" cy="${cy}" r="${R - 9}" fill="none" stroke="${C.tread}" stroke-width="5" stroke-dasharray="16 11"/>
<circle cx="${cx}" cy="${cy}" r="45" fill="${C.ink}"/><circle cx="${cx}" cy="${cy}" r="42" fill="none" stroke="${C.rim}" stroke-width="6"/><g fill="${C.rim}">${spokes}</g><circle cx="${cx}" cy="${cy}" r="13" fill="${C.hub}"/></g>`; };
// the face is the traced mark (toko/js/master.js, copied by tools/face.mjs: this folder ships alone)
import { FACE } from './face.js?v=1';
const face = (cx, cy, r) => { const k = r * 1.33 / FACE.w * 1.0; return `<circle cx="${cx}" cy="${cy}" r="${r + 4}" fill="#eef3f4"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="${C.cyan}"/><g transform="translate(${cx - FACE.w * k / 2} ${cy - FACE.h * k / 2}) scale(${k})" fill="#fff"><path d="${FACE.d}"/></g>`; };

export function moped({ layers = [], rolling = false } = {}) {
  const on = id => layers.includes(id), n = Math.min(6, layers.length), f = n * 5;   // f: how much wider the coat is cut
  const coat = on('puffer') ? ['#c8553d', '#a13f2b', '#dd7156'] : [C.coat, C.coatD, C.coatL];
  const quilt = on('puffer') ? [292, 326, 360].map(y => `<path d="M${214 - f} ${y} Q ${262} ${y + 13} ${318 + f * .6} ${y - 4}" fill="none" stroke="${coat[1]}" stroke-width="4" stroke-linecap="round"/>`).join('') : '';
  return `<svg class="moped${rolling ? ' rolling' : ''}" viewBox="0 0 620 560" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<ellipse cx="312" cy="532" rx="262" ry="14" fill="#1b2730" opacity=".22"/>
${wheel(128, 448, 'back')}${wheel(494, 448, 'front')}
<g class="mbody">
 <path d="M44 398 Q 74 344 134 344 Q 196 346 214 402 L 200 408 Q 180 366 132 364 Q 84 364 60 404Z" fill="${C.frameD}"/>
 <path d="M404 400 Q 432 346 494 346 Q 552 348 574 398 L 560 404 Q 540 366 494 366 Q 446 366 420 406Z" fill="${C.frameD}"/>
 <path d="M494 448 L 440 246" stroke="${C.rim}" stroke-width="15" stroke-linecap="round"/><path d="M494 448 L 456 306" stroke="${C.hub}" stroke-width="20" stroke-linecap="round"/>
 <path d="M128 448 L 214 420 L 380 428 L 448 296" fill="none" stroke="${C.frame}" stroke-width="22" stroke-linejoin="round" stroke-linecap="round"/>
 <path d="M150 356 L 330 356 Q 366 360 384 424 L 214 432 Q 176 402 150 356Z" fill="${C.frame}"/><path d="M214 432 L384 424 L 377 404 L 200 412Z" fill="${C.frameD}"/>
 <rect x="232" y="370" width="98" height="44" rx="8" fill="${C.battery}"/><rect x="242" y="382" width="40" height="8" rx="4" fill="${C.lime}" class="mcharge"/><rect x="242" y="396" width="26" height="6" rx="3" fill="#55616a"/>
 <path d="M128 338 Q 134 318 164 320 L 322 326 Q 344 330 338 352 L 146 356 Q 126 354 128 338Z" fill="${C.seat}"/><path d="M130 346 L 339 342 L 338 352 L 146 356 Q 132 354 130 346Z" fill="${C.seatD}"/>
 <path d="M40 348 H 176" stroke="${C.hub}" stroke-width="9" stroke-linecap="round"/><path d="M70 348 L 112 400" stroke="${C.hub}" stroke-width="7"/>
 <g class="mbox"><rect x="22" y="176" width="150" height="168" rx="12" fill="${C.box}"/><path d="M22 188 Q22 176 34 176 H160 Q172 176 172 188 V200 H22Z" fill="${C.boxL}"/><rect x="154" y="200" width="18" height="144" fill="${C.boxD}"/>
  <rect x="48" y="224" width="82" height="82" rx="18" fill="${C.lime}"/><text x="89" y="286" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-weight="900" font-size="60" fill="${C.box}">V</text><rect x="22" y="322" width="132" height="7" fill="#dfe6ea" opacity=".85"/>
  <path d="M26 178 Q 60 164 96 172 T 168 178 L 166 184 H 28Z" fill="#f2f5f6"/></g>
 <!-- the far leg, then the near one: knee up, boot on the board -->
 <path d="M262 330 L 372 338 L 392 412 L 358 416 L 344 372 L 262 372Z" fill="${C.legsD}"/>
 <path d="M206 328 Q 214 300 262 306 L 352 318 Q 378 324 382 350 L 396 414 L 352 420 L 338 372 L 246 378 Q 204 372 206 328Z" fill="${C.legs}" stroke="${C.legs}" stroke-width="${on('trousers') ? 16 : 2}" stroke-linejoin="round"/>
 ${on('trousers') ? `<path d="M212 332 Q 222 306 262 310 L 350 322 Q 374 328 378 352 L 392 410" fill="none" stroke="#41535f" stroke-width="5" stroke-dasharray="2 13" stroke-linecap="round"/>` : ''}
 <path d="M348 410 H 400 L 404 424 Q 438 428 440 446 H 346Z" fill="${C.boot}"/><rect x="344" y="444" width="98" height="9" rx="4" fill="${C.bootD}"/>
 ${on('bags') ? `<path d="M342 396 Q 372 386 404 398 L 408 418 Q 444 424 446 450 H 340 Q 334 420 342 396Z" fill="#f6d24a" opacity=".92"/><path d="M342 402 H 404" stroke="#c99c1c" stroke-width="5"/>` : ''}
 <!-- the coat -->
 <path d="M${210 - f} 348 Q ${196 - f} 268 ${222 - f} 222 Q 246 186 288 188 Q ${322 + f * .4} 194 ${326 + f * .8} 246 Q ${332 + f} 304 ${322 + f * .8} 350 Q 262 366 ${210 - f} 348Z" fill="${coat[0]}"/>
 <path d="M${210 - f} 348 Q ${196 - f} 268 ${222 - f} 222 Q 232 206 246 198 Q ${226 - f * .5} 270 ${240 - f * .5} 354 Q 224 352 ${210 - f} 348Z" fill="${coat[1]}"/>${quilt}
 ${on('vest') ? `<path d="M${232 - f * .8} 214 Q 256 190 290 192 Q ${318 + f * .3} 198 ${322 + f * .7} 246 Q ${326 + f * .8} 290 ${320 + f * .7} 330 Q 268 346 ${218 - f * .8} 330 Q ${212 - f} 262 ${232 - f * .8} 214Z" fill="#ff8a1f"/><path d="M${216 - f} 292 Q 266 306 ${324 + f * .8} 290" fill="none" stroke="#f3f6d8" stroke-width="13"/><path d="M262 196 Q 252 262 258 334" fill="none" stroke="#f3f6d8" stroke-width="11"/>` : ''}
 <!-- the arm, out to the bar -->
 <path d="M272 ${230 - f * .3} Q 300 ${214 - f * .4} 324 ${238 - f * .2} L 384 278 Q 408 284 428 270" fill="none" stroke="${coat[1]}" stroke-width="${48 + f}" stroke-linecap="round" stroke-linejoin="round"/>
 <path d="M276 ${228 - f * .3} Q 302 ${212 - f * .4} 324 ${234 - f * .2} L 384 272 Q 404 278 424 266" fill="none" stroke="${coat[2]}" stroke-width="${32 + f}" stroke-linecap="round" stroke-linejoin="round"/>
 <!-- the bar, the lamp, and the mittens that live on it -->
 <path d="M440 250 L 420 262" stroke="${C.ink}" stroke-width="13" stroke-linecap="round"/><path d="M440 248 L 432 206" stroke="${C.hub}" stroke-width="7" stroke-linecap="round"/><ellipse cx="430" cy="198" rx="17" ry="12" fill="${C.ink}" transform="rotate(-14 430 198)"/>
 <path d="M452 278 h30 a20 20 0 0 1 0 40 h-24Z" fill="${C.ink}"/><circle cx="487" cy="298" r="17" fill="#fff4c4"/><path class="mbeam" d="M498 286 L 700 246 V 392 L 498 312Z" fill="#fff4c4" opacity=".22"/>
 ${on('mittens') ? `<path d="M378 238 Q 404 218 440 228 Q 470 238 466 266 Q 460 300 420 304 Q 384 306 372 282 Q 364 256 378 238Z" fill="#20282e"/><path d="M378 238 Q 404 218 440 228 Q 452 232 458 240 Q 420 236 376 262 Q 370 250 378 238Z" fill="#323d45"/><path d="M400 298 Q 408 262 402 230" fill="none" stroke="#dfe6ea" stroke-width="8"/>`
    : `<path d="M404 252 Q 424 240 442 250 Q 452 262 442 276 Q 424 288 406 278Z" fill="#eab38a"/>`}
 <!-- the head -->
 ${on('scarf') ? `<path class="mtail" style="transform-origin:236px 200px" d="M244 190 Q 196 188 168 210 Q 150 222 128 214 L 134 240 Q 168 246 190 230 Q 212 214 246 218Z" fill="#d9a21b"/>` : ''}
 <path d="M246 178 H 316 V 206 Q 282 220 246 206Z" fill="${coat[1]}"/>
 ${on('scarf') ? `<path d="M236 176 Q 282 196 330 176 L 334 206 Q 284 230 232 208Z" fill="#f0b92b"/><path d="M262 188 l-4 26 M290 190 l0 26 M314 186 l4 24" stroke="#c98f14" stroke-width="5"/>` : ''}
 ${face(292, 124, 60)}
 ${on('hat') ? `<path d="M226 108 Q 228 46 292 44 Q 352 46 358 104 Q 292 84 226 108Z" fill="#8c3f5c"/><path d="M224 112 Q 290 84 360 108 L 360 90 Q 292 66 226 92Z" fill="#a95675"/><circle cx="290" cy="38" r="15" fill="#f4e7ea"/>` : `<path d="M226 104 Q 230 48 292 46 Q 350 48 358 100 Q 292 82 226 104Z" fill="${C.frame}"/><path d="M230 90 Q 292 66 356 88" fill="none" stroke="${C.lime}" stroke-width="7"/><path d="M340 92 L 384 100 Q 372 110 350 106Z" fill="${C.frameD}"/>`}
 <path d="M236 108 Q 234 158 262 182" fill="none" stroke="${C.ink}" stroke-width="6" opacity="${on('hat') ? 0 : .8}"/>
</g></svg>`; }
