---
name: Daily Tetris Agent
description: Improves the Tetris game a little every day on the shared agent/daily branch
on:
  # Once a day at 05:21 Vienna time (cron is in UTC = Vienna minus 1 h in winter).
  schedule:
    - cron: "21 4 * * *"
  workflow_dispatch: # start a run manually: Actions → Daily Tetris Agent → Run workflow

engine: copilot

# Keep each run small: cap the number of agent turns so one run cannot burn
# through the Copilot Free rate limit.
max-turns: 60

permissions:
  contents: read
  pull-requests: read

# Let the agent reach the npm registry so `npm install` / build / tests work.
network:
  allowed:
    - defaults
    - node

# Always continue from the shared branch, so every day builds on the previous day's work.
checkout:
  ref: agent/daily
  fetch-depth: 0 # full history; push-to-pull-request-branch needs it

tools:
  edit:
  bash: true

safe-outputs:
  # Push the day's commits to the long-lived draft PR (branch agent/daily).
  push-to-pull-request-branch:
    target: 16 # the "[agent] Daily Tetris improvements" draft PR
    required-title-prefix: "[agent] "
    required-labels: [agent]
  # Post a short daily report on that PR.
  add-comment:
    target: 16 # same draft PR
---

# Daily Tetris Agent

You improve the browser Tetris game "Vector Blocks" in this repository, a little bit every day.
You are on the shared branch `agent/daily`. It already contains everything you did on previous days.
Each day's result is deployed automatically to GitHub Pages, so every run should leave the game
in a playable state with something new and visible to discover.

## Project

- The game lives in `typescript-tetris-game-1.0.0/` (TypeScript + Vite, no framework).
- `src/game.ts` holds the pure game rules, `src/main.ts` the rendering (HTML canvas), input and game loop,
  `src/style.css` the styling, `index.html` the layout.
- Unit tests (Vitest) are in `src/game.test.ts`. Put testable logic into `game.ts` and test it there.

## Requirements (the roadmap)

Work through these areas over the coming days. Pick what fits best next; vary between areas
so the game improves in different ways.

1. **New gameplay features**
   - A level system with clear goals (e.g. clear N lines to reach the next level) and a visible "Level up!" moment.
   - Combos and back-to-back bonuses with on-screen feedback.
   - Additional game modes, e.g. a 40-line sprint with a timer, or a 2-minute "ultra" score attack.
   - Special blocks or power-ups that appear in higher levels.
2. **Better graphics**
   - Make the blocks look 3D: bevels, highlights and shading, or a subtle perspective/tilt on the board.
   - Particle effects and a short flash when lines are cleared; a screen shake on a tetris (4 lines).
   - Smooth animations (falling, line collapse) and an animated background that changes per level.
   - A theme switcher (e.g. neon, retro, pastel).
3. **Game feel and polish**
   - Sound effects and music with a mute button (generate sounds with the Web Audio API, no external files).
   - A start screen, a high-score table (top 5 in localStorage) and a game-over summary.
   - Good touch controls on mobile.
4. **Anything else** that makes the game more fun — be creative, but keep it a Tetris game.

## Keep your context small (important)

You run on a small model with a limited context window and a tight rate limit. Every token counts.

- Do **not** read whole files you do not need. Use `grep -n` to find the relevant spot, then view only that range.
- Run npm quietly and only look at the end of the output:
  `npm install --silent --no-audit --no-fund`, `npm run build 2>&1 | tail -20`, `npm test 2>&1 | tail -30`.
- Never print `node_modules`, `dist`, lock files, or long logs.
- Plan the feature first, then make a few focused edits. Do not explore the whole codebase.

## Each run

1. Read `AGENT_GOAL.md` in the repository root. It is your memory: what was done, what is in progress,
   and any priorities the human added. Human-added notes always win over the roadmap above.
2. Choose **one** improvement from the roadmap (or finish one that is in progress) that fits in a single run.
3. Implement it in small, clean steps, keeping the existing controls working.
4. Verify inside `typescript-tetris-game-1.0.0/`:
   - `npm install`
   - `npm run build`
   - `npm test`
   Both build and tests must pass. Add unit tests for new game logic.
5. Update `AGENT_GOAL.md`: mark what is done or in progress, and add one line to `## Log`
   with today's date and what changed (as a player would notice it).
6. Push your changes to the pull request branch.
7. Comment on the pull request: what is new today, how to try it in the game, and what you plan next.

## If you cannot make progress

- If build or tests fail and you cannot fix them, do not push. Comment with the error instead.
- If something in `AGENT_GOAL.md` is unclear, do not guess big changes; comment with your question.

## Never

- Never modify anything in `.github/` or the CI configuration.
- Never delete or weaken tests to make them pass.
- Never add external runtime dependencies or assets from the internet; everything must work offline.
