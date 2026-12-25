// A page for native readers: every line 2.0 says, beside its picture, with room
// for a better one.  node gameoflife/next/review.mjs out.html
// Built from the game's own words, so run it again after they change.
import { readFileSync, writeFileSync } from 'fs';
import { deflateSync } from 'zlib';
import { setTall, Buf, W, TOP, at } from './buf.js';
import { PLACES } from './places.js';
import { WORDS } from './words.js';
import { POEMS } from '../js/poems.js';
import { t, setLang } from '../js/i18n.js';
const L = ['en', 'fi', 'ja'], old = k => Object.fromEntries(L.map(l => { setLang(l); return [l, t(k)]; })), UI = new Function(`return ${readFileSync(new URL('./main.js', import.meta.url), 'utf8').match(/const UI = (\{[\s\S]*?\n\});/)[1]}`)();
const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
function png(b, y0, h) {
  const raw = Buffer.alloc((W * 3 + 1) * h); for (let y = 0; y < h; y++) for (let x = 0; x < W; x++) { const c = b.d[at(x, y0 + y)], o = y * (W * 3 + 1) + 1 + x * 3; raw[o] = c; raw[o + 1] = c >> 8; raw[o + 2] = c >> 16; }
  const part = (n, d) => { const q = Buffer.concat([Buffer.from(n), d]), o = Buffer.alloc(8); let c = ~0 >>> 0; for (const v of q) c = CRC[(c ^ v) & 255] ^ c >>> 8; o.writeUInt32BE(d.length); o.writeUInt32BE(~c >>> 0, 4); return Buffer.concat([o.subarray(0, 4), q, o.subarray(4)]); }, H = Buffer.alloc(13); H.writeUInt32BE(W); H.writeUInt32BE(h, 4); H.set([8, 2, 0, 0, 0], 8);
  return 'data:image/png;base64,' + Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', H), part('IDAT', deflateSync(raw, { level: 9 })), part('IEND', Buffer.alloc(0))]).toString('base64');
}
setTall(0);
const SAYS = { petal: ['petal'], wind: ['wind'], whale: ['whale', 'stay'], stars: ['north'], cairn: ['stone'], mist: ['mist'], berry: ['berry', 'bare'], ice: ['ice', 'read', 'ice1', 'ice2', 'ice3'], murmur: ['hawk', 'roost'], city: ['lights'], pond: ['pad'], snow: ['mitten', 'closer'] };
const WHAT = { petal: 'You hold a thumb still under a cherry tree and petals gather round it.', wind: 'An arctic tern flies on the wind you draw.', whale: 'A whale that has died sinks to the sea floor. Fifty years pass, and a town of small creatures grows on it.', stars: 'You join the stars of the Plough and find the North Star.', cairn: 'You set stones on top of each other.', mist: 'You do nothing, and the mist lifts from a lake.', berry: 'You pick blueberries, but should leave some. If you take them all, the empty bush speaks.', ice: 'You drill into old ice and stop at three layers to read them.', murmur: 'You are a hawk, and a flock of starlings swerves away from you. Then it goes to sleep.', city: 'You put out the lights of a city and the Milky Way comes back.', pond: 'You are a lily pad. Move, and the frogs go quiet. Be still, and they sing.', snow: 'You catch a snowflake on a mitten and look at it close up.' };
const ASK = {
  fi: { 'say.mist': 'You are waiting for the mist to lift. Does this sound like waiting for it to arrive?', 'true.wind': 'It should mean: from the Arctic to the Antarctic and back, every year.', 'say.petal': 'Is “Ota” right for catching something that falls?', 'true.murmur': 'Is “6–7 lähintä” natural here, or does it read like a table?' },
  ja: { 'name.berry': 'These are wild Finnish bilberries. Is ブルーベリー still the best word?', 'say.pad': 'It should mean a lily pad. Is 葉っぱ enough?', 'say.mitten': 'A mitten, not a glove. Is 手袋 fine?', 'name.city': 'Is the mix of 街 and あかり natural?', 'say.mist': 'You are waiting for the mist to lift, not to arrive. Is that clear?' },
};
const groups = PLACES.map(p => { const s = new p.at(), b = new Buf(); for (let i = 0; i < 60; i++) s.step(1 / 30, null, () => {}); if (s.clear !== undefined) s.clear = .8; s.draw(b); return { id: p.id, what: WHAT[p.id], pic: png(b, 90, 200), rows: [['name.' + p.id, 'Its name', p.name], ...SAYS[p.id].map(k => ['say.' + k, /^ice\d|bare/.test(k) ? 'What it says' : 'What to do', WORDS[k]]), ['true.' + p.id, 'The closing line', p.true]] }; });
const used = new Set(Object.values(SAYS).flat()), missed = Object.keys(WORDS).filter(k => !used.has(k) && !['begin', 'out'].includes(k)); if (missed.length) throw new Error('not on the page: ' + missed);
groups.push({ id: 'buttons', head: 'Buttons and settings', rows: [['say.begin', 'Front page', WORDS.begin], ...Object.entries(UI).filter(([k]) => k !== 'title').map(([k, v]) => ['ui.' + k, 'Almanac', v]), ...['title', 'accept', 'later'].map(k => ['nat.' + k, 'Invitation', old('nat.' + k)]), ['say.out', 'Invitation', WORDS.out]] });
groups.push({ id: 'invitations', head: 'Invitations outside', rows: ['day.1', 'day.2', 'day.3', 'win.1', 'win.2', 'spr.1', 'spr.2', 'sum.1', 'sum.2', 'aut.1', 'aut.2', 'eve.1', 'eve.2', 'eve.art'].map(k => ['nat.' + k, { day: 'Any time', win: 'Winter', spr: 'Spring', sum: 'Summer', aut: 'Autumn', eve: 'Evening' }[k.split('.')[0]], old('nat.' + k)]) });
groups.push({ id: 'poems', head: 'Evening poems', rows: POEMS.map(p => ['poem.' + p.id, `${p.author}, ${p.year}`, p.body, p.source]) });
const data = JSON.stringify({ groups, ASK }).replaceAll('<', '\\u003c');
writeFileSync(process.argv[2], readFileSync(new URL('./review.html', import.meta.url), 'utf8').replace('/*DATA*/', () => data)); console.log(groups.reduce((a, g) => a + g.rows.length, 0) + ' lines, ' + (data.length / 1024).toFixed(0) + ' KB');
