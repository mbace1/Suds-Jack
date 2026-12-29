// THE BLOCK (TURF 2.0). Every fight stands on its own piece of city: the ground,
// two house walls behind it, and the cut edge of the street in front.
//
// The pictures are RENDERS (tools/city/build.py): a 3D street seen by an
// orthographic camera at 45 degrees of yaw and 30 of elevation, which is
// exactly this board's 2:1 grid, so the paving lies under the tiles by
// construction. That tool reads the four numbers below out of this file, and
// writes what it rendered to city.json, which the gate compares with the layout.
export const WALL = 98, DEPTH = 26;        // board units above the back edge, below the front
export const RIM_BACK = 0.62, RIM_FRONT = 0.3;  // tiles of pavement outside the grid

export const blockSrc = id => `art-src/backgrounds/city/${id}.webp`;
// What stands on the pavement behind the grid. Never in front: it would hide
// feet. The renders have a street light burning over each of these.
export function dressing(id, cols, rows) {
  const lamp = (x, y) => ({ x, y, art: 'lamp' });
  return [lamp(Math.round(cols * 0.3) + 0.5, -0.86), lamp(-0.86, Math.round(rows * 0.62) + 0.5), lamp(cols - 0.9, -0.86)];
}
