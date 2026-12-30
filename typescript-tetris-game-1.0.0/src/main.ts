import './style.css';

import {
  COLUMNS, ROWS, SHAPES, collision as collides, createBoard, createPiece, clearLines, dropDistance,
  dropInterval, levelForLines, lineClearScore, mergePiece, rotateWithKicks, shuffledBag,
  type PieceType, type Matrix,
} from './game';

const CELL = 30;

const COLORS: Record<PieceType, [string, string]> = {
  I: ['#39d8ef', '#1199c4'], O: ['#ffd166', '#e89a35'], T: ['#b78aff', '#8053d6'],
  S: ['#63e6a4', '#28aa78'], Z: ['#ff6b85', '#d83c65'], J: ['#5b9cff', '#3864d8'], L: ['#ffad61', '#e5773b'],
};

function requireElement<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`The game UI is incomplete: ${selector} is missing.`);
  return element;
}

function requireContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas rendering is unavailable.');
  return ctx;
}

const gameCanvas = requireElement<HTMLCanvasElement>('#game-canvas');
const holdCanvas = requireElement<HTMLCanvasElement>('#hold-canvas');
const nextCanvas = requireElement<HTMLCanvasElement>('#next-canvas');
const overlay = requireElement<HTMLDivElement>('#overlay');
const overlayKicker = requireElement<HTMLSpanElement>('#overlay-kicker');
const overlayTitle = requireElement<HTMLElement>('#overlay-title');
const overlayCopy = requireElement<HTMLSpanElement>('#overlay-copy');
const overlayButton = requireElement<HTMLButtonElement>('#overlay-button');
const scoreElement = requireElement<HTMLElement>('#score');
const bestElement = requireElement<HTMLElement>('#best');
const levelElement = requireElement<HTMLElement>('#level');
const linesElement = requireElement<HTMLElement>('#lines');
const holdStatus = requireElement<HTMLElement>('#hold-status');

const context = requireContext(gameCanvas);
const holdContext = requireContext(holdCanvas);
const nextContext = requireContext(nextCanvas);

let board = createBoard();
let bag: PieceType[] = [];
let upcoming: PieceType[] = [];
let active = createPiece(drawFromBag());
let held: PieceType | null = null;
let canHold = true;
let score = 0;
let lines = 0;
let level = 1;
let best = readBest();
let combo = 0;
let maxCombo = 0;
let comboTimer = 0;
let paused = false;
let gameOver = false;

let lastLevel = 1;
let levelupTimer = 0; // frames remaining for levelup overlay

let lastDrop = 0;
let animationFrame = 0;

// Screen shake state
let shakeFrames = 0;
let shakeIntensity = 0;

function refillBag(): void {
  bag.push(...shuffledBag());
}

function drawFromBag(): PieceType {
  if (bag.length === 0) refillBag();
  return bag.pop()!;
}

function collision(piece = active, dx = 0, dy = 0, matrix: Matrix = piece.matrix): boolean {
  return collides(board, piece, dx, dy, matrix);
}

function fillUpcoming(): void {
  while (upcoming.length < 6) upcoming.push(drawFromBag());
}

function spawnNext(): void {
  fillUpcoming();
  active = createPiece(upcoming.shift()!);
  fillUpcoming();
  canHold = true;
  holdStatus.textContent = 'SAVE FOR LATER';
  if (collision(active)) finishGame();
}

function rotateActive(): void {
  if (paused || gameOver) return;
  const rotated = rotateWithKicks(board, active);
  if (rotated) active = rotated;
}

function move(dx: number, dy: number): boolean {
  if (paused || gameOver || collision(active, dx, dy)) return false;
  active.x += dx;
  active.y += dy;
  if (dy > 0) score += 1;
  return true;
}

function holdPiece(): void {
  if (paused || gameOver || !canHold) return;
  const currentType = active.type;
  if (held) {
    active = createPiece(held);
    held = currentType;
    if (collision(active)) finishGame();
  } else {
    held = currentType;
    spawnNext();
  }
  canHold = false;
  holdStatus.textContent = 'HOLD USED';
}

function hardDrop(): void {
  if (paused || gameOver) return;
  const distance = dropDistance(board, active);
  active.y += distance;
  score += distance * 2;
  lockPiece();
}

import { nextCombo } from './game';

// Animation state for line clears
let clearingLines: number[] = [];
let clearAnimFrame = 0;
let clearAnimScore = 0;
let clearAnimCombo = 0;
let clearAnimLevel = 0;
let clearAnimPopups: { y: number, score: number }[] = [];

function lockPiece(): void {
  const merged = mergePiece(board, active);
  const result = clearLines(merged);
  if (result.cleared > 0) {
    // Start line clear animation
    clearingLines = [];
    for (let y = 0; y < ROWS; y++) {
      if (merged[y].every(cell => cell !== null)) clearingLines.push(y);
    }
    clearAnimFrame = 0;
    clearAnimScore = lineClearScore(result.cleared, level);
    clearAnimCombo = nextCombo(combo, result.cleared);
    clearAnimLevel = levelForLines(lines + result.cleared);
    clearAnimPopups = clearingLines.map(y => ({ y, score: clearAnimScore }));
    // Don't update board/score/lines yet; wait for animation
  } else {
    // No lines cleared, proceed as normal
    board = result.board;
    const prevCombo = combo;
    combo = nextCombo(combo, result.cleared);
    if (combo > maxCombo) maxCombo = combo;
    if (combo > 1 && result.cleared > 0) {
      if (combo > prevCombo) {
        comboTimer = 60;
      } else {
        comboTimer = Math.max(comboTimer, 40);
      }
    }
    updateStats();
    spawnNext();
  }
}

function finishLineClearAnimation() {
  // Actually clear lines and update stats
  const merged = mergePiece(board, active);
  const result = clearLines(merged);
  board = result.board;
  score += clearAnimScore;
  lines += result.cleared;
  level = clearAnimLevel;

  // LEVEL UP overlay logic
  if (level > lastLevel) {
    showLevelupOverlay(level);
    levelupTimer = 90; // 1.5s at 60fps
    lastLevel = level;
  }

  const prevCombo = combo;
  combo = clearAnimCombo;
  if (combo > maxCombo) maxCombo = combo;
  if (combo > 1 && result.cleared > 0) {
    if (combo > prevCombo) {
      comboTimer = 60;
    } else {
      comboTimer = Math.max(comboTimer, 40);
    }
  }
  // Trigger screen shake: more lines = more shake
  shakeFrames = Math.max(10, result.cleared * 8 + combo * 2);
  shakeIntensity = Math.min(18, 4 + result.cleared * 3 + combo);
  updateStats();
  spawnNext();
  clearingLines = [];
  clearAnimPopups = [];
}



function finishGame(): void {
  gameOver = true;
  best = Math.max(best, score);
  try { localStorage.setItem('vector-blocks-best', String(best)); } catch { /* Storage can be unavailable in private browsing. */ }
  showOverlay('RUN COMPLETE', 'That was a good one.', 'Every great run starts with another.', 'PLAY AGAIN', restart);
  updateStats();
}

function readBest(): number {
  try {
    const saved = Number(localStorage.getItem('vector-blocks-best'));
    return Number.isFinite(saved) ? saved : 0;
  } catch {
    return 0;
  }
}

const comboElement = document.getElementById('combo-indicator');

function updateStats(): void {
  scoreElement.textContent = String(score).padStart(6, '0');
  bestElement.textContent = String(best).padStart(6, '0');
  levelElement.textContent = String(level).padStart(2, '0');
  linesElement.textContent = String(lines).padStart(2, '0');
  if (comboElement) {
    comboElement.textContent = combo > 1 ? `COMBO x${combo}` : '';
    comboElement.className = combo > 1 ? 'combo-active' : '';
  }
  // Keep lastLevel in sync if stats are reset
  lastLevel = level;
}

function showOverlay(kicker: string, title: string, copy: string, buttonText: string, action: () => void): void {
  overlayKicker.textContent = kicker;
  overlayTitle.textContent = title;
  overlayCopy.textContent = copy;
  overlayButton.innerHTML = `${buttonText} <span>→</span>`;
  overlayButton.onclick = action;
  overlay.hidden = false;
}

function togglePause(): void {
  if (gameOver) return;
  paused = !paused;
  if (paused) showOverlay('TAKE A MOMENT', 'Take a breath.', 'Your stack will be right here.', 'RESUME GAME', togglePause);
  else overlay.hidden = true;
  lastDrop = performance.now();
}

function restart(): void {
  board = createBoard();
  bag = [];
  upcoming = [];
  held = null;
  canHold = true;
  score = 0;
  lines = 0;
  level = 1;
  combo = 0;
  maxCombo = 0;
  comboTimer = 0;
  paused = false;
  gameOver = false;
  active = createPiece(drawFromBag());
  fillUpcoming();
  overlay.hidden = true;
  holdStatus.textContent = 'SAVE FOR LATER';
  lastDrop = performance.now();
  updateStats();
}

function paintBlock(ctx: CanvasRenderingContext2D, type: PieceType, x: number, y: number, size: number): void {
  const [light, dark] = COLORS[type];
  const inset = Math.max(1, size * 0.045);
  // Main block gradient
  const gradient = ctx.createLinearGradient(x, y, x + size, y + size);
  gradient.addColorStop(0, light);
  gradient.addColorStop(1, dark);
  ctx.fillStyle = gradient;
  ctx.fillRect(x + inset, y + inset, size - inset * 2, size - inset * 2);

  // Top/left highlight
  ctx.save();
  ctx.globalAlpha = 0.38;
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = Math.max(1.2, size * 0.11);
  ctx.beginPath();
  ctx.moveTo(x + inset * 1.2, y + size - inset * 1.2);
  ctx.lineTo(x + inset * 1.2, y + inset * 1.2);
  ctx.lineTo(x + size - inset * 1.2, y + inset * 1.2);
  ctx.stroke();
  ctx.restore();

  // Bottom/right shadow
  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.strokeStyle = '#000';
  ctx.lineWidth = Math.max(1.2, size * 0.13);
  ctx.beginPath();
  ctx.moveTo(x + size - inset * 1.2, y + inset * 2.2);
  ctx.lineTo(x + size - inset * 1.2, y + size - inset * 1.2);
  ctx.lineTo(x + inset * 1.2, y + size - inset * 1.2);
  ctx.stroke();
  ctx.restore();

  // Inner bevel
  ctx.save();
  ctx.globalAlpha = 0.18;
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = Math.max(1, size * 0.07);
  ctx.strokeRect(x + inset * 2.2, y + inset * 2.2, size - inset * 4.4, size - inset * 4.4);
  ctx.restore();

  // Existing subtle highlight (top)
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.fillRect(x + inset * 2, y + inset * 2, size - inset * 4, Math.max(1, size * 0.08));
  // Existing subtle shadow (bottom)
  ctx.fillStyle = 'rgba(8,12,22,0.16)';
  ctx.fillRect(x + inset * 2, y + size - inset * 3, size - inset * 4, Math.max(1, size * 0.06));
}


function drawBoard(): void {
  // Apply screen shake by translating the context
  if (shakeFrames > 0) {
    const angle = Math.random() * Math.PI * 2;
    const dx = Math.round(Math.cos(angle) * shakeIntensity);
    const dy = Math.round(Math.sin(angle) * shakeIntensity);
    context.save();
    context.translate(dx, dy);
    shakeFrames--;
    if (shakeFrames === 0) shakeIntensity = 0;
  }

  context.clearRect(0, 0, gameCanvas.width, gameCanvas.height);
  context.fillStyle = '#0c101a';
  context.fillRect(0, 0, gameCanvas.width, gameCanvas.height);

  context.strokeStyle = 'rgba(145, 163, 194, 0.075)';
  context.lineWidth = 1;
  for (let x = 0; x <= COLUMNS; x++) {
    context.beginPath(); context.moveTo(x * CELL + 0.5, 0); context.lineTo(x * CELL + 0.5, gameCanvas.height); context.stroke();
  }
  for (let y = 0; y <= ROWS; y++) {
    context.beginPath(); context.moveTo(0, y * CELL + 0.5); context.lineTo(gameCanvas.width, y * CELL + 0.5); context.stroke();
  }

  // If animating line clear, flash/fade the cleared lines
  if (clearingLines.length > 0) {
    board.forEach((row, y) => {
      row.forEach((type, x) => {
        if (type) {
          if (clearingLines.includes(y)) {
            // Animate: flash then fade
            let alpha = 1;
            if (clearAnimFrame < 8) {
              alpha = 0.5 + 0.5 * Math.sin(clearAnimFrame / 2 * Math.PI);
            } else {
              alpha = Math.max(0, 1 - (clearAnimFrame - 8) / 7);
            }
            context.save();
            context.globalAlpha = alpha;
            paintBlock(context, type, x * CELL, y * CELL, CELL);
            context.restore();
          } else {
            paintBlock(context, type, x * CELL, y * CELL, CELL);
          }
        }
      });
    });
  } else {
    board.forEach((row, y) => row.forEach((type, x) => { if (type) paintBlock(context, type, x * CELL, y * CELL, CELL); }));
  }

  if (!gameOver && clearingLines.length === 0) {
    let ghostY = active.y;
    while (!collision(active, 0, ghostY - active.y + 1)) ghostY++;
    active.matrix.forEach((row, y) => row.forEach((value, x) => {
      if (!value || ghostY + y < 0) return;
      const px = (active.x + x) * CELL;
      const py = (ghostY + y) * CELL;
      context.strokeStyle = 'rgba(190, 204, 229, 0.32)';
      context.lineWidth = 1;
      context.strokeRect(px + 3.5, py + 3.5, CELL - 7, CELL - 7);
    }));
    active.matrix.forEach((row, y) => row.forEach((value, x) => {
      if (value) paintBlock(context, active.type, (active.x + x) * CELL, (active.y + y) * CELL, CELL);
    }));
  }

  // Draw floating score popups
  if (clearAnimPopups.length > 0) {
    clearAnimPopups.forEach(({ y, score }) => {
      const progress = clearAnimFrame / 15;
      const popupY = (y + 0.5) * CELL - progress * 32;
      context.save();
      context.globalAlpha = 1 - progress * 0.7;
      context.font = 'bold 24px var(--mono, monospace)';
      context.fillStyle = '#ffe066';
      context.strokeStyle = '#b48aff';
      context.lineWidth = 2;
      context.textAlign = 'center';
      context.strokeText('+' + score, gameCanvas.width / 2, popupY);
      context.fillText('+' + score, gameCanvas.width / 2, popupY);
      context.restore();
    });
  }

  // Restore context if shaken
  if (shakeFrames > 0) {
    context.restore();
  }
}


function drawPreview(ctx: CanvasRenderingContext2D, types: (PieceType | null)[], slots: number): void {
  const width = ctx.canvas.width;
  const height = ctx.canvas.height;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#111622';
  ctx.fillRect(0, 0, width, height);
  const slotHeight = height / slots;

  types.slice(0, slots).forEach((type, index) => {
    if (!type) return;
    const matrix = SHAPES[type];
    const tile = Math.min(20, (width - 28) / Math.max(matrix[0].length, matrix.length));
    const shapeWidth = matrix[0].length * tile;
    const shapeHeight = matrix.length * tile;
    const startX = (width - shapeWidth) / 2;
    const startY = index * slotHeight + (slotHeight - shapeHeight) / 2;
    matrix.forEach((row, y) => row.forEach((value, x) => {
      if (value) paintBlock(ctx, type, startX + x * tile, startY + y * tile, tile);
    }));
    if (index > 0) {
      ctx.strokeStyle = 'rgba(145, 163, 194, 0.09)';
      ctx.beginPath(); ctx.moveTo(14, index * slotHeight); ctx.lineTo(width - 14, index * slotHeight); ctx.stroke();
    }
  });
}

function render(time: number): void {
  if (!paused && !gameOver) {
    // If animating line clear, run animation instead of normal drop
    if (clearingLines.length > 0) {
      clearAnimFrame++;
      if (clearAnimFrame >= 15) {
        finishLineClearAnimation();
        lastDrop = time;
      }
    } else {
      const interval = dropInterval(level);
      if (time - lastDrop >= interval) {
        if (!move(0, 1)) lockPiece();
        lastDrop = time;
      }
    }
  }
  drawBoard();
  drawPreview(holdContext, [held], 1);
  drawPreview(nextContext, upcoming.slice(0, 5), 5);
  // LEVEL UP overlay
  if (levelupTimer > 0) {
    showLevelupOverlay(level);
    levelupTimer--;
  } else {
    hideLevelupOverlay();
  }
  // Combo overlay
  if (comboTimer > 0 && combo > 1) {
    showComboOverlay(combo);
    comboTimer--;
  } else {
    hideComboOverlay();
  }
  animationFrame = requestAnimationFrame(render);
}

function showLevelupOverlay(lvl: number) {
  const overlay = document.getElementById('levelup-overlay');
  if (!overlay) return;
  overlay.textContent = `LEVEL UP!\n${String(lvl).padStart(2, '0')}`;
  overlay.className = 'levelup-overlay levelup-show';
}
function hideLevelupOverlay() {
  const overlay = document.getElementById('levelup-overlay');
  if (!overlay) return;
  overlay.textContent = '';
  overlay.className = 'levelup-overlay';
}

function showComboOverlay(count: number) {
  let overlay = document.getElementById('combo-overlay');
  if (!overlay) return;
  overlay.textContent = `COMBO x${count}!`;
  // Color and shake escalate with combo count
  let colorClass = 'combo-yellow';
  if (count >= 8) colorClass = 'combo-red';
  else if (count >= 5) colorClass = 'combo-orange';
  else colorClass = 'combo-yellow';
  let shakeClass = count >= 5 ? 'combo-shake' : '';
  let growClass = comboTimer === 60 ? 'combo-grow' : '';
  overlay.className = `combo-overlay combo-show ${colorClass} ${shakeClass} ${growClass}`;
  // Shrink/fade as timer runs out
  const scale = 1 + Math.min(count, 10) * 0.08 * (comboTimer / 60);
  overlay.style.transform = `scale(${scale})`;
  overlay.style.opacity = String(0.5 + 0.5 * (comboTimer / 60));
}
function hideComboOverlay() {
  let overlay = document.getElementById('combo-overlay');
  if (!overlay) return;
  overlay.textContent = '';
  overlay.className = 'combo-overlay';
  overlay.style.transform = '';
  overlay.style.opacity = '';
}

function handleKey(event: KeyboardEvent): void {
  const key = event.key.toLowerCase();
  if (['arrowleft', 'arrowright', 'arrowdown', 'arrowup', ' '].includes(key)) event.preventDefault();
  if (key === 'p' || key === 'escape') { togglePause(); return; }
  if (paused || gameOver) {
    if (key === 'enter' && gameOver) restart();
    return;
  }
  switch (key) {
    case 'arrowleft': case 'a': move(-1, 0); break;
    case 'arrowright': case 'd': move(1, 0); break;
    case 'arrowdown': case 's': move(0, 1); break;
    case 'arrowup': case 'x': case 'w': rotateActive(); break;
    case ' ': hardDrop(); break;
    case 'c': case 'shift': holdPiece(); break;
  }
}

window.addEventListener('keydown', handleKey);
document.querySelector('#restart-button')?.addEventListener('click', restart);
document.querySelector('[data-action="left"]')?.addEventListener('click', () => move(-1, 0));
document.querySelector('[data-action="right"]')?.addEventListener('click', () => move(1, 0));
document.querySelector('[data-action="down"]')?.addEventListener('click', () => move(0, 1));
document.querySelector('[data-action="rotate"]')?.addEventListener('click', rotateActive);
document.querySelector('[data-action="drop"]')?.addEventListener('click', hardDrop);
document.querySelector('[data-action="hold"]')?.addEventListener('click', holdPiece);

updateStats();
fillUpcoming();
lastDrop = performance.now();
animationFrame = requestAnimationFrame(render);

window.addEventListener('pagehide', () => cancelAnimationFrame(animationFrame));
