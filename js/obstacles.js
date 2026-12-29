export class ObstacleManager {
  constructor(gameWidth, gameHeight, track) {
    this.gameWidth = gameWidth;
    this.gameHeight = gameHeight;
    this.track = track;
    this.obstacles = [];
    this.spawnTimer = 1.2;
    this.spawnInterval = 1.45;
  }

  spawnObstacle() {
    const bounds = this.track.getBoundsAt(0);
    const margin = 44;
    const minX = bounds.left + margin;
    const maxX = bounds.right - margin;
    const x = minX + Math.random() * (maxX - minX);

    const isBarrier = Math.random() < 0.45;
    this.obstacles.push({
      x,
      y: -50,
      width: isBarrier ? 56 : 44,
      height: isBarrier ? 26 : 74,
      type: isBarrier ? 'BARRIER' : 'RIVAL',
      speedOffset: isBarrier ? 0 : 90,
    });
  }

  update(dt, scrollSpeed) {
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnObstacle();
      this.spawnTimer = this.spawnInterval + Math.random() * 0.7;
    }

    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      obs.y += (scrollSpeed - obs.speedOffset) * dt;

      if (obs.y - obs.height / 2 > this.gameHeight + 40) {
        this.obstacles.splice(i, 1);
      }
    }
  }

  /**
   * Checks AABB collision against the player car and removes hit obstacles.
   */
  checkCollision(playerCar) {
    const pHalfW = playerCar.width * 0.38;
    const pHalfH = playerCar.height * 0.4;

    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      const oHalfW = obs.width * 0.42;
      const oHalfH = obs.height * 0.42;

      const overlapX = Math.abs(playerCar.x - obs.x) < pHalfW + oHalfW;
      const overlapY = Math.abs(playerCar.y - obs.y) < pHalfH + oHalfH;

      if (overlapX && overlapY) {
        this.obstacles.splice(i, 1);
        return obs;
      }
    }
    return null;
  }

  render(ctx) {
    for (const obs of this.obstacles) {
      ctx.save();
      ctx.translate(obs.x, obs.y);

      if (obs.type === 'BARRIER') {
        // High-visibility orange & white striped roadblock
        ctx.fillStyle = '#ed8936';
        ctx.strokeStyle = '#1a202c';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-obs.width / 2, -obs.height / 2, obs.width, obs.height, 4);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-obs.width / 2 + 8, -obs.height / 2 + 3, 10, obs.height - 6);
        ctx.fillRect(obs.width / 2 - 18, -obs.height / 2 + 3, 10, obs.height - 6);
      } else {
        // Rival traffic car (crimson red to contrast with cyan player car)
        ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
        ctx.beginPath();
        ctx.roundRect(-obs.width / 2 + 3, -obs.height / 2 + 5, obs.width, obs.height, 8);
        ctx.fill();

        ctx.fillStyle = '#e53e3e';
        ctx.strokeStyle = '#fed7d7';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-obs.width / 2, -obs.height / 2, obs.width, obs.height, 8);
        ctx.fill();
        ctx.stroke();

        // Windshield
        ctx.fillStyle = '#1a202c';
        ctx.beginPath();
        ctx.roundRect(-obs.width / 2 + 7, -obs.height / 2 + 18, obs.width - 14, 18, 4);
        ctx.fill();
      }

      ctx.restore();
    }
  }
}
