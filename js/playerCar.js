export class PlayerCar {
  constructor(gameWidth, gameHeight, track) {
    this.width = 48;
    this.height = 84;
    this.track = track;

    const startBounds = this.track.getBoundsAt(gameHeight - 115);

    // Position centered on the road, near the bottom
    this.x = startBounds.center;
    this.baseY = gameHeight - 115;
    this.y = this.baseY;
    this.offRoad = false;
    this.hitTimer = 0;
    this.collisions = 0;

    // Smooth lateral physics & traction-based arcade driving presets
    this.vx = 0;
    this.tractionMode = 'HIGH';
    this.tractionPresets = {
      HIGH: {
        // Better turning ability, moderate straight-line speed
        maxSpeedX: 430,
        accelX: 2600,
        frictionX: 11,
        tiltScale: 0.12,
        minSpeed: 130,
        maxSpeed: 580,
        cruiseSpeed: 280,
        accelForward: 400,
        brakeDecel: 560,
      },
      LOW: {
        // Higher straight-line speed, less turning ability
        maxSpeedX: 330,
        accelX: 1300,
        frictionX: 3.0,
        tiltScale: 0.16,
        minSpeed: 150,
        maxSpeed: 740,
        cruiseSpeed: 320,
        accelForward: 500,
        brakeDecel: 520,
      },
    };

    // Forward racing speed (controls track scroll & subtle vertical lean)
    this.speed = this.tractionPresets.HIGH.cruiseSpeed;

    this.minY = 80;
    this.maxY = gameHeight - this.height / 2 - 16;

    this.tilt = 0;
    this.keys = {
      left: false,
      right: false,
      up: false,
      down: false,
    };

    this.sprite = this.createSprite();
    this.bindControls();
  }

  /**
   * Builds a crisp, high-contrast 2D arcade racing car sprite on an offscreen canvas.
   */
  createSprite() {
    const offscreen = document.createElement('canvas');
    offscreen.width = this.width;
    offscreen.height = this.height;
    const c = offscreen.getContext('2d');

    const w = this.width;
    const h = this.height;

    // Tires (4 wheels)
    c.fillStyle = '#111318';
    c.fillRect(2, 12, 7, 18);
    c.fillRect(w - 9, 12, 7, 18);
    c.fillRect(2, h - 28, 7, 20);
    c.fillRect(w - 9, h - 28, 7, 20);

    // Main chassis (vibrant electric cyan-blue with dark outline for high contrast)
    c.fillStyle = '#00b4d8';
    c.strokeStyle = '#ffffff';
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(7, 6, w - 14, h - 12, 10);
    c.fill();
    c.stroke();

    // Dual white racing stripes
    c.fillStyle = '#ffffff';
    c.fillRect(w / 2 - 5, 8, 4, h - 16);
    c.fillRect(w / 2 + 1, 8, 4, h - 16);

    // Cockpit / windshield
    c.fillStyle = '#0f172a';
    c.beginPath();
    c.roundRect(12, 24, w - 24, 22, 5);
    c.fill();

    // Windshield glare
    c.fillStyle = 'rgba(148, 226, 255, 0.45)';
    c.fillRect(14, 26, w - 28, 6);

    // Rear spoiler
    c.fillStyle = '#03045e';
    c.fillRect(6, h - 14, w - 12, 7);
    c.fillStyle = '#ffd166';
    c.fillRect(6, h - 14, 5, 7);
    c.fillRect(w - 11, h - 14, 5, 7);

    // Bright headlights
    c.fillStyle = '#fef08a';
    c.fillRect(10, 6, 7, 4);
    c.fillRect(w - 17, 6, 7, 4);

    return offscreen;
  }

  reset() {
    this.x = this.track.getBoundsAt(this.baseY).center;
    this.y = this.baseY;
    this.vx = 0;
    this.tilt = 0;
    this.offRoad = false;
    this.hitTimer = 0;
    this.collisions = 0;
    this.tractionMode = 'HIGH';
    this.speed = this.tractionPresets.HIGH.cruiseSpeed;
    this.keys.left = false;
    this.keys.right = false;
    this.keys.up = false;
    this.keys.down = false;
  }

  toggleTraction() {
    this.tractionMode = this.tractionMode === 'HIGH' ? 'LOW' : 'HIGH';
  }

  bindControls() {
    window.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') this.keys.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') this.keys.right = true;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') this.keys.up = true;
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') this.keys.down = true;
    });

    window.addEventListener('keyup', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') this.keys.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') this.keys.right = false;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') this.keys.up = false;
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') this.keys.down = false;
    });

    window.addEventListener('blur', () => {
      this.keys.left = false;
      this.keys.right = false;
      this.keys.up = false;
      this.keys.down = false;
    });
  }

  applyObstaclePenalty() {
    const handling = this.tractionPresets[this.tractionMode];
    this.speed = Math.max(handling.minSpeed, this.speed * 0.45);
    this.hitTimer = 0.75;
    this.collisions += 1;
  }

  update(dt) {
    if (this.hitTimer > 0) {
      this.hitTimer = Math.max(0, this.hitTimer - dt);
    }
    const handling = this.tractionPresets[this.tractionMode];

    // Smooth lateral acceleration & deceleration
    let steerInput = 0;
    if (this.keys.left) steerInput -= 1;
    if (this.keys.right) steerInput += 1;

    if (steerInput !== 0) {
      this.vx += steerInput * handling.accelX * dt;
      if (this.vx > handling.maxSpeedX) this.vx = handling.maxSpeedX;
      if (this.vx < -handling.maxSpeedX) this.vx = -handling.maxSpeedX;
    } else {
      // Smoothly damp lateral velocity when no steering key is held
      this.vx -= this.vx * Math.min(1, handling.frictionX * dt);
      if (Math.abs(this.vx) < 1) this.vx = 0;
    }

    this.x += this.vx * dt;

    // Smooth forward acceleration & deceleration using active traction preset
    if (this.keys.up) {
      this.speed = Math.min(handling.maxSpeed, this.speed + handling.accelForward * dt);
    } else if (this.keys.down) {
      this.speed = Math.max(handling.minSpeed, this.speed - handling.brakeDecel * dt);
    } else {
      // Gently coast back toward cruise speed
      const diff = handling.cruiseSpeed - this.speed;
      this.speed += diff * Math.min(1, dt * 2.2);
    }

    // Smoothly bleed excess speed if switching from LOW to HIGH traction
    if (this.speed > handling.maxSpeed) {
      this.speed = Math.max(handling.maxSpeed, this.speed - handling.brakeDecel * dt);
    }

    // Subtle vertical position response to acceleration/braking
    const speedRatio = (this.speed - handling.cruiseSpeed) / (handling.maxSpeed - handling.minSpeed);
    const targetY = this.baseY - speedRatio * 55;
    this.y += (targetY - this.y) * Math.min(1, dt * 8);

    // Smooth steering tilt proportional to lateral velocity
    const targetTilt = (this.vx / handling.maxSpeedX) * handling.tiltScale;
    this.tilt += (targetTilt - this.tilt) * Math.min(1, dt * 14);

    // Clamp within curved road boundaries at the car's current Y
    const bounds = this.track.getBoundsAt(this.y);
    const halfW = this.width / 2;
    this.offRoad = false;

    if (this.x - halfW < bounds.left) {
      this.x = bounds.left + halfW;
      this.vx = Math.max(0, this.vx);
      this.offRoad = true;
    } else if (this.x + halfW > bounds.right) {
      this.x = bounds.right - halfW;
      this.vx = Math.min(0, this.vx);
      this.offRoad = true;
    }

    // Scraping the boundary slows the car down
    if (this.offRoad) {
      this.speed = Math.max(handling.minSpeed, this.speed - 320 * dt);
    }

    if (this.y < this.minY) this.y = this.minY;
    if (this.y > this.maxY) this.y = this.maxY;
  }

  render(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.tilt);

    // Ground drop shadow for depth and visual separation
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.roundRect(-this.width / 2 + 4, -this.height / 2 + 6, this.width, this.height, 10);
    ctx.fill();

    // Blink effect during obstacle collision penalty
    if (this.hitTimer > 0 && Math.floor(this.hitTimer * 16) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }

    // Draw 2D car sprite
    ctx.drawImage(this.sprite, -this.width / 2, -this.height / 2);
    ctx.restore();
  }
}
