const GAME_WIDTH = 960;
const GAME_HEIGHT = 540;
const ASPECT_RATIO = GAME_WIDTH / GAME_HEIGHT;

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const container = document.getElementById('game-container');

let lastTime = 0;

// Sample entity to verify the game loop and canvas rendering
const player = {
  x: GAME_WIDTH / 2,
  y: GAME_HEIGHT / 2,
  radius: 24,
  vx: 180,
  vy: 140,
  color: '#4fd1c5',
};

/**
 * Resize the canvas to fit the viewport while preserving the 16:9 aspect ratio
 * and accounting for devicePixelRatio for crisp rendering.
 */
function resizeCanvas() {
  const padding = 24;
  const maxWidth = container.clientWidth - padding;
  const maxHeight = container.clientHeight - padding;

  let displayWidth = maxWidth;
  let displayHeight = displayWidth / ASPECT_RATIO;

  if (displayHeight > maxHeight) {
    displayHeight = maxHeight;
    displayWidth = displayHeight * ASPECT_RATIO;
  }

  const dpr = window.devicePixelRatio || 1;

  canvas.style.width = `${Math.floor(displayWidth)}px`;
  canvas.style.height = `${Math.floor(displayHeight)}px`;
  canvas.width = Math.floor(GAME_WIDTH * dpr);
  canvas.height = Math.floor(GAME_HEIGHT * dpr);

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function update(dt) {
  player.x += player.vx * dt;
  player.y += player.vy * dt;

  if (player.x - player.radius < 0) {
    player.x = player.radius;
    player.vx *= -1;
  } else if (player.x + player.radius > GAME_WIDTH) {
    player.x = GAME_WIDTH - player.radius;
    player.vx *= -1;
  }

  if (player.y - player.radius < 0) {
    player.y = player.radius;
    player.vy *= -1;
  } else if (player.y + player.radius > GAME_HEIGHT) {
    player.y = GAME_HEIGHT - player.radius;
    player.vy *= -1;
  }
}

function render() {
  ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  // Subtle background grid
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
  ctx.lineWidth = 1;
  const gridSize = 40;
  for (let x = 0; x <= GAME_WIDTH; x += gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, GAME_HEIGHT);
    ctx.stroke();
  }
  for (let y = 0; y <= GAME_HEIGHT; y += gridSize) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(GAME_WIDTH, y);
    ctx.stroke();
  }

  // Sample bouncing circle
  ctx.beginPath();
  ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
  ctx.fillStyle = player.color;
  ctx.fill();

  // HUD text
  ctx.fillStyle = '#a0aec0';
  ctx.font = '14px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Canvas: ${GAME_WIDTH}x${GAME_HEIGHT}`, 16, 28);
}

function gameLoop(timestamp) {
  const dt = Math.min((timestamp - lastTime) / 1000, 0.1);
  lastTime = timestamp;

  update(dt);
  render();

  requestAnimationFrame(gameLoop);
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();
requestAnimationFrame((timestamp) => {
  lastTime = timestamp;
  requestAnimationFrame(gameLoop);
});
