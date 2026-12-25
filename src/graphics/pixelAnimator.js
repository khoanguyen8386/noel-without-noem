/**
 * Discrete frame-by-frame pixel sprite animator (4–12 FPS retro game feel).
 * Guarantees strict cleanup on cancel/stop and never blurs between frames.
 */

export class PixelAnimator {
  /**
   * @param {number} fps Target frame rate (e.g., 4 to 12 FPS)
   * @param {(frameIndex: number, elapsedSec: number) => void} onFrame
   */
  constructor(fps, onFrame) {
    this.fps = Math.max(1, fps);
    this.onFrame = onFrame;
    this.rafId = null;
    this.running = false;
    this.frameIndex = 0;
    this.lastTime = 0;
    this.accumulator = 0;
    this.elapsedSec = 0;
  }

  setFps(fps) {
    this.fps = Math.max(1, fps);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.accumulator = 0;
    this.onFrame(this.frameIndex, this.elapsedSec);
    const loop = (now) => {
      if (!this.running) return;
      const dt = Math.min(0.1, (now - this.lastTime) / 1000);
      this.lastTime = now;
      this.elapsedSec += dt;
      this.accumulator += dt;
      const step = 1 / this.fps;
      if (this.accumulator >= step) {
        this.accumulator %= step;
        this.frameIndex += 1;
        this.onFrame(this.frameIndex, this.elapsedSec);
      }
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}
