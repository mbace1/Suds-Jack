// What the room DOES about each thing the rules say happened: one place, read
// by the page and by the trailer, so the film is the game.
import { ladder } from './art.js?v=11';
import { BED } from './view.js?v=11';
import { PUSHER } from '../pusher.js?v=11';

const rnd = (a, b) => a + Math.random() * (b - a);
export function react(ev, g, view, play) {
  switch (ev.t) {
    case 'launch': if (g.stage === 'charge') play('launch'); break;
    case 'fire': play('fire', g.balls); break;
    case 'tick': play('tick', ev.v, ev.x); break;
    case 'win': play('win', ev.pay); view.pop(ev.cup); view.catch(ev.x, ev.y); view.hit(0.25); break;
    case 'lost': play('miss'); view.toPot(ev.column, ev.height, ev.from); break;
    case 'charge': play('charge', ev.level); view.hit(0.15); break;
    case 'open':
      view.opening(); view.setLayout(g.L); view.pop2(1); view.hit(1.2); view.confetti(120);
      play('open'); play('nails'); break;
    case 'ball': {
      play('ball', ev.kind, g.mult, g.caught); view.pop(ev.cup);
      const n = Math.min(4, 1 + Math.floor(ev.pay / 5));
      for (let i = 0; i < n; i++) view.toss(ev.x, ev.y - 2, 4, rnd(-9, 9), rnd(4, 20), rnd(14, 30), ev.pay >= 12 ? 'gold' : ev.pay >= 6 ? 'silver' : 'copper', i * 0.04);
      if (ev.kind === 'potti') { view.hit(0.6); view.pop2(0.5); play('win', 9); for (let i = 0; i < 26; i++) view.toss(ev.x, ev.y, 4, rnd(-26, 26), rnd(14, 46), rnd(10, 34), 'ruby', i * 0.015); }
      break;
    }
    case 'start': play('start', ev.mult, ev.up); view.pulse = 1; view.pop(ev.cup); if (ev.up) { view.hit(0.45); view.pop2(0.28); } break;
    case 'collect': {
      play('coin', ev.x);
      const av = g.stage === 'avalanche', n = ev.kind === 'token' ? 0 : av ? 3 : 1, z = BED.Z + PUSHER.D * BED.S + 1;
      for (let i = 0; i < n; i++) view.toss(BED.X + (ev.x + (i ? rnd(-3, 3) : 0)) * BED.S, BED.Y - 0.5, z, rnd(-5, 5), rnd(-2, av ? 34 : 3), rnd(5, av ? 30 : 12), i ? 'gold' : ev.kind, i * 0.05);
      break;
    }
    case 'pour': play('coin', ev.x); break;
    case 'shove': play('shove'); view.hit(0.8); break;
    case 'hang': play('hang'); break;
    case 'notch': play('notch', ev.v); view.wheel.kick(); break;
    case 'brake': play('brake'); view.hit(0.3); break;
    case 'prize':
      if (ev.n > 1) { play('prize', ev.n); play('cheer', 1 + ev.n * 0.4); view.pop2(0.3 + ev.n * 0.14); view.hit(0.3 + ev.n * 0.2); view.confetti(60 * ev.n); for (let i = 0; i < 24 * ev.n; i++) view.toss(rnd(-28, 32), 104, 50, rnd(-14, 14), rnd(-4, 12), rnd(2, 16), i % 6 ? 'gold' : 'ruby', i * 0.012); }
      else { play('skull'); view.hit(0.5); }
      break;
    case 'stage':
      if (ev.stage === 'transform') { view.makeDoors(); play('wake'); }
      if (ev.stage === 'pour') play('cheer', 1.2, 0.08);
      if (ev.stage === 'wheel') { play('wheel'); view.hit(0.6); }
      if (ev.stage === 'avalanche') { play('avalanche'); play('cheer', 3); view.pop2(1); view.hit(1.4); view.confetti(260); }
      if (ev.stage === 'done') { play('final'); view.pop2(0.8); view.hit(0.7); view.confetti(300); }
      break;
  }
}
export { ladder };
