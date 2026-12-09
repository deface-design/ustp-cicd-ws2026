# USTP CI/CD Tetris

[![Build](https://github.com/deface-design/ustp-cicd-ws2026/actions/workflows/build.yml/badge.svg?branch=main&event=push)](https://github.com/deface-design/ustp-cicd-ws2026/actions/workflows/build.yml?query=branch%3Amain+event%3Apush)
[![Publish](https://github.com/deface-design/ustp-cicd-ws2026/actions/workflows/publish.yml/badge.svg)](https://github.com/deface-design/ustp-cicd-ws2026/actions/workflows/publish.yml)
[![Release](https://github.com/deface-design/ustp-cicd-ws2026/actions/workflows/release.yml/badge.svg)](https://github.com/deface-design/ustp-cicd-ws2026/actions/workflows/release.yml)
[![Coverage](https://img.shields.io/endpoint?url=https%3A%2F%2Fdeface-design.github.io%2Fustp-cicd-ws2026%2Fcoverage-badge.json)](https://github.com/deface-design/ustp-cicd-ws2026/actions/workflows/publish.yml)

A browser-playable Tetris game ("Vector Blocks") built with TypeScript and Vite, used to practice CI/CD with GitHub Actions in the USTP course (WS 2026).

**▶ Play it on GitHub Pages: <https://deface-design.github.io/ustp-cicd-ws2026/>**

## Repository structure

| Path | Content |
| --- | --- |
| `typescript-tetris-game-1.0.0/` | The game (TypeScript + Vite) |
| `typescript-tetris-game-1.0.0/src/game.ts` | Pure game rules (collision, rotation, line clears, scoring) |
| `typescript-tetris-game-1.0.0/src/game.test.ts` | Unit tests (Vitest) |
| `typescript-tetris-game-1.0.0/src/main.ts` | Rendering, input and game loop |
| `.github/workflows/` | CI/CD workflows (see below) |

## Developer instructions

### Prerequisites

- [Node.js](https://nodejs.org/) 22 (or newer) with npm
- Git

All commands are run inside the app folder:

```sh
git clone https://github.com/deface-design/ustp-cicd-ws2026.git
cd ustp-cicd-ws2026/typescript-tetris-game-1.0.0
npm install
```

### Run the game locally

```sh
npm run dev
```

Vite prints a local URL (usually <http://localhost:5173>) where you can play. Changes reload automatically.

### Build

```sh
npm run build
```

Type-checks the code (`tsc`) and writes the production build to `dist/`. To try the build:

```sh
npm run preview
```

> Opening `dist/index.html` directly from the file system does not work (browsers block module scripts on `file://`). Use `npm run preview` or any static web server.

### Test

```sh
npm test            # run the unit tests once
npm run coverage    # run the tests and measure code coverage
```

- Test results (JUnit XML) are written to `test-results/junit.xml`.
- The coverage report is written to `coverage/` — open `coverage/index.html` for the HTML version.

## CI/CD workflows

| Workflow | Trigger | What it does |
| --- | --- | --- |
| **Build** (`build.yml`) | Pull requests and pushes to `main` | Builds and tests on `ubuntu-latest` and `windows-latest`, measures coverage, uploads the web app, test results and coverage report as artifacts. Required check for merging into `main`. |
| **Publish** (`publish.yml`) | Manual (*Actions → Publish → Run workflow*) | Reuses the Build workflow, then deploys the built web app to GitHub Pages. |
| **Release** (`release.yml`) | Pushing a tag `vX.X.X` | Reuses the Build workflow, then creates a GitHub release "USTP CI/CD Tetris vX.X.X" with the zipped web app and generated release notes. |

Dependencies are kept up to date by Dependabot (weekly, one grouped PR).

### Creating a release

```sh
git checkout main
git pull
git tag v1.2.3
git push origin v1.2.3
```

## How to play

| Action | Keys |
| --- | --- |
| Move | ← / → (or A / D) |
| Soft drop | ↓ (or S) |
| Rotate | ↑ / X (or W) |
| Hard drop | Space |
| Hold piece | C (or Shift) |
| Pause / resume | P (or Escape) |
| Restart after game over | Enter |
