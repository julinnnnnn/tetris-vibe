// **關鍵修改**：將基礎方塊尺寸調整為 24
const BLOCK_SIZE = 24;

const canvas = document.getElementById('tetris');
const context = canvas.getContext('2d');
context.scale(BLOCK_SIZE, BLOCK_SIZE);

const holdCanvas = document.getElementById('hold');
const holdCtx = holdCanvas.getContext('2d');
holdCtx.scale(BLOCK_SIZE, BLOCK_SIZE);

const nextCanvas = document.getElementById('next');
const nextCtx = nextCanvas.getContext('2d');
nextCtx.scale(BLOCK_SIZE, BLOCK_SIZE);

const scoreElement = document.getElementById('score');
const linesElement = document.getElementById('lines');

const gameOverModal = document.getElementById('game-over-modal');
const finalScoreElement = document.getElementById('final-score');
const playAgainBtn = document.getElementById('play-again-btn');

const colors = [
  null, '#00f0f0', '#0000f0', '#f0a000', '#f0f0f0', // O 方塊改為白色，更亮眼
  '#00f000', '#a000f0', '#f00000'
];

let isGameOver = false;

function createPiece(type) {
  switch (type) {
    case 'T': return [[0,0,0],[6,6,6],[0,6,0]]; // T
    case 'O': return [[4,4],[4,4]];             // O
    case 'L': return [[0,3,0],[0,3,0],[0,3,3]]; // L
    case 'J': return [[0,2,0],[0,2,0],[2,2,0]]; // J
    case 'I': return [[0,1,0,0],[0,1,0,0],[0,1,0,0],[0,1,0,0]]; // I
    case 'S': return [[0,5,5],[5,5,0],[0,0,0]]; // S
    case 'Z': return [[7,7,0],[0,7,7],[0,0,0]]; // Z
  }
}

function drawMatrix(matrix, offset, ctx = context) {
  matrix.forEach((row, y) => {
    row.forEach((value, x) => {
      if (value !== 0) {
        ctx.fillStyle = colors[value];
        ctx.fillRect(x + offset.x, y + offset.y, 1, 1);
      }
    });
  });
}

function drawGrid(ctx, width, height) {
  ctx.strokeStyle = '#444';
  ctx.lineWidth = 0.08; // 稍微調細格線
  for (let x = 0; x < width; x++) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke();
  }
  for (let y = 0; y < height; y++) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
  }
}

function merge(arena, player) {
  player.matrix.forEach((row, y) => {
    row.forEach((value, x) => {
      if (value !== 0) {
        arena[y + player.pos.y][x + player.pos.x] = value;
      }
    });
  });
}

function collide(arena, player) {
  const [m, o] = [player.matrix, player.pos];
  for (let y = 0; y < m.length; ++y) {
    for (let x = 0; x < m[y].length; ++x) {
      if (m[y][x] !== 0 && (arena[y + o.y] && arena[y + o.y][x + o.x]) !== 0) {
        return true;
      }
    }
  }
  return false;
}

function arenaSweep() {
  let clearedLines = 0;
  outer: for (let y = arena.length - 1; y >= 0; --y) {
    for (let x = 0; x < arena[y].length; ++x) {
      if (arena[y][x] === 0) continue outer;
    }
    arena.splice(y, 1);
    arena.unshift(new Array(arena[0].length).fill(0));
    clearedLines++;
    ++y;
  }
  if (clearedLines > 0) updateScore(clearedLines);
}

function rotate(matrix, dir) {
  for (let y = 0; y < matrix.length; ++y) {
    for (let x = 0; x < y; ++x) {
      [matrix[x][y], matrix[y][x]] = [matrix[y][x], matrix[x][y]];
    }
  }
  if (dir > 0) matrix.forEach(row => row.reverse());
  else matrix.reverse();
}

function playerDrop() {
  player.pos.y++;
  if (collide(arena, player)) {
    player.pos.y--;
    merge(arena, player);
    playerReset();
    arenaSweep();
  }
  dropCounter = 0;
}

function playerMove(dir) {
  player.pos.x += dir;
  if (collide(arena, player)) player.pos.x -= dir;
}

function playerRotate(dir) {
  const pos = player.pos.x;
  let offset = 1;
  rotate(player.matrix, dir);
  while (collide(arena, player)) {
    player.pos.x += offset;
    offset = -(offset + (offset > 0 ? 1 : -1));
    if (offset > player.matrix[0].length) {
      rotate(player.matrix, -dir);
      player.pos.x = pos;
      return;
    }
  }
}

function playerHardDrop() {
  while (!collide(arena, player)) player.pos.y++;
  player.pos.y--;
  merge(arena, player);
  playerReset();
  arenaSweep();
  dropCounter = 0;
}

let hold = null;
let holdUsed = false;
function playerHold() {
  if (holdUsed) return;
  if (hold === null) {
    hold = player.matrix;
    playerReset();
  } else {
    [player.matrix, hold] = [hold, player.matrix];
    player.pos.y = 0;
    player.pos.x = (arena[0].length / 2 | 0) - (player.matrix[0].length / 2 | 0);
  }
  holdUsed = true;
}

const pieces = 'TJLOSZI';
let nextPiece = createPiece(pieces[pieces.length * Math.random() | 0]);

function playerReset() {
  player.matrix = nextPiece;
  nextPiece = createPiece(pieces[pieces.length * Math.random() | 0]);
  player.pos.y = 0;
  player.pos.x = (arena[0].length / 2 | 0) - (player.matrix[0].length / 2 | 0);
  holdUsed = false;
  
  if (collide(arena, player)) {
    isGameOver = true;
    finalScoreElement.textContent = score;
    gameOverModal.classList.add('visible');
  }
}

let score = 0;
let lines = 0;
let level = 0;
const scorePoints = [0, 100, 300, 500, 800];

function updateScore(clearedLines) {
    lines += clearedLines;
    score += scorePoints[clearedLines] * (level + 1);
    const newLevel = Math.floor(lines / 10);
    if (newLevel > level) {
      level = newLevel;
      dropInterval *= 0.85;
    }
    updateUI();
}

function updateUI() {
    scoreElement.textContent = score;
    linesElement.textContent = lines;
}

function draw() {
  context.fillStyle = 'rgba(0,0,0,0.5)';
  context.fillRect(0, 0, canvas.width, canvas.height);
  drawGrid(context, arena[0].length, arena.length);
  drawMatrix(arena, {x:0, y:0});
  drawMatrix(player.matrix, player.pos);
  
  holdCtx.fillStyle = 'rgba(0,0,0,0.3)';
  holdCtx.fillRect(0, 0, holdCanvas.width, holdCanvas.height);
  drawGrid(holdCtx, 4, 4);
  if (hold) {
      const offsetX = (4 - hold[0].length) / 2;
      const offsetY = (4 - hold.length) / 2;
      drawMatrix(hold, {x: offsetX, y: offsetY}, holdCtx);
  }

  nextCtx.fillStyle = 'rgba(0,0,0,0.3)';
  nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);
  drawGrid(nextCtx, 4, 4);
  if (nextPiece) {
      const offsetX = (4 - nextPiece[0].length) / 2;
      const offsetY = (4 - nextPiece.length) / 2;
      drawMatrix(nextPiece, {x: offsetX, y: offsetY}, nextCtx);
  }
}

let animationFrameId;
function update(time = 0) {
  if (!isGameOver) {
    const deltaTime = time - lastTime;
    lastTime = time;
    dropCounter += deltaTime;
    if (dropCounter > dropInterval) playerDrop();
  }
  draw();
  animationFrameId = requestAnimationFrame(update);
}

function restartGame() {
  if (animationFrameId) cancelAnimationFrame(animationFrameId);
  isGameOver = false;
  gameOverModal.classList.remove('visible');
  arena.forEach(row => row.fill(0));
  score = 0; lines = 0; level = 0;
  dropInterval = 1000;
  updateUI();
  playerReset();
  lastTime = performance.now();
  update();
}

document.addEventListener('keydown', event => {
  if (isGameOver) return;
  if (event.key === 'ArrowLeft') playerMove(-1);
  else if (event.key === 'ArrowRight') playerMove(1);
  else if (event.key === 'ArrowDown') playerDrop();
  else if (event.key === 'ArrowUp') playerRotate(1);
  else if (event.key === ' ') { event.preventDefault(); playerHardDrop(); }
  else if (event.key.toLowerCase() === 'c') { event.preventDefault(); playerHold(); }
});

playAgainBtn.addEventListener('click', restartGame);

const ARENA_WIDTH = 12;
const ARENA_HEIGHT = 20;

const arena = Array.from({length: ARENA_HEIGHT}, () => new Array(ARENA_WIDTH).fill(0));
const player = { pos: {x:0, y:0}, matrix: null };
let dropCounter = 0;
let dropInterval = 1000;
let lastTime = 0;

playerReset();
updateUI();
update();