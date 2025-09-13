const canvas = document.getElementById("tetris");
const ctx = canvas.getContext("2d");
const ROWS = 20, COLS = 10, BLOCK_SIZE = 30;
ctx.scale(BLOCK_SIZE, BLOCK_SIZE);

// 方塊形狀
const SHAPES = {
  I: [[1,1,1,1]],
  O: [[1,1],[1,1]],
  T: [[0,1,0],[1,1,1]],
  S: [[0,1,1],[1,1,0]],
  Z: [[1,1,0],[0,1,1]],
  J: [[1,0,0],[1,1,1]],
  L: [[0,0,1],[1,1,1]]
};

// 顏色對應
const COLORS = {
  I: "cyan",
  O: "yellow",
  T: "purple",
  S: "green",
  Z: "red",
  J: "blue",
  L: "orange"
};

// 遊戲場地
let arena = Array.from({length: ROWS}, () => Array(COLS).fill(0));

// 繪製單格
function drawCell(x, y, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, 1, 1);
  ctx.strokeStyle = "#111"; // 黑色格線
  ctx.strokeRect(x, y, 1, 1);
}

// 繪製方塊
function drawMatrix(matrix, offset, color) {
  matrix.forEach((row,y)=>{
    row.forEach((val,x)=>{
      if(val){
        drawCell(x+offset.x, y+offset.y, color);
      }
    });
  });
}

// 合併到場地
function merge(arena, player){
  player.matrix.forEach((row,y)=>{
    row.forEach((val,x)=>{
      if(val){
        arena[y+player.pos.y][x+player.pos.x] = player.color;
      }
    });
  });
}

// 碰撞檢查
function collide(arena, player){
  for(let y=0;y<player.matrix.length;y++){
    for(let x=0;x<player.matrix[y].length;x++){
      if(player.matrix[y][x] &&
         (arena[y+player.pos.y] &&
          arena[y+player.pos.y][x+player.pos.x]) !== 0){
        return true;
      }
    }
  }
  return false;
}

// 玩家控制
function playerDrop(){
  player.pos.y++;
  if(collide(arena,player)){
    player.pos.y--;
    merge(arena,player);
    playerReset();
    arenaSweep();
  }
  dropCounter=0;
}

function playerMove(dir){
  player.pos.x += dir;
  if(collide(arena,player)) player.pos.x -= dir;
}

function playerReset(){
  const pieces = "IOTSZJL";
  const type = pieces[Math.floor(Math.random()*pieces.length)];
  player.matrix = SHAPES[type].map(r=>r.slice());
  player.color = COLORS[type]; // 給方塊顏色
  player.pos.y = 0;
  player.pos.x = (COLS/2|0) - (player.matrix[0].length/2|0);
  if(collide(arena,player)){
    arena = Array.from({length: ROWS}, () => Array(COLS).fill(0));
  }
}

function arenaSweep(){
  outer: for(let y=ROWS-1;y>=0;y--){
    for(let x=0;x<COLS;x++){
      if(!arena[y][x]) continue outer;
    }
    arena.splice(y,1);
    arena.unshift(Array(COLS).fill(0));
    y++;
  }
}

function playerRotate(){
  const m = player.matrix;
  const N = m.length;
  const rotated = m.map((row,i)=>row.map((_,j)=>m[N-1-j][i]));
  const old = player.matrix;
  player.matrix = rotated;
  if(collide(arena,player)){
    player.matrix = old;
  }
}

// 繪製場地
function drawArena() {
  arena.forEach((row,y)=>{
    row.forEach((val,x)=>{
      if(val){
        drawCell(x,y,val);
      }
    });
  });
}

let dropCounter = 0, dropInterval = 1000, lastTime=0;
function update(time=0){
  const delta = time-lastTime;
  lastTime=time;
  dropCounter+=delta;
  if(dropCounter>dropInterval) playerDrop();
  ctx.fillStyle = "#000";
  ctx.fillRect(0,0,COLS,ROWS);
  drawArena();
  drawMatrix(player.matrix,player.pos,player.color);
  requestAnimationFrame(update);
}

const player = {pos:{x:0,y:0},matrix:null,color:null};
playerReset();

document.addEventListener("keydown",e=>{
  if(e.key==="ArrowLeft") playerMove(-1);
  else if(e.key==="ArrowRight") playerMove(1);
  else if(e.key==="ArrowDown") playerDrop();
  else if(e.key==="ArrowUp") playerRotate();
});

update();
