export class Track {
  constructor(gameWidth, gameHeight) {
    this.gameWidth = gameWidth;
    this.gameHeight = gameHeight;

    // Road layout (centered vertically-scrolling arcade track)
    this.roadWidth = 480;
    this.roadX = (gameWidth - this.roadWidth) / 2;
    this.roadRight = this.roadX + this.roadWidth;

    // Rumble strip / curb dimensions
    this.curbWidth = 22;
    this.curbSegmentHeight = 36;

    // Scrolling state for arcade motion
    this.scrollOffset = 0;
    this.scrollSpeed = 260;

    // Lane configuration (3-lane arcade road)
    this.laneCount = 3;
    this.laneWidth = this.roadWidth / this.laneCount;
  }

  /**
   * Returns the playable road boundaries (excluding curbs).
   */
  getBounds() {
    return {
      left: this.roadX,
      right: this.roadRight,
      width: this.roadWidth,
      curbLeft: this.roadX - this.curbWidth,
      curbRight: this.roadRight + this.curbWidth,
    };
  }

  update(dt) {
    this.scrollOffset = (this.scrollOffset + this.scrollSpeed * dt) % (this.curbSegmentHeight * 2);
  }

  render(ctx) {
    this.drawGrass(ctx);
    this.drawRoad(ctx);
    this.drawCurbs(ctx);
    this.drawRoadMarkings(ctx);
  }

  drawGrass(ctx) {
    // Base lush arcade grass
    ctx.fillStyle = '#2d8a4e';
    ctx.fillRect(0, 0, this.gameWidth, this.gameHeight);

    // Subtle alternating mowed-grass bands for depth and speed
    const bandHeight = this.curbSegmentHeight * 2;
    const offset = this.scrollOffset % (bandHeight * 2);
    ctx.fillStyle = '#267843';

    for (let y = -bandHeight * 2 + offset; y < this.gameHeight; y += bandHeight * 2) {
      ctx.fillRect(0, y, this.roadX - this.curbWidth, bandHeight);
      ctx.fillRect(
        this.roadRight + this.curbWidth,
        y,
        this.gameWidth - (this.roadRight + this.curbWidth),
        bandHeight
      );
    }
  }

  drawRoad(ctx) {
    // Asphalt surface
    ctx.fillStyle = '#2b2f3a';
    ctx.fillRect(this.roadX, 0, this.roadWidth, this.gameHeight);

    // Subtle inner shoulder shading
    ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
    ctx.fillRect(this.roadX, 0, 14, this.gameHeight);
    ctx.fillRect(this.roadRight - 14, 0, 14, this.gameHeight);
  }

  drawCurbs(ctx) {
    const segH = this.curbSegmentHeight;
    const startY = -segH * 2 + (this.scrollOffset % (segH * 2));

    for (let y = startY, i = 0; y < this.gameHeight + segH; y += segH, i++) {
      const isRed = i % 2 === 0;
      ctx.fillStyle = isRed ? '#e53e3e' : '#f7fafc';

      // Left curb
      ctx.fillRect(this.roadX - this.curbWidth, y, this.curbWidth, segH);
      // Right curb
      ctx.fillRect(this.roadRight, y, this.curbWidth, segH);
    }

    // Crisp outer border lines separating grass and curbs
    ctx.fillStyle = '#1a202c';
    ctx.fillRect(this.roadX - this.curbWidth - 3, 0, 3, this.gameHeight);
    ctx.fillRect(this.roadRight + this.curbWidth, 0, 3, this.gameHeight);
  }

  drawRoadMarkings(ctx) {
    // Solid white edge lines
    ctx.fillStyle = '#edf2f7';
    ctx.fillRect(this.roadX + 6, 0, 4, this.gameHeight);
    ctx.fillRect(this.roadRight - 10, 0, 4, this.gameHeight);

    // Dashed lane dividers
    const dashLength = 42;
    const gapLength = 30;
    const cycle = dashLength + gapLength;
    const dashOffset = this.scrollOffset % cycle;

    ctx.fillStyle = 'rgba(247, 250, 252, 0.85)';
    for (let lane = 1; lane < this.laneCount; lane++) {
      const x = this.roadX + lane * this.laneWidth - 3;
      for (let y = -cycle + dashOffset; y < this.gameHeight; y += cycle) {
        ctx.fillRect(x, y, 6, dashLength);
      }
    }
  }
}
