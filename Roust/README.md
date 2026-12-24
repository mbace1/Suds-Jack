# Roust: combat lab

Roust is the shipping name of the game that has been testing as SKLTR. This folder is its first
build step: one room that answers how deep close combat should go. It is a test build, not the game.

**Fixed in every version:** movement, dash, enemies, waves, guns opening enemies, colour.
**What changes:** only the weapon list (`js/content/versions.js`).

| Version | Weapon | Close combat |
|---|---|---|
| Simple | Lance | The dash strikes, and finishes opened enemies |
| Timed | Blade | Swing chains, a shield that throws attacks back, a late dodge that slows time |
| Weapon decides | Lance, blade, plasma | Each weapon sets its own mix |

## Rules that hold
- `js/core/sim.js` owns every rule and knows nothing about drawing. Content is data in `js/content/`.
- Real height everywhere: muzzle, bullets and bodies. A low ring can be jumped.
- Patterns are fired whole. Never delete bullets afterwards to control pressure; change the pattern.
- Every kill goes through `kill()`, so a dash kill counts like any other.
- Pink is danger and nothing else. No weapon, part or world uses it.
- The hero is Ronnie: block body, square ears, x x eyes. Colour is earned, never ambient.
- One `?v=` token per module; bump it everywhere that module is imported when its bytes change.

## Run and check
No build step. Serve the folder and open `index.html`.

    node Roust/tests/lab.mjs            # the rules, and a bot through every version
    node Roust/tests/lab-browser.cjs    # real keys, mouse and touch (needs Playwright)

Results stay on the tester's device. "Copy results" puts them on the clipboard.
The bot numbers show that the versions are fair to each other, not that they are fun.
