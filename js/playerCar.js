export class PlayerCar {
  constructor(gameWidth, gameHeight, trackBounds) {
    this.width = 48;
    this.height = 84;
    this.trackBounds = trackBounds;

    // Position centered on the road, near the bottom
    this.x = (trackBounds.left + trackBounds.right) / 2;
    this.y = gameHeight - 110;

    this.speedX = 340;
    this.speedY = 240;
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
  }

  update(dt) {
    let moveX = 0;
    let moveY = 0;

    if (this.keys.left) moveX -= 1;
    if (this.keys.right) moveX += 1;
    if (this.keys.up) moveY -= 1;
    if (this.keys.down) moveY += 1;

    this.x += moveX * this.speedX * dt;
    this.y += moveY * this.speedY * dt;

    // Smooth steering tilt
    const targetTilt = moveX * 0.08;
    this.tilt += (targetTilt - this.tilt) * Math.min(1, dt * 14);

    // Clamp within road boundaries
    const halfW = this.width / 2;
    if (this.x - halfW < this.trackBounds.left) {
      this.x = this.trackBounds.left + halfW;
    } else if (this.x + halfW > this.trackBounds.right) {
      this.x = this.trackBounds.right - halfW;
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

    // Draw 2D car sprite
    ctx.drawImage(this.sprite, -this.width / 2, -this.height / 2);
    ctx.restore();
  }
}
