const canvas = document.getElementById('tetris');
const context = canvas.getContext('2d');
context.scale(20, 20);

const holdCanvas = document.getElementById('hold');
const holdCtx = holdCanvas.getContext('2d');
holdCtx.scale(20, 20);

const nextCanvas = document.getElementById('next');
const nextCtx = nextCanvas.getContext('2d');
nextCtx.scale(20, 20);

const scoreElement = document.getElementById('score');
const linesElement = document.getElementById('lines');

const colors = [
  null,
  '#00f0f0', // I
  '#0000f0', // J
  '#f0a000', // L
  '#f0f000', // O
  '#00f000', // S
  '#a000f0', // T
  '#f00000'  // Z
];

function createPiece(type) {
  switch (type) {
    case 'T': return [[0,0,0],[1,1,1],[0,1,0]];
    case 'O': return [[2,2],[2,2]];
    case 'L': return [[0,3,0],[0,3,0],[0,3,3]];
    case 'J': return [[0,4,0],[0,4,0],[4,4,0]];
    case 'I': return [[0,5,0,0],[0,5,0,0],[0,5,0,0],[0,5,0,0]];
    case 'S': return [[0,6,6],[6,6,0],[0,0,0]];
    case 'Z': return [[7,7,0],[0,7,7],[0,0,0]];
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

// 畫格線 (修改處)
function drawGrid(ctx, width, height) {
  ctx.strokeStyle = '#444'; // 加深格線顏色
  ctx.lineWidth = 0.1;      // 加粗格線線條

  for (let x = 0; x < width; x++) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y < height; y++) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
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
  const m = player.matrix;
  const o = player.pos;
  for (let y = 0; y < m.length; ++y) {
    for (let x = 0; x < m[y].length; ++x) {
      if (m[y][x] !== 0 &&
        (arena[y + o.y] &&
         arena[y + o.y][x + o.x]) !== 0) {
        return true;
      }
    }
  }
  return false;
}

function arenaSweep() {
  let clearedLines = 0;
  outer: for (let y = arena.length -1; y >= 0; --y) {
    for (let x = 0; x < arena[y].length; ++x) {
      if (arena[y][x] === 0) {
        continue outer;
      }
    }
    arena.splice(y, 1);
    arena.unshift(new Array(arena[0].length).fill(0));
    clearedLines++;
    ++y;
  }
  if (clearedLines > 0) {
    updateScore(clearedLines);
  }
}

function rotate(matrix, dir) {
  for (let y = 0; y < matrix.length; ++y) {
    for (let x = 0; x < y; ++x) {
      [ matrix[x][y], matrix[y][x] ] = [ matrix[y][x], matrix[x][y] ];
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
  while (!collide(arena, player)) {
    player.pos.y++;
  }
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
    arena.forEach(row => row.fill(0));
    // 遊戲結束，重置分數
    score = 0;
    lines = 0;
    updateUI();
  }
}

// 更新分數與行數 (新增)
let score = 0;
let lines = 0;
const scorePoints = [0, 100, 300, 500, 800]; // 依序為 0, 1, 2, 3, 4 行的分數
function updateScore(clearedLines) {
    lines += clearedLines;
    score += scorePoints[clearedLines];
    updateUI();
}

function updateUI() {
    scoreElement.textContent = score;
    linesElement.textContent = lines;
}

function draw() {
  context.fillStyle = '#000';
  context.fillRect(0, 0, canvas.width, canvas.height);

  drawGrid(context, arena[0].length, arena.length);
  drawMatrix(arena, {x:0, y:0});
  drawMatrix(player.matrix, player.pos);

  holdCtx.fillStyle = '#000';
  holdCtx.fillRect(0, 0, holdCanvas.width, holdCanvas.height);
  drawGrid(holdCtx, 4, 4);
  if (hold) {
    drawMatrix(hold, {x:0.5, y:0.5}, holdCtx);
  }

  nextCtx.fillStyle = '#000';
  nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);
  drawGrid(nextCtx, 4, 4);
  if (nextPiece) {
    drawMatrix(nextPiece, {x:0.5, y:0.5}, nextCtx);
  }
}

function update(time = 0) {
  const deltaTime = time - lastTime;
  lastTime = time;
  dropCounter += deltaTime;
  if (dropCounter > dropInterval) {
    playerDrop();
  }
  draw();
  requestAnimationFrame(update);
}

document.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') playerMove(-1);
  else if (event.key === 'ArrowRight') playerMove(1);
  else if (event.key === 'ArrowDown') playerDrop();
  else if (event.key === 'ArrowUp') playerRotate(1);
  else if (event.key === ' ') { event.preventDefault(); playerHardDrop(); }
  else if (event.key.toLowerCase() === 'c') { event.preventDefault(); playerHold(); }
});

const arena = Array.from({length: 20}, () => new Array(12).fill(0));
const player = { pos: {x:0, y:0}, matrix: null };
let dropCounter = 0;
let dropInterval = 1000;
let lastTime = 0;

playerReset();
updateUI(); // 初始分數顯示
update();