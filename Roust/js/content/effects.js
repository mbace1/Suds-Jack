// What pills are made of. Each effect belongs to one scope: hero, gun, foe or room.
// `do(m, a)` bends the run's modifiers `m`; `a` is a 0..1 roll, so no two doses are quite alike.
// `bad` effects make the run harder and are always paid for with a good one. `vs` = never together.
// Adding a line here is all it takes to add an effect: names, colours, shapes and mixes follow.
export const baseMods = () => ({ speed: 1, jump: 1, grav: 1, size: 1, dash: 1, air: 0, hp: 0, leech: 0, thorns: 0, pals: 0, bird: 0, birdSpeed: 1, flaps: 0, feathers: 0, stomp: 1, quake: 0, spit: 0,
  split: 1, dmg: 1, rate: 1, shotSize: 1, bounce: 0, home: 0, pierce: 0, blast: 0, chain: 0, boom: 0, grow: 0, frost: 0, reach: 1, melee: 1,
  foeSize: 1, foeHp: 1, foeSpeed: 1, foeCount: 1, foePoise: 1, foeSplit: 0, foeBlast: 0, foeKind: '', foeStar: 0, foeCross: 0, bulletSpeed: 1, bulletCount: 1, crowd: 0,
  radius: 25, grip: 1, piston: 0, beams: 0, pads: 0, still: 0, tide: 0, loft: 0, moons: 0, undertow: 0, wake: 1, gleam: 0, layout: 0 });
// No stack may leave these limits: this is what keeps an endless run playable.
export const LIMITS = { speed: [0.8, 1.7], jump: [1, 1.7], grav: [0.4, 1.4], size: [0.55, 1.7], dash: [1, 1.6], air: [0, 3], hp: [-50, 150], leech: [0, 5], thorns: [0, 3], pals: [0, 5], birdSpeed: [0.75, 1.6], flaps: [-1, 5], feathers: [-2, 6], stomp: [0.5, 6], quake: [0, 3], spit: [0, 4],
  split: [1, 7], dmg: [0.35, 6], rate: [0.45, 2.6], shotSize: [1, 4], bounce: [0, 4], home: [0, 3], pierce: [0, 1], blast: [0, 3], chain: [0, 0.6], boom: [0, 1], grow: [0, 2], frost: [0, 2], reach: [1, 1.9], melee: [1, 4],
  foeSize: [0.55, 1.75], foeHp: [0.35, 3], foeSpeed: [0.6, 1.5], foeCount: [0.6, 2.2], foePoise: [0.4, 1.6], foeSplit: [0, 1], foeBlast: [0, 2], foeStar: [0, 1], foeCross: [0, 1], bulletSpeed: [0.55, 1.4], bulletCount: [0.6, 1.7], crowd: [0, 3],
  radius: [17, 32], grip: [0.16, 1], piston: [0, 1], beams: [0, 3], pads: [0, 6], still: [0, 1], tide: [0, 1], loft: [0, 1], moons: [0, 3], undertow: [0, 1], wake: [1, 2.4], gleam: [0, 1] };
export const EFFECTS = {
  // Ronnie. The first six also grow the body part they are named after.
  head: { scope: 'hero', part: true, stem: 'Spark', word: 'sparks' }, rightHand: { scope: 'hero', part: true, stem: 'Powr', word: 'power' }, leftHand: { scope: 'hero', part: true, stem: 'Ward', word: 'ward' },
  body: { scope: 'hero', part: true, stem: 'Dash', word: 'dash +' }, rightFoot: { scope: 'hero', part: true, stem: 'Trail', word: 'fire trail' }, leftFoot: { scope: 'hero', part: true, stem: 'Slam', word: 'slam' },
  quick: { scope: 'hero', stem: 'Zip', word: 'faster', do: (m, a) => { m.speed *= 1.1 + a * 0.12; } },
  spring: { scope: 'hero', stem: 'Hop', word: 'higher', do: (m, a) => { m.jump *= 1.12 + a * 0.2; } },
  flap: { scope: 'hero', stem: 'Flap', word: 'air jump', do: m => { m.air += 1; } },
  tiny: { scope: 'hero', vs: 'size', stem: 'Mini', word: 'tiny you', do: (m, a) => { m.size *= 0.82 - a * 0.14; m.speed *= 1.06; m.hp -= 10; } },
  giant: { scope: 'hero', vs: 'size', stem: 'Mega', word: 'giant you', do: (m, a) => { m.size *= 1.18 + a * 0.2; m.hp += 35; m.melee *= 1.25; m.reach *= 1.12; } },
  stretch: { scope: 'hero', stem: 'Long', word: 'long dash', do: (m, a) => { m.dash *= 1.15 + a * 0.2; } },
  tough: { scope: 'hero', stem: 'Tuff', word: 'health', do: (m, a) => { m.hp += 20 + Math.round(a * 20); } },
  leech: { scope: 'hero', stem: 'Slurp', word: 'kills heal', do: m => { m.leech += 1; } },
  thorns: { scope: 'hero', stem: 'Prick', word: 'thorns', do: m => { m.thorns += 1; } },
  pal: { scope: 'hero', stem: 'Budd', word: 'helper', do: m => { m.pals += 1; } },
  undertow: { scope: 'hero', stem: 'Tow', word: 'dash turns shots', do: m => { m.undertow = 1; } },
  wake: { scope: 'hero', stem: 'Wake', word: 'strong current', do: (m, a) => { m.wake *= 1.35 + a * 0.25; } },
  gleam: { scope: 'hero', stem: 'Gleam', word: 'near misses glow', do: m => { m.gleam = 1; } },
  // The bird. Only offered once it has hatched.
  birdQuick: { scope: 'hero', bird: true, stem: 'Trot', word: 'swift bird', do: (m, a) => { m.birdSpeed *= 1.1 + a * 0.1; } },
  birdFlap: { scope: 'hero', bird: true, stem: 'Soar', word: 'more flaps', do: m => { m.flaps += 1; } },
  birdTough: { scope: 'hero', bird: true, stem: 'Down', word: 'feathers', do: m => { m.feathers += 1; } },
  birdStomp: { scope: 'hero', bird: true, stem: 'Tromp', word: 'heavy stomp', do: (m, a) => { m.stomp *= 1.35 + a * 0.4; } },
  birdSpit: { scope: 'hero', bird: true, stem: 'Hawk', word: 'bird shoots', do: m => { m.spit += 1; } },
  price: { scope: 'hero', bad: true, only: true, stem: 'Pact', word: '−25 health', do: m => { m.hp -= 25; } }, // only in a deal
  // Every weapon, gun and melee alike.
  split: { scope: 'gun', stem: 'Split', word: 'split shot', do: (m, a) => { m.split += a > 0.6 ? 2 : 1; m.dmg *= a > 0.6 ? 0.66 : 0.78; } },
  rapid: { scope: 'gun', vs: 'rate', stem: 'Brr', word: 'rapid', do: (m, a) => { m.rate *= 1.18 + a * 0.25; } },
  heavy: { scope: 'gun', vs: 'rate', stem: 'Thud', word: 'heavy', do: (m, a) => { m.rate *= 0.68; m.dmg *= 1.75 + a * 0.4; m.shotSize *= 1.5; } },
  bounce: { scope: 'gun', stem: 'Boing', word: 'bounce', do: (m, a) => { m.bounce += a > 0.5 ? 2 : 1; } },
  home: { scope: 'gun', stem: 'Seek', word: 'homing', do: m => { m.home += 1; } },
  pierce: { scope: 'gun', stem: 'Thru', word: 'pierce', do: m => { m.pierce = 1; } },
  blast: { scope: 'gun', stem: 'Boom', word: 'blast', do: (m, a) => { m.blast += 0.8 + a * 0.4; } },
  chain: { scope: 'gun', stem: 'Link', word: 'chain', do: (m, a) => { m.chain += 0.12 + a * 0.12; } },
  boom: { scope: 'gun', stem: 'Retro', word: 'returns', do: m => { m.boom = 1; } },
  grow: { scope: 'gun', stem: 'Swell', word: 'far = big', do: m => { m.grow += 1; } },
  frost: { scope: 'gun', stem: 'Brrr', word: 'chill', do: m => { m.frost += 1; } },
  reach: { scope: 'gun', stem: 'Swoop', word: 'big swing', do: (m, a) => { m.reach *= 1.15 + a * 0.2; m.melee *= 1.25; } },
  // Enemies
  foeGiant: { scope: 'foe', bad: true, vs: 'fsize', stem: 'Brute', word: 'giants', do: (m, a) => { m.foeSize *= 1.2 + a * 0.2; m.foeHp *= 1.35; m.foeSpeed *= 0.9; m.foeCount *= 0.85; } },
  foeSwarm: { scope: 'foe', bad: true, vs: 'fsize', stem: 'Swarm', word: 'swarm', do: (m, a) => { m.foeCount *= 1.35 + a * 0.3; m.foeSize *= 0.8; m.foeHp *= 0.65; } },
  foeFast: { scope: 'foe', bad: true, vs: 'fspeed', stem: 'Rush', word: 'fast foes', do: (m, a) => { m.foeSpeed *= 1.12 + a * 0.12; } },
  foeSplit: { scope: 'foe', bad: true, stem: 'Hydra', word: 'foes split', do: m => { m.foeSplit = 1; } },
  foeStar: { scope: 'foe', bad: true, stem: 'Nova', word: 'runners burst', do: m => { m.foeStar = 1; } },
  foeCross: { scope: 'foe', bad: true, stem: 'Cruci', word: 'cross fire', do: m => { m.foeCross = 1; } },
  foeDense: { scope: 'foe', bad: true, stem: 'Hail', word: 'more, slower shots', do: m => { m.bulletCount *= 1.3; m.bulletSpeed *= 0.8; } },
  foeCrowd: { scope: 'foe', bad: true, stem: 'Gang', word: 'gang up', do: m => { m.crowd += 1; } },
  foeKind: { scope: 'foe', bad: true, stem: 'Same', word: 'one kind', do: (m, a) => { m.foeKind = ['runner', 'spitter', 'warden', 'hopper'][Math.min(3, Math.floor(a * 4))]; } },
  foeWeak: { scope: 'foe', stem: 'Crack', word: 'brittle foes', do: (m, a) => { m.foePoise *= 0.8 - a * 0.15; } },
  foeSlow: { scope: 'foe', vs: 'fspeed', stem: 'Doze', word: 'slow foes', do: (m, a) => { m.foeSpeed *= 0.88 - a * 0.08; } },
  foeBlast: { scope: 'foe', stem: 'Pop', word: 'foes explode', do: m => { m.foeBlast += 1; } },
  // The room
  layout: { scope: 'room', stem: 'Shift', word: 'new room', do: m => { m.layout += 1; } },
  moon: { scope: 'room', stem: 'Luna', word: 'low gravity', do: (m, a) => { m.grav *= 0.72 - a * 0.14; } },
  vast: { scope: 'room', vs: 'rad', stem: 'Vast', word: 'wide', do: (m, a) => { m.radius += 3 + a * 3; m.layout += 1; } },
  tight: { scope: 'room', bad: true, vs: 'rad', stem: 'Snug', word: 'tight', do: (m, a) => { m.radius -= 3 + a * 2; m.layout += 1; } },
  pads: { scope: 'room', stem: 'Tramp', word: 'jump pads', do: m => { m.pads += 3; } },
  piston: { scope: 'room', stem: 'Pump', word: 'moving blocks', do: m => { m.piston = 1; } },
  ice: { scope: 'room', bad: true, stem: 'Slip', word: 'ice', do: (m, a) => { m.grip *= 0.4 - a * 0.12; } },
  beam: { scope: 'room', bad: true, stem: 'Sweep', word: 'sweeper', do: m => { m.beams += 1; } },
  tide: { scope: 'room', stem: 'Surf', word: 'waves', do: m => { m.tide = 1; m.layout += 1; } },
  loft: { scope: 'room', stem: 'Isle', word: 'islands', do: m => { m.loft = 1; m.layout += 1; } },
  moons: { scope: 'room', stem: 'Beam', word: 'moonlight', do: m => { m.moons += 1; m.layout += 1; } },
  still: { scope: 'room', stem: 'Tick', word: 'time waits', do: m => { m.still = 1; } },
};
export const SCOPES = ['hero', 'gun', 'foe', 'room'];
// A pill's colour is its family. Three of a family transform Ronnie, once per family.
// `hue` ranges stop short of pink, which belongs to danger.
export const FAMILIES = {
  beast: { word: 'BEAST', hue: [10, 32], growths: ['horns', 'tail', 'spines'], do: m => { m.speed *= 1.15; m.melee *= 1.5; m.leech += 2; m.foePoise *= 0.85; } },
  angel: { word: 'ANGEL', hue: [44, 58], growths: ['wings', 'halo', 'crest'], do: m => { m.air += 2; m.grav *= 0.8; m.hp += 40; m.home += 1; } },
  bug: { word: 'BUG', hue: [95, 150], growths: ['arms', 'feelers', 'bulbs'], do: m => { m.pals += 2; m.chain += 0.2; } },
  machine: { word: 'MACHINE', hue: [192, 222], growths: ['shards', 'fins', 'plates'], do: m => { m.split += 1; m.rate *= 1.25; m.bounce += 1; } },
  ghost: { word: 'GHOST', hue: [256, 276], growths: ['wisps', 'eyes', 'shroud'], do: m => { m.dash *= 1.25; m.pierce = 1; m.frost += 1; m.thorns += 1; } },
};
export const FAMILY_SIZE = 3;
// Champions: one trait and one colour each. They drop health.
export const CHAMPIONS = { swift: { hue: 200, speed: 1.4, hp: 1.3 }, brute: { hue: 24, size: 1.35, hp: 2.2 }, hydra: { hue: 125, hp: 1.3, split: true }, bomber: { hue: 266, hp: 1.3, bomb: true } };
