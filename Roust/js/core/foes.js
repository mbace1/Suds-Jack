// Ways to attack that use the land and the air. Each entry may answer:
// move (where to walk), wind (every step while warning), fire (the moment it goes), strike (every step of the attack), threat (is it about to land?).
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const KINDS = {
  // Climbs, marks where you are, in the air too, and drops on it. Down on the ground it can be caught.
  dive: {
    wind(s, e) { if (e.t > 0.22) { const p = s.p; [e.tx, e.tz] = s.lead(e, 0, 0.55); e.ty = p.y; } },
    fire(s, e) { const dx = e.tx - e.x, dz = e.tz - e.z, l = Math.hypot(dx, dz) || 1; e.fx = e.x; e.fz = e.z; e.fy = e.up || 0; e.gx = e.tx + dx / l * 2.5; e.gz = e.tz + dz / l * 2.5; },
    strike(s, e) { const u = clamp(1 - e.t / e.d.attack.strike, 0, 1), p = s.p; e.x = e.fx + (e.gx - e.fx) * u; e.z = e.fz + (e.gz - e.fz) * u; e.up = e.fy + (Math.max(0, e.ty) - e.fy) * Math.min(1, u * 1.3);
      if (!e.hitDone && Math.hypot(p.x - e.x, p.z - e.z) < e.d.r + s.body.r + 0.2 && p.y < e.up + e.d.h && p.y + s.body.h > e.up) { e.hitDone = true; if (s.hitPlayer(e.d.attack.damage, e.x, e.z, e) === 'parried') s.openUp(e); } },
    threat: (s, e, d) => (e.state === 'wind' && e.t < 0.1 && d < 14) || (e.state === 'strike' && d < 6),
  },
  // Lobs shells over any cover, each a little further along the way you are running.
  lob: {
    fire(s, e) { const p = s.p, n = e.d.attack.count || 3; for (let i = 0; i < n; i++) { const lead = 0.25 + i * 0.45, b = { x: p.x + p.vx * lead + (s.rand() - 0.5) * 1.6, z: p.z + p.vz * lead + (s.rand() - 0.5) * 1.6, t: 1.05 + i * 0.24, R: 2.5, damage: e.d.attack.damage, foe: e, from: [e.x, e.y + e.d.h, e.z] }; b.max = b.t; s.pushOut(b, 0.5, 99); s.bombs.push(b); } s.emit('lob'); },
  },
  // Looks for high ground, then for you. Anything solid between you breaks its aim: a block, or the hill itself.
  beam: {
    move(s, e, dt) { const p = s.p; e.look_ = (e.look_ || 0) - dt; if (e.look_ <= 0) { e.look_ = 0.6; let best = -1e9; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, x = e.x + Math.cos(a) * 4, z = e.z + Math.sin(a) * 4, d = Math.hypot(x - p.x, z - p.z); if (Math.hypot(x, z) > s.room.radius - 2) continue; const v = s.ground(x, z) * 1.2 - Math.abs(d - e.d.keep) * 0.5 + s.rand() * 0.6; if (v > best) { best = v; e.wx = Math.cos(a); e.wz = Math.sin(a); } } } return [(e.wx || 0) * e.d.speed, (e.wz || 0) * e.d.speed]; },
    ready: (s, e) => s.sees(e.x, e.y + e.d.h * 0.8, e.z, s.p.x, s.p.y + 1, s.p.z),
    wind(s, e, dt) { const p = s.p; if (e.t > 0.38) { e.aim = [p.x, p.y + s.body.h * 0.5, p.z]; e.blind = KINDS.beam.ready(s, e) ? 0 : (e.blind || 0) + dt; if (e.blind > 0.3) { e.state = 'recover'; e.t = 0.5; e.blind = 0; e.aim = null; } } },
    fire(s, e) { const p = s.p, g = (x, z) => s.ground(x, z), A = [e.x, e.y + e.d.h * 0.8 + g(e.x, e.z), e.z], B = [e.aim[0], e.aim[1] + g(e.aim[0], e.aim[2]), e.aim[2]], l = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]) || 1, u = B.map((v, i) => (v - A[i]) / l); let t = 0.8, hit = false; for (; t < 46; t += 0.3) { const x = A[0] + u[0] * t, y = A[1] + u[1] * t, z = A[2] + u[2] * t, G = g(x, z); if (Math.hypot(x, z) > s.room.radius + 3 || y < G + s.heightAt(x, z)) break; if (!hit && Math.hypot(x - p.x, z - p.z) < s.body.r + 0.3 && y > G + p.y - 0.1 && y < G + p.y + s.body.h + 0.1) hit = true; }
      const E = [A[0] + u[0] * t, 0, A[2] + u[2] * t]; e.beam = { a: [A[0], A[1] - g(A[0], A[2]), A[2]], b: [E[0], A[1] + u[1] * t - g(E[0], E[2]), E[2]], t: 0.3 }; s.emit('beam', { x: e.x, y: e.y, z: e.z }); if (hit && s.hitPlayer(e.d.attack.damage, e.x, e.z, e) === 'parried') s.openUp(e); },
    threat: (s, e) => e.state === 'wind' && e.t < 0.14,
  },
  // Rolls until it runs out, off walls and blocks, faster downhill. Jump it, or let it tire.
  roll: {
    fire(s, e) { const p = s.p, l = Math.hypot(p.x - e.x, p.z - e.z) || 1; e.rx = (p.x - e.x) / l; e.rz = (p.z - e.z) / l; e.went = null; e.hitT = 0; },
    strike(s, e, dt) { const p = s.p, a = e.d.attack; if (e.went && Math.hypot(e.x - e.went[0], e.z - e.went[1]) < e.went[2] * 0.6) { const dx = p.x - e.x, dz = p.z - e.z, l = Math.hypot(dx, dz) || 1, w = (s.rand() - 0.5) * 1.2; e.rx = dx / l - dz / l * w; e.rz = dz / l + dx / l * w; const q = Math.hypot(e.rx, e.rz); e.rx /= q; e.rz /= q; s.emit('bump', { x: e.x, y: 0.5, z: e.z }); }
      { const dx = p.x - e.x, dz = p.z - e.z, l = Math.hypot(dx, dz) || 1; if ((e.rx * dx + e.rz * dz) / l > 0.3) { e.rx += dx / l * dt * 1.6; e.rz += dz / l * dt * 1.6; const q = Math.hypot(e.rx, e.rz); e.rx /= q; e.rz /= q; } } // it leans your way, but cannot turn round
      const down = clamp(s.ground(e.x, e.z) - s.ground(e.x + e.rx, e.z + e.rz), -0.45, 0.8), v = a.speed * (1 + down * 0.8) * Math.min(1, 0.35 + e.t); e.went = [e.x, e.z, v * dt]; e.hitT -= dt;
      if (e.hitT <= 0 && p.y < e.d.h * 0.75 && Math.hypot(p.x - e.x, p.z - e.z) < e.d.r + s.body.r + 0.1) { e.hitT = 0.8; if (s.hitPlayer(a.damage, e.x, e.z, e) === 'parried') s.openUp(e); } return [e.rx * v, e.rz * v]; },
    threat: (s, e, d) => e.state === 'strike' && d < 3.2 && e.rx * (s.p.x - e.x) + e.rz * (s.p.z - e.z) > 0,
  },
};
