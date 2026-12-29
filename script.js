const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const hpElement = document.getElementById("hpValue");
const scoreElement = document.getElementById("scoreValue");

// Logical canvas dimensions (matches HTML width/height)
const GAME_WIDTH = canvas.width;
const GAME_HEIGHT = canvas.height;
const TILE_SIZE = 48;

// Game state
const gameState = {
  score: 0,
  hp: 100,
  isRunning: true,
};

// Placeholder player entity
const player = {
  x: GAME_WIDTH / 2 - 16,
  y: GAME_HEIGHT / 2 - 16,
  width: 32,
  height: 32,
  speed: 220, // pixels per second
  color: "#58a6ff",
};

// Track currently pressed keys
const keys = new Set();

function handleKeyDown(event) {
  const key = event.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
    event.preventDefault();
  }
  keys.add(key);
}

function handleKeyUp(event) {
  keys.delete(event.key.toLowerCase());
}

window.addEventListener("keydown", handleKeyDown);
window.addEventListener("keyup", handleKeyUp);

// Update game logic
function update(dt) {
  let moveX = 0;
  let moveY = 0;

  if (keys.has("w") || keys.has("arrowup")) moveY -= 1;
  if (keys.has("s") || keys.has("arrowdown")) moveY += 1;
  if (keys.has("a") || keys.has("arrowleft")) moveX -= 1;
  if (keys.has("d") || keys.has("arrowright")) moveX += 1;

  // Normalize diagonal movement so speed stays consistent
  if (moveX !== 0 && moveY !== 0) {
    const length = Math.hypot(moveX, moveY);
    moveX /= length;
    moveY /= length;
  }

  player.x += moveX * player.speed * dt;
  player.y += moveY * player.speed * dt;

  // Keep player inside the single-screen bounds
  player.x = Math.max(0, Math.min(GAME_WIDTH - player.width, player.x));
  player.y = Math.max(0, Math.min(GAME_HEIGHT - player.height, player.y));
}

// Draw background grid
function drawBackground() {
  ctx.fillStyle = "#1f2a38";
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
  ctx.lineWidth = 1;

  for (let x = 0; x <= GAME_WIDTH; x += TILE_SIZE) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, GAME_HEIGHT);
    ctx.stroke();
  }

  for (let y = 0; y <= GAME_HEIGHT; y += TILE_SIZE) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(GAME_WIDTH, y);
    ctx.stroke();
  }
}

// Draw player placeholder
function drawPlayer() {
  ctx.fillStyle = player.color;
  ctx.fillRect(player.x, player.y, player.width, player.height);

  ctx.strokeStyle = "#d2e8ff";
  ctx.lineWidth = 2;
  ctx.strokeRect(player.x, player.y, player.width, player.height);
}

// Render frame
function render() {
  ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  drawBackground();
  drawPlayer();

  // Sync HUD values
  hpElement.textContent = gameState.hp;
  scoreElement.textContent = gameState.score;
}

// Main game loop using delta time
let lastTime = 0;

function gameLoop(timestamp) {
  if (!lastTime) lastTime = timestamp;
  const dt = Math.min((timestamp - lastTime) / 1000, 0.05);
  lastTime = timestamp;

  if (gameState.isRunning) {
    update(dt);
  }
  render();

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
