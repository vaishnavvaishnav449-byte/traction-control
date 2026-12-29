export class Track {
  constructor(gameWidth, gameHeight) {
    this.gameWidth = gameWidth;
    this.gameHeight = gameHeight;

    // Road dimensions
    this.curbWidth = 22;
    this.curbSegmentHeight = 36;
    this.laneCount = 3;

    // Scrolling state
    this.scrollDistance = 0;
    this.scrollSpeed = 260;

    this.setLevel(1);
  }

  setLevel(levelNumber) {
    this.scrollDistance = 0;
    if (levelNumber === 2) {
      // Level 2: Balanced medium-difficulty circuit
      this.roadWidth = 390;
      this.finishDistance = 4500;
      this.segmentLength = 560;
      this.pattern = [
        { type: 'STRAIGHT', curve: 0 },
        { type: 'TIGHT RIGHT', curve: 185 },
        { type: 'STRAIGHT', curve: 0 },
        { type: 'TIGHT LEFT', curve: -185 },
        { type: 'STRAIGHT', curve: 0 },
        { type: 'CHICANE RIGHT', curve: 165 },
        { type: 'CHICANE LEFT', curve: -165 },
      ];
    } else {
      // Level 1: Wide training track, simple gentle turns
      this.roadWidth = 540;
      this.finishDistance = 3200;
      this.segmentLength = 900;
      this.pattern = [
        { type: 'STRAIGHT', curve: 0 },
        { type: 'GENTLE RIGHT', curve: 110 },
        { type: 'STRAIGHT', curve: 0 },
        { type: 'GENTLE LEFT', curve: -110 },
      ];
    }
    this.laneWidth = this.roadWidth / this.laneCount;
  }

  /**
   * Smoothly interpolates road center X at any screen Y coordinate.
   */
  getRoadCenterAt(screenY) {
    const worldY = this.scrollDistance + (this.gameHeight - screenY);
    const totalLength = this.segmentLength * this.pattern.length;
    const wrappedY = ((worldY % totalLength) + totalLength) % totalLength;

    const segIndex = Math.floor(wrappedY / this.segmentLength);
    const segProgress = (wrappedY % this.segmentLength) / this.segmentLength;

    const currentSeg = this.pattern[segIndex];
    const nextSeg = this.pattern[(segIndex + 1) % this.pattern.length];

    // Smoothstep easing for natural arcade curve transitions
    const t = segProgress * segProgress * (3 - 2 * segProgress);
    const offset = currentSeg.curve + (nextSeg.curve - currentSeg.curve) * t;

    return this.gameWidth / 2 + offset;
  }

  /**
   * Returns road boundaries at a given screen Y.
   */
  getBoundsAt(screenY) {
    const center = this.getRoadCenterAt(screenY);
    const halfW = this.roadWidth / 2;
    return {
      center,
      left: center - halfW,
      right: center + halfW,
      width: this.roadWidth,
    };
  }

  /**
   * Returns upcoming turn warning info if a sharp turn is ahead.
   */
  getUpcomingTurn(playerY) {
    const lookAheadY = Math.max(0, playerY - 220);
    const currentCenter = this.getRoadCenterAt(playerY);
    const aheadCenter = this.getRoadCenterAt(lookAheadY);
    const delta = aheadCenter - currentCenter;

    if (Math.abs(delta) > 35) {
      return delta > 0 ? 'SHARP RIGHT AHEAD' : 'SHARP LEFT AHEAD';
    }
    return null;
  }

  update(dt) {
    this.scrollDistance += this.scrollSpeed * dt;
  }

  render(ctx) {
    const stripHeight = 12;
    const segH = this.curbSegmentHeight;

    // Base grass drawn once per frame
    ctx.fillStyle = '#2d8a4e';
    ctx.fillRect(0, 0, this.gameWidth, this.gameHeight);

    for (let y = 0; y < this.gameHeight; y += stripHeight) {
      const worldY = this.scrollDistance + (this.gameHeight - y);
      const center = this.getRoadCenterAt(y);
      const roadLeft = center - this.roadWidth / 2;
      const roadRight = center + this.roadWidth / 2;

      // 1. Alternating mowed-grass bands
      if (Math.floor(worldY / (segH * 2)) % 2 === 1) {
        ctx.fillStyle = '#267843';
        ctx.fillRect(0, y, this.gameWidth, stripHeight);
      }

      // 2. Curbs (alternating red/white rumble strips)
      const isRedCurb = Math.floor(worldY / segH) % 2 === 0;
      ctx.fillStyle = isRedCurb ? '#e53e3e' : '#f7fafc';
      ctx.fillRect(roadLeft - this.curbWidth, y, this.curbWidth, stripHeight);
      ctx.fillRect(roadRight, y, this.curbWidth, stripHeight);

      // Outer curb border
      ctx.fillStyle = '#1a202c';
      ctx.fillRect(roadLeft - this.curbWidth - 3, y, 3, stripHeight);
      ctx.fillRect(roadRight + this.curbWidth, y, 3, stripHeight);

      // 3. Asphalt road
      ctx.fillStyle = '#2b2f3a';
      ctx.fillRect(roadLeft, y, this.roadWidth, stripHeight);

      // Subtle inner shoulder shading
      ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
      ctx.fillRect(roadLeft, y, 12, stripHeight);
      ctx.fillRect(roadRight - 12, y, 12, stripHeight);

      // 4. Solid white edge lines
      ctx.fillStyle = '#edf2f7';
      ctx.fillRect(roadLeft + 6, y, 4, stripHeight);
      ctx.fillRect(roadRight - 10, y, 4, stripHeight);

      // 5. Dashed lane dividers
      const dashCycle = 72;
      const inDash = ((worldY % dashCycle) + dashCycle) % dashCycle < 42;
      if (inDash) {
        ctx.fillStyle = 'rgba(247, 250, 252, 0.85)';
        for (let lane = 1; lane < this.laneCount; lane++) {
          const laneX = roadLeft + lane * this.laneWidth - 3;
          ctx.fillRect(laneX, y, 6, stripHeight);
        }
      }

      // 6. Checkered finish line
      if (Math.abs(worldY - this.finishDistance) < 16) {
        const squareSize = 20;
        const row = Math.floor((worldY - (this.finishDistance - 16)) / 16);
        const cols = Math.floor(this.roadWidth / squareSize);
        for (let c = 0; c < cols; c++) {
          ctx.fillStyle = (c + row) % 2 === 0 ? '#ffffff' : '#111827';
          ctx.fillRect(roadLeft + c * squareSize, y, squareSize, stripHeight);
        }
      }
    }
  }
}
