# Roust: combat lab

Roust is the shipping name of the game that has been testing as SKLTR. This folder is its first
build step: one room that answers how deep close combat should go. It is a test build, not the game.

**Fixed in every version:** movement, dash, enemies, pills, guns opening enemies.
**What changes:** only the weapon list (`js/content/versions.js`). Runs are endless and random.

| Version | Close combat |
|---|---|
| Lance | The dash strikes, and finishes opened enemies |
| Blade | Swing chains, a shield that throws attacks back, a late dodge that slows time |
| All | Lance, blade and a plasma gun; each weapon sets its own mix |

## Pills
After every wave three generated pills appear, each about something different. Look at one to read it,
walk into it to take it.

- **Scopes:** hero, gun, foe, room. Every third offer has one that touches all four. A "deal" gives
  three good effects for 25 health. A mystery pill hides its effects and is always strong.
- **Effects** live in `js/content/effects.js`: one line each. `js/core/pills.js` mixes, names, colours and
  shapes them. Anything marked `bad` is always paid for with a good effect. `LIMITS` keeps endless stacks playable.
- **Colour is the family.** Every pill grows something on Ronnie; three of a family transform the whole figure.
- Room pills also change the skyline, the shape in the sky and the floor pattern.
- **Champions** are tinted enemies with one trait; they drop health.

Variety follows The Binding of Isaac: effects that combine instead of a list of finished items, looks that
stack on the body, sets of three, coloured enemy variants. Unlike it, a pill says what it does up front.

## The look
Clean white line, black solids, glossy floor. One number, `amp` (0 to 1, from pills and the colour
meter), drives everything else: ink colour, glow, floor rings, sky, echoes, dash width. At 0 the room is
still and white. Add new effects by multiplying by `amp`, never as an always-on layer.

## Rules that hold
- `js/core/sim.js` owns every rule and knows nothing about drawing. Content is data in `js/content/`.
- Real height everywhere: muzzle, bullets and bodies. A low ring can be jumped.
- Patterns are fired whole. Never delete bullets afterwards to control pressure; change the pattern.
- Every kill goes through `kill()`, so a dash kill counts like any other.
- Pink is danger and nothing else, and danger is never echoed or covered by floor paint.
- The hero is Ronnie: block body, square ears, x x eyes. Colour is earned, never ambient.
- On screen: no labels while playing, one word at most when something is new, icons for touch.
- One `?v=` token per module; bump it everywhere that module is imported when its bytes change.

## Run and check
No build step. Serve the folder and open `index.html`.

    node Roust/tests/lab.mjs            # the rules, and a bot through every version
    node Roust/tests/pace.mjs [version] # how long endless runs last
    node Roust/tests/lab-browser.cjs    # real keys, mouse and touch (needs Playwright)

Results stay on the tester's device. "Copy" under Results puts them on the clipboard.
The bot numbers show that the versions are fair to each other, not that they are fun.
