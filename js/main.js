import { Track } from './track.js';
import { PlayerCar } from './playerCar.js';
import { ObstacleManager } from './obstacles.js';

const GAME_WIDTH = 960;
const GAME_HEIGHT = 540;
const ASPECT_RATIO = GAME_WIDTH / GAME_HEIGHT;

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const container = document.getElementById('game-container');
const touchControls = document.getElementById('touch-controls');
const touchAction = document.getElementById('touch-action');

const track = new Track(GAME_WIDTH, GAME_HEIGHT);
const playerCar = new PlayerCar(GAME_WIDTH, GAME_HEIGHT, track);
const obstacleManager = new ObstacleManager(GAME_WIDTH, GAME_HEIGHT, track);

const LEVELS = {
  1: {
    number: 1,
    name: 'TRAINING TRACK',
    enableObstacles: false,
    timeLimit: null,
    collisionLimit: null,
    finishDistance: 3200,
  },
  2: {
    number: 2,
    name: 'SWITCHBACK SPRINT',
    enableObstacles: true,
    timeLimit: 22,
    collisionLimit: 3,
    finishDistance: 4500,
  },
  3: {
    number: 3,
    name: 'APEX ASSAULT',
    enableObstacles: true,
    timeLimit: 32,
    collisionLimit: 2,
    finishDistance: 6500,
  },
};

const GAME_STATES = {
  START: 'START',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  LEVEL_COMPLETE: 'LEVEL_COMPLETE',
  GAME_OVER: 'GAME_OVER',
};

let LEVEL_CONFIG = LEVELS[1];
let gameState = GAME_STATES.START;

const objective = {
  usedHigh: false,
  usedLow: false,
  finished: false,
  failed: false,
  timeRemaining: null,
  failReason: '',
};

const scoreState = {
  score: 0,
  inTurn: false,
  turnClean: true,
};

function loadLevel(levelNumber, nextState = GAME_STATES.PLAYING) {
  LEVEL_CONFIG = LEVELS[levelNumber] || LEVELS[1];
  track.setLevel(LEVEL_CONFIG.number);
  obstacleManager.reset();
  playerCar.reset();
  objective.usedHigh = false;
  objective.usedLow = false;
  objective.finished = false;
  objective.failed = false;
  objective.timeRemaining = LEVEL_CONFIG.timeLimit;
  objective.failReason = '';
  scoreState.score = 0;
  scoreState.inTurn = false;
  scoreState.turnClean = true;
  gameState = nextState;
}

window.addEventListener('keydown', (e) => {
  if (gameState === GAME_STATES.START) {
    if (e.key === '1') loadLevel(1, GAME_STATES.PLAYING);
    if (e.key === '2') loadLevel(2, GAME_STATES.PLAYING);
    if (e.key === '3') loadLevel(3, GAME_STATES.PLAYING);
    if (e.key === 'Enter' || e.key === ' ') loadLevel(LEVEL_CONFIG.number, GAME_STATES.PLAYING);
    return;
  }

  if ((e.key === 'p' || e.key === 'P' || e.key === 'Escape') && !e.repeat) {
    if (gameState === GAME_STATES.PLAYING) {
      gameState = GAME_STATES.PAUSED;
    } else if (gameState === GAME_STATES.PAUSED) {
      gameState = GAME_STATES.PLAYING;
    }
    return;
  }

  if ((e.key === 'm' || e.key === 'M') && !e.repeat) {
    loadLevel(LEVEL_CONFIG.number, GAME_STATES.START);
    return;
  }

  if ((e.key === 't' || e.key === 'T' || e.key === ' ') && !e.repeat && gameState === GAME_STATES.PLAYING) {
    playerCar.toggleTraction();
    return;
  }

  if (e.key === '1') loadLevel(1, GAME_STATES.PLAYING);
  if (e.key === '2') loadLevel(2, GAME_STATES.PLAYING);
  if (e.key === '3') loadLevel(3, GAME_STATES.PLAYING);
  if ((e.key === 'r' || e.key === 'R') && !e.repeat) {
    loadLevel(LEVEL_CONFIG.number, GAME_STATES.PLAYING);
  }
  if ((e.key === 'n' || e.key === 'N' || e.key === 'Enter') && gameState === GAME_STATES.LEVEL_COMPLETE && LEVEL_CONFIG.number === 1) {
    loadLevel(2, GAME_STATES.PLAYING);
  }
  if ((e.key === 'n' || e.key === 'N' || e.key === 'Enter') && gameState === GAME_STATES.LEVEL_COMPLETE && LEVEL_CONFIG.number === 2) {
    loadLevel(3, GAME_STATES.PLAYING);
  }
});

window.addEventListener('blur', () => {
  if (gameState === GAME_STATES.PLAYING) {
    gameState = GAME_STATES.PAUSED;
  }
});

function setTouchControl(control, active) {
  if (control === 'left' || control === 'right' || control === 'up' || control === 'down') {
    playerCar.keys[control] = active;
  }
}

for (const button of document.querySelectorAll('[data-control]')) {
  const control = button.dataset.control;

  button.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    button.setPointerCapture(e.pointerId);

    if (control === 'traction') {
      if (gameState === GAME_STATES.PLAYING) playerCar.toggleTraction();
      return;
    }
    if (control === 'pause') {
      if (gameState === GAME_STATES.PLAYING) gameState = GAME_STATES.PAUSED;
      else if (gameState === GAME_STATES.PAUSED) gameState = GAME_STATES.PLAYING;
      return;
    }

    if (gameState === GAME_STATES.PLAYING) {
      setTouchControl(control, true);
      button.classList.add('is-held');
    }
  });

  const release = () => {
    setTouchControl(control, false);
    button.classList.remove('is-held');
  };
  button.addEventListener('pointerup', release);
  button.addEventListener('pointercancel', release);
  button.addEventListener('lostpointercapture', release);
  button.addEventListener('contextmenu', (e) => e.preventDefault());
}

touchAction.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (gameState === GAME_STATES.START) {
    loadLevel(LEVEL_CONFIG.number, GAME_STATES.PLAYING);
  } else if (gameState === GAME_STATES.PAUSED) {
    gameState = GAME_STATES.PLAYING;
  } else if (gameState === GAME_STATES.LEVEL_COMPLETE) {
    const nextLevel = LEVEL_CONFIG.number === 1 ? 2 : LEVEL_CONFIG.number === 2 ? 3 : 3;
    loadLevel(nextLevel, GAME_STATES.PLAYING);
  } else if (gameState === GAME_STATES.GAME_OVER) {
    loadLevel(LEVEL_CONFIG.number, GAME_STATES.PLAYING);
  }
});

function syncTouchUI() {
  touchControls.classList.toggle('is-playing', gameState === GAME_STATES.PLAYING);
  const actionVisible =
    gameState === GAME_STATES.START ||
    gameState === GAME_STATES.PAUSED ||
    gameState === GAME_STATES.LEVEL_COMPLETE ||
    gameState === GAME_STATES.GAME_OVER;
  touchAction.classList.toggle('is-visible', actionVisible);

  if (gameState === GAME_STATES.START) touchAction.textContent = 'START';
  else if (gameState === GAME_STATES.PAUSED) touchAction.textContent = 'RESUME';
  else if (gameState === GAME_STATES.LEVEL_COMPLETE) {
    touchAction.textContent = LEVEL_CONFIG.number < 3 ? 'NEXT LEVEL' : 'RESTART';
  } else if (gameState === GAME_STATES.GAME_OVER) touchAction.textContent = 'RESTART';
}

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
  if (gameState !== GAME_STATES.PLAYING) return;

  playerCar.update(dt);
  track.scrollSpeed = playerCar.speed;
  track.update(dt);

  // Countdown timer for timed levels
  if (objective.timeRemaining !== null) {
    objective.timeRemaining = Math.max(0, objective.timeRemaining - dt);
    if (objective.timeRemaining <= 0) {
      objective.failed = true;
      objective.failReason = 'TIME EXPIRED!';
      gameState = GAME_STATES.GAME_OVER;
      return;
    }
  }

  // Track traction mode usage for Level 1 objective
  if (playerCar.tractionMode === 'HIGH') objective.usedHigh = true;
  if (playerCar.tractionMode === 'LOW') objective.usedLow = true;

  // Driving performance score (earned while on-road; 1.5x bonus on straights in LOW traction)
  const onTurn = track.isTurnAt(playerCar.y);
  if (!playerCar.offRoad && playerCar.hitTimer <= 0) {
    const modeMultiplier = !onTurn && playerCar.tractionMode === 'LOW' ? 1.5 : 1;
    scoreState.score += (playerCar.speed / 100) * 12 * modeMultiplier * dt;
  }

  // Successful turn bonus
  if (onTurn) {
    if (!scoreState.inTurn) {
      scoreState.inTurn = true;
      scoreState.turnClean = true;
    }
    if (playerCar.offRoad || playerCar.hitTimer > 0) {
      scoreState.turnClean = false;
    }
  } else if (scoreState.inTurn) {
    if (scoreState.turnClean) {
      scoreState.score += 150;
    }
    scoreState.inTurn = false;
  }

  // Check finish line
  const level1ObjectivesMet = LEVEL_CONFIG.number !== 1 || (objective.usedHigh && objective.usedLow);
  if (track.scrollDistance >= LEVEL_CONFIG.finishDistance && level1ObjectivesMet) {
    objective.finished = true;
    scoreState.score += 1000;
    gameState = GAME_STATES.LEVEL_COMPLETE;
  }

  if (LEVEL_CONFIG.enableObstacles) {
    obstacleManager.update(dt, track.scrollSpeed);
    if (playerCar.hitTimer <= 0) {
      const hit = obstacleManager.checkCollision(playerCar);
      if (hit) {
        playerCar.applyObstaclePenalty();
        scoreState.score = Math.max(0, scoreState.score - 250);
        if (LEVEL_CONFIG.collisionLimit !== null && playerCar.collisions >= LEVEL_CONFIG.collisionLimit) {
          objective.failed = true;
          objective.failReason = 'COLLISION LIMIT REACHED!';
          gameState = GAME_STATES.GAME_OVER;
        }
      }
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
    const hint = tcOn ? turnWarning : `${turnWarning} — SWITCH TO HIGH TC!`;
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

  // Level & Score badge (top-right)
  ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
  ctx.beginPath();
  ctx.roundRect(GAME_WIDTH - 246, 16, 230, 56, 8);
  ctx.fill();

  ctx.font = 'bold 13px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#e2e8f0';
  ctx.textAlign = 'right';
  ctx.fillText(`LEVEL ${LEVEL_CONFIG.number}: ${LEVEL_CONFIG.name}`, GAME_WIDTH - 28, 37);

  ctx.font = 'bold 15px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText(`SCORE: ${Math.floor(scoreState.score)}`, GAME_WIDTH - 28, 60);

  if (objective.timeRemaining !== null) {
    ctx.textAlign = 'left';
    ctx.fillStyle = objective.timeRemaining < 6 ? '#fc8181' : '#e2e8f0';
    ctx.fillText(`TIME: ${objective.timeRemaining.toFixed(1)}s`, GAME_WIDTH - 234, 60);
  }
  ctx.textAlign = 'left';

  // Simple on-screen driving tip
  ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
  ctx.beginPath();
  ctx.roundRect(GAME_WIDTH - 296, 80, 280, 56, 8);
  ctx.fill();

  ctx.font = 'bold 12px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#4fd1c5';
  ctx.fillText('TC: ON (High)  -> Best for sharp turns', GAME_WIDTH - 284, 102);
  ctx.fillStyle = '#f6ad55';
  ctx.fillText('TC: OFF (Low) -> Best for straight speed', GAME_WIDTH - 284, 122);

  // Level Objective Checklist (bottom-left)
  ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
  ctx.beginPath();
  ctx.roundRect(16, GAME_HEIGHT - 96, 260, 80, 8);
  ctx.fill();

  ctx.font = 'bold 12px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText(`OBJECTIVE: COMPLETE LEVEL ${LEVEL_CONFIG.number}`, 28, GAME_HEIGHT - 74);

  const distLeft = Math.max(0, Math.round((LEVEL_CONFIG.finishDistance - track.scrollDistance) / 10));
  if (LEVEL_CONFIG.number === 1) {
    ctx.fillStyle = objective.usedHigh ? '#4fd1c5' : '#94a3b8';
    ctx.fillText(`${objective.usedHigh ? '[x]' : '[ ]'} Use High Traction (TC: ON)`, 28, GAME_HEIGHT - 54);

    ctx.fillStyle = objective.usedLow ? '#4fd1c5' : '#94a3b8';
    ctx.fillText(`${objective.usedLow ? '[x]' : '[ ]'} Use Low Traction (TC: OFF)`, 28, GAME_HEIGHT - 36);

    ctx.fillStyle = objective.finished ? '#4fd1c5' : '#e2e8f0';
    ctx.fillText(`${objective.finished ? '[x]' : '[ ]'} Reach Finish Line (${distLeft}m)`, 28, GAME_HEIGHT - 18);
  } else if (LEVEL_CONFIG.number === 2) {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(`3-hit limit & beat ${LEVEL_CONFIG.timeLimit}s`, 28, GAME_HEIGHT - 54);

    ctx.fillStyle = objective.finished ? '#4fd1c5' : '#e2e8f0';
    ctx.fillText(`${objective.finished ? '[x]' : '[ ]'} Reach Finish Line (${distLeft}m)`, 28, GAME_HEIGHT - 32);
  } else {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(`2-hit limit & beat ${LEVEL_CONFIG.timeLimit}s`, 28, GAME_HEIGHT - 54);

    ctx.fillStyle = objective.finished ? '#4fd1c5' : '#e2e8f0';
    ctx.fillText(`${objective.finished ? '[x]' : '[ ]'} Reach Finish Line (${distLeft}m)`, 28, GAME_HEIGHT - 32);
  }

  // Start Screen Overlay
  if (gameState === GAME_STATES.START) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#4fd1c5';
    ctx.font = 'bold 40px system-ui, -apple-system, sans-serif';
    ctx.fillText('TRACTION RACER', GAME_WIDTH / 2, GAME_HEIGHT / 2 - 64);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '16px system-ui, -apple-system, sans-serif';
    ctx.fillText('Steer: Arrow Keys / WASD   |   Traction Control: [T] / [Space]   |   Pause: [P]', GAME_WIDTH / 2, GAME_HEIGHT / 2 - 16);

    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 18px system-ui, -apple-system, sans-serif';
    ctx.fillText('Press [Enter] to Start  |  [1] Training  |  [2] Sprint  |  [3] Apex', GAME_WIDTH / 2, GAME_HEIGHT / 2 + 34);
    ctx.textAlign = 'left';
  }

  // Paused Overlay
  if (gameState === GAME_STATES.PAUSED) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 36px system-ui, -apple-system, sans-serif';
    ctx.fillText('PAUSED', GAME_WIDTH / 2, GAME_HEIGHT / 2 - 12);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '16px system-ui, -apple-system, sans-serif';
    ctx.fillText('Press [P] or [Esc] to resume  |  [R] Restart  |  [M] Main Menu', GAME_WIDTH / 2, GAME_HEIGHT / 2 + 24);
    ctx.textAlign = 'left';
  }

  // Level Complete Overlay
  if (gameState === GAME_STATES.LEVEL_COMPLETE) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    ctx.fillStyle = '#4fd1c5';
    ctx.font = 'bold 36px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`LEVEL ${LEVEL_CONFIG.number} COMPLETE!`, GAME_WIDTH / 2, GAME_HEIGHT / 2 - 22);

    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 22px system-ui, -apple-system, sans-serif';
    ctx.fillText(`FINAL SCORE: ${Math.floor(scoreState.score)}`, GAME_WIDTH / 2, GAME_HEIGHT / 2 + 12);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '16px system-ui, -apple-system, sans-serif';
    const nextHint =
      LEVEL_CONFIG.number === 1
        ? 'Press [N] / [Enter] for Level 2  |  [R] Restart  |  [M] Main Menu'
        : LEVEL_CONFIG.number === 2
          ? 'Press [N] / [Enter] for Level 3  |  [R] Restart  |  [M] Main Menu'
          : 'Press [R] Restart  |  [1] Level 1  |  [M] Main Menu';
    ctx.fillText(nextHint, GAME_WIDTH / 2, GAME_HEIGHT / 2 + 44);
    ctx.textAlign = 'left';
  }

  // Time Expired Lose Overlay
  if (gameState === GAME_STATES.GAME_OVER) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    ctx.fillStyle = '#fc8181';
    ctx.font = 'bold 36px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(objective.failReason || 'RACE FAILED!', GAME_WIDTH / 2, GAME_HEIGHT / 2 - 22);

    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
    ctx.fillText(`SCORE: ${Math.floor(scoreState.score)}`, GAME_WIDTH / 2, GAME_HEIGHT / 2 + 12);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '16px system-ui, -apple-system, sans-serif';
    ctx.fillText('Press [R] Restart  |  [1] Level 1  |  [M] Main Menu', GAME_WIDTH / 2, GAME_HEIGHT / 2 + 44);
    ctx.textAlign = 'left';
  }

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
  syncTouchUI();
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
