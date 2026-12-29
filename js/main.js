import { Track } from './track.js';
import { PlayerCar } from './playerCar.js';

const GAME_WIDTH = 960;
const GAME_HEIGHT = 540;
const ASPECT_RATIO = GAME_WIDTH / GAME_HEIGHT;

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const container = document.getElementById('game-container');

const track = new Track(GAME_WIDTH, GAME_HEIGHT);
const playerCar = new PlayerCar(GAME_WIDTH, GAME_HEIGHT, track.getBounds());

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
}

function render() {
  ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  track.render(ctx);
  playerCar.render(ctx);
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
