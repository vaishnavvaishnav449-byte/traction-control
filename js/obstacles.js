export class ObstacleManager {
  constructor(gameWidth, gameHeight, track) {
    this.gameWidth = gameWidth;
    this.gameHeight = gameHeight;
    this.track = track;
    this.obstacles = [];
    this.spawnTimer = 1.4;
    this.spawnInterval = 1.75;
  }

  reset() {
    this.obstacles = [];
    this.spawnTimer = 1.4;
  }

  spawnObstacle() {
    const bounds = this.track.getBoundsAt(0);
    const margin = 44;
    const halfSpan = Math.max(20, bounds.width / 2 - margin);
    const laneOffset = (Math.random() * 2 - 1) * halfSpan;
    const x = bounds.center + laneOffset;

    const roll = Math.random();
    if (roll < 0.4) {
      // Moving blocker that tracks across the road with PATROL or WEAVE pattern
      const pattern = Math.random() < 0.5 ? 'PATROL' : 'WEAVE';
      this.obstacles.push({
        x,
        y: -50,
        width: 62,
        height: 28,
        type: 'BLOCKER',
        pattern,
        vx: (Math.random() < 0.5 ? 1 : -1) * 115,
        phase: Math.random() * Math.PI * 2,
        speedOffset: 40,
      });
    } else if (roll < 0.7) {
      this.obstacles.push({
        x,
        laneOffset,
        y: -50,
        width: 56,
        height: 26,
        type: 'BARRIER',
        speedOffset: 0,
      });
    } else {
      this.obstacles.push({
        x,
        laneOffset,
        y: -50,
        width: 44,
        height: 74,
        type: 'RIVAL',
        speedOffset: 90,
      });
    }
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

      if (obs.type === 'BLOCKER') {
        const bounds = this.track.getBoundsAt(obs.y);
        const halfW = obs.width / 2 + 8;

        if (obs.pattern === 'PATROL') {
          obs.x += obs.vx * dt;
          if (obs.x - halfW < bounds.left) {
            obs.x = bounds.left + halfW;
            obs.vx = Math.abs(obs.vx);
          } else if (obs.x + halfW > bounds.right) {
            obs.x = bounds.right - halfW;
            obs.vx = -Math.abs(obs.vx);
          }
        } else {
          // WEAVE: sinusoidal sweep across the road
          obs.phase += dt * 2.4;
          const amplitude = (bounds.width / 2) - halfW;
          obs.x = bounds.center + Math.sin(obs.phase) * amplitude;
        }
      } else {
        // Keep BARRIER and RIVAL aligned with the curving road
        const bounds = this.track.getBoundsAt(obs.y);
        obs.x = bounds.center + obs.laneOffset;
      }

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

      if (obs.type === 'BLOCKER') {
        // Moving hazard blocker (bright yellow & black)
        ctx.fillStyle = '#ecc94b';
        ctx.strokeStyle = '#1a202c';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-obs.width / 2, -obs.height / 2, obs.width, obs.height, 5);
        ctx.fill();
        ctx.stroke();

        // Hazard stripes
        ctx.fillStyle = '#1a202c';
        for (let sx = -obs.width / 2 + 8; sx < obs.width / 2 - 8; sx += 16) {
          ctx.fillRect(sx, -obs.height / 2 + 4, 8, obs.height - 8);
        }
      } else if (obs.type === 'BARRIER') {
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
