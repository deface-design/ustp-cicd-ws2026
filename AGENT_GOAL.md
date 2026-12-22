# Agent memory – Daily Tetris Agent

The roadmap (what to build) is in the workflow prompt `.github/workflows/daily-agent.md`.
This file is the agent's memory between runs, and the place for the human to set priorities.

## Human priorities

<!-- These override the roadmap in the workflow prompt. -->

### The vision

Turn this calm Tetris into an arcade game that slowly spirals into insanity.
Day by day it should get louder, faster, stranger and more over the top, until it barely
feels like Tetris anymore, but is still playable and still fun.

### Rules for every run

- Every change must be **obvious within 5 seconds** of opening the game. No subtle polish:
  if a player would not notice it, it does not count.
- One clearly visible feature per run, fully working, with unit tests for new game logic.
- You may freely change the UI: layout, colors, fonts, panels, overlays, screens.
- The game must stay playable: the controls keep working and nothing crashes.
- `npm run build` and `npm test` must pass.

### Escalation path (work roughly in this order, then keep going wilder)

1. **Combos and streaks:** combo counter for consecutive line clears, back-to-back bonus,
   streak multiplier shown big on screen, with a growing combo meter.
2. **Juice:** screen shake, flashes, particle explosions on line clears, big popping
   score numbers, a "COMBO x5!" style announcer text.
3. **Quick time events:** random prompts ("PRESS Q!", "MASH SPACE!", "HOLD DOWN 2s!")
   with a timer bar; success gives a big bonus, failure adds a garbage row or speeds up the game.
4. **Chaos events:** the board rotates, gravity flips, colors invert, pieces grow or shrink,
   a fake "system error" pop-up that is actually a mini-game. A captcha like overlay appears, which has to be solved.
5. **The spiral:** the whole UI gets increasingly unhinged with each level: glitch effects,
   a narrator that comments on your play, the game starting to argue with the player,
   weird new piece shapes, rules that change every level.
6. **Beyond:** keep inventing. Be creative and absurd, but keep it a game you can play.

## TODO
- Fix a bug after the screen shake: The game view after the shake is moved and the screen is cut off.

## Done
- Game speeds up the longer you go. (Finished 2026-12-22)

- Add line clear animations and points pop ups. (Finished 2026-12-19)
- Blocks got a subtle bevel, highlight and shadow (too subtle, see the rules above).

## Done

- Combo system: track and display consecutive line clears, with a big overlay and combo meter. The overlay now grows, shakes, and changes color as your combo increases. It shrinks and fades as the timer runs out, and reappears or grows if you keep the combo going. (Finished 2026-12-17)
- Blocks got a subtle bevel, highlight and shadow (too subtle, see the rules above).

## Log

<!-- The agent adds one line per run: YYYY-MM-DD – what changed -->
2026-12-22 – The game now speeds up the longer you survive! Every 15 seconds, the level increases and the game gets faster, with a big "SPEED UP!" overlay. Try to keep up as it escalates!
2026-12-19 – Line clear animations and big floating score pop-ups! When you clear lines, they flash and the points pop up dramatically. Try clearing multiple lines for a bigger effect.
2026-12-18 – The game now shakes the screen when you clear lines! The more lines or higher your combo, the wilder the shake. Try getting a tetris or a big combo for maximum effect.
2026-12-17 – Combo overlay now escalates: it grows, shakes, and changes color as your combo increases. It shrinks and fades as the timer runs out, and pops back if you keep the combo going. Much more dramatic!
2026-12-16 – Combos are here! Clear lines in a row to build up a combo. A big "COMBO xN!" overlay and a combo meter show your streak.
2026-12-15 – Blocks now have a much stronger 3D look: bevel, highlight, and shadow make them pop.
