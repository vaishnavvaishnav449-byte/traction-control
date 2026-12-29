import { Track } from './track.js';
import { PlayerCar } from './playerCar.js';
import { ObstacleManager } from './obstacles.js';

const GAME_WIDTH = 960;
const GAME_HEIGHT = 540;
const ASPECT_RATIO = GAME_WIDTH / GAME_HEIGHT;

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const container = document.getElementById('game-container');

const track = new Track(GAME_WIDTH, GAME_HEIGHT);
const playerCar = new PlayerCar(GAME_WIDTH, GAME_HEIGHT, track);
const obstacleManager = new ObstacleManager(GAME_WIDTH, GAME_HEIGHT, track);

const LEVEL_CONFIG = {
  number: 1,
  name: 'TRAINING TRACK',
  enableObstacles: false,
};

let lastTime = 0;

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
  playerCar.update(dt);
  track.scrollSpeed = playerCar.speed;
  track.update(dt);

  if (LEVEL_CONFIG.enableObstacles) {
    obstacleManager.update(dt, track.scrollSpeed);
    const hit = obstacleManager.checkCollision(playerCar);
    if (hit) {
      playerCar.applyObstaclePenalty();
    }
  }
}

function renderHUD() {
  const tcOn = playerCar.tractionMode === 'HIGH';
  const modeLabel = tcOn ? 'HIGH TRACTION (GRIP)' : 'LOW TRACTION (TOP SPEED)';
  const statusText = tcOn ? 'TC: ON' : 'TC: OFF';
  const accentColor = tcOn ? '#4fd1c5' : '#f6ad55';

  ctx.save();

  // HUD background panel
  ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(16, 16, 290, 84, 10);
  ctx.fill();
  ctx.stroke();

  // Traction Control ON/OFF status pill
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.roundRect(28, 28, 76, 24, 6);
  ctx.fill();

  ctx.font = 'bold 13px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#0f172a';
  ctx.fillText(statusText, 40, 45);

  // Toggle hint
  ctx.font = '12px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('Press [T] or [Space] to toggle', 114, 44);

  // Current driving mode
  ctx.font = 'bold 14px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = accentColor;
  ctx.fillText(`MODE: ${modeLabel}`, 28, 70);

  // Current speed (KM/H) + visual speed bar
  const kmh = Math.round(playerCar.speed * 0.35);
  const maxKmh = Math.round(playerCar.tractionPresets.LOW.maxSpeed * 0.35);
  const speedRatio = Math.min(1, Math.max(0, kmh / maxKmh));

  ctx.font = 'bold 14px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText(`SPEED: ${kmh} KM/H`, 28, 90);

  // Speedometer bar
  const barX = 152;
  const barY = 79;
  const barW = 138;
  const barH = 11;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, barH, 4);
  ctx.fill();

  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.roundRect(barX, barY, Math.max(4, barW * speedRatio), barH, 4);
  ctx.fill();

  // Sharp turn warning banner
  const turnWarning = track.getUpcomingTurn(playerCar.y);
  if (turnWarning) {
    ctx.fillStyle = tcOn ? 'rgba(79, 209, 197, 0.9)' : 'rgba(229, 62, 62, 0.92)';
    ctx.beginPath();
    ctx.roundRect(GAME_WIDTH / 2 - 140, 16, 280, 36, 8);
    ctx.fill();

    ctx.font = 'bold 14px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    const hint = tcOn ? turnWarning : `${turnWarning} — ENABLE TC!`;
    ctx.fillText(hint, GAME_WIDTH / 2, 39);
    ctx.textAlign = 'left';
  }

  // Collision / off-road penalty indicator
  if (playerCar.hitTimer > 0) {
    ctx.font = 'bold 14px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = '#fc8181';
    ctx.fillText('COLLISION! SPEED PENALTY', 28, 122);
  } else if (playerCar.offRoad) {
    ctx.font = 'bold 13px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = '#f6ad55';
    ctx.fillText('BOUNDARY SCRAPE! -SPEED', 28, 122);
  }

  // Level badge (top-right)
  ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
  ctx.beginPath();
  ctx.roundRect(GAME_WIDTH - 226, 16, 210, 36, 8);
  ctx.fill();

  ctx.font = 'bold 13px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#e2e8f0';
  ctx.textAlign = 'right';
  ctx.fillText(`LEVEL ${LEVEL_CONFIG.number}: ${LEVEL_CONFIG.name}`, GAME_WIDTH - 28, 39);
  ctx.textAlign = 'left';

  // Simple on-screen driving tip
  ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
  ctx.beginPath();
  ctx.roundRect(GAME_WIDTH - 296, 60, 280, 56, 8);
  ctx.fill();

  ctx.font = 'bold 12px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#4fd1c5';
  ctx.fillText('TC: ON (High)  -> Best for sharp turns', GAME_WIDTH - 284, 82);
  ctx.fillStyle = '#f6ad55';
  ctx.fillText('TC: OFF (Low) -> Best for straight speed', GAME_WIDTH - 284, 102);

  ctx.restore();
}

function render() {
  ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  track.render(ctx);
  if (LEVEL_CONFIG.enableObstacles) {
    obstacleManager.render(ctx);
  }
  playerCar.render(ctx);
  renderHUD();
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
