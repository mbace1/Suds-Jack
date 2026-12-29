// What a bake was made from, in one number: the same function runs in the baker and in the gate.
// Give it the meshes; it answers with their corners, rounded to a centimetre and mixed together.
module.exports = `meshes => { let h = 2166136261, n = 0; for (const m of meshes) { const P = m.geometry.attributes.position; n += P.count; for (let i = 0; i < P.count; i += 7) for (const v of [P.getX(i), P.getY(i), P.getZ(i)]) h = Math.imul(h ^ Math.round(v * 100), 16777619) >>> 0; } return n + '-' + h.toString(16); }`;
