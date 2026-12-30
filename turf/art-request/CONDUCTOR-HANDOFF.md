# The Conductor — owner-approved hammer art

All seven requested images are completed: approved front/rear identity plus
six four-pose walk, strike and fall sheets. The owner selected the long
double-faced steel railway hammer with wooden shaft and muted red collar in
place of the axe. The existing face, navy conductor uniform and red scarf
are retained.

The standard intake passed all seven images, and the packer generated a
7680 × 832 WebP (15 columns, two directions, 4× cell resolution), with 28
drawn entries and two leaned entries. The 24 unique action drawings are
in `art-src/sprites/cast/drawn/conductor/`; the front/rear plates and
canonical person reference are included. Both walking head tracks are
[28, 28, 28, 28]. The packed art was visually checked.

## Runtime integration (separate from this art order)

The current runtime still casts Conductor as Cleaver. Register
`conductor` in `BODY_SHEETS` and remove its Cleaver entry from
`STAND_INS` in `js/bodies.js`. The current enemy definition also uses
Cleaver's static portrait and sprite and the axe weapon type; align these
with the approved hammer art during integration. Check the boss's
animation, pose scale and weapon behavior in End of the Line before release.

No game code or balance was changed in this art delivery. The unmodified
smoke test stops at the expected exact-set mismatch between the newly
packed heads manifest and the old body registry. With only the body
registry addition/removal applied temporarily in the local test checkout,
214 checks passed; that temporary code change was reverted. Browser
playtesting remains unverified.
