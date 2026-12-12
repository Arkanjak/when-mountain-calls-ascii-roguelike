# When the Mountain Calls — The ASCII Roguelike


[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/Arkanjak/when-mountain-calls-ascii-roguelike/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/Arkanjak/when-mountain-calls-ascii-roguelike/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
An original desktop-browser roguelike drawn entirely in coloured ASCII.
One adventurer (`@`) crosses a seeded mountain pass of **nine connected
regions** — Pine Gate up to the Summit — one keyboard turn at a time.

Each seed sets exactly **one quest**: recover the Star Relic `*`, break the
summit curse `&`, or drive out the great beast `B`. A true clue (the raven
feather) points the way. The gear you find opens the danger ahead of it:
crampons for the ice `=`, a climbing rope for the chasm `v` (impassable
without it), a storm lantern for the dark `:`, a salt ward for the curse
`x`. Settle the quest and the pass **changes behind you** — rockfall `R`,
flood `~`, avalanche ice — and you must cross it again to get home to `>`.
Death ends the run; the outcome screen reports seed, turns and quest.

## The ordinary encounter

Every beast telegraphs its next move — **charge, brace, flee or stalk** —
and the panel prices your answers before you commit:

1. **Strike** — solid damage, but you eat a telegraphed charge.
2. **Shove** — push it onto scree `%`, ice `=` or a narrow ledge `/` for
   hazard damage and a stun that cancels its charge.
3. **Brace** — halve the charge, regain stamina.
4. **Throw stone** — safe ranged damage and knockback (stones from scree).
5. **Use gear** — lantern flare blinds, rope snares, ward-pulse shoves,
   crampons kick; what you carry changes how you fight.
6. **Retreat** — give ground; it may follow.

High ground `+` adds strike damage and softens charges. The same wolf is
a different problem on scree, on ice, or above you on a ledge.

## Controls

- Move: arrow keys, WASD, or vi-keys (`hjkl`, diagonals `yubn`)
- Wait / rest: `.` or Space
- Encounter actions: `1`–`6`, or click the choice
- New run: `N` (or the button) · Restart same seed: `R`
- Seed: type one in the header, or open `index.html?seed=42`

The same seed always builds the same pass, quest, gear and beasts.

## Run it

Serve this folder statically and open `game/index.html` — it plays fully
offline, no network requests, no libraries. `node main.ts` hands the entry
in (copies `game/` + `screenshots/` to the output and writes
`dossier.json`).

## Credits

ASCII art drawn in code; no external assets and no libraries. Original
game, written for the make.fun bounty "When the Mountain Calls: The ASCII
Roguelike".
