/**
 * Camera Service for iOS Safari, Android Chrome, iPad & Desktop
 * - Front camera (facingMode: 'user') mirrored horizontally
 * - Ensures <video autoplay muted playsinline>
 * - Captures crisp 4:3 frames with active skin-flattering bright filter
 * - Graceful gallery upload fallback when camera is unavailable or denied
 * - Strictly stops all MediaStreamTracks on stop()
 */

export class CameraService {
  constructor() {
    this.stream = null;
    this.videoEl = null;
    this.isActive = false;
  }

  /**
   * Bind and start the front camera stream inside a <video> element.
   * @param {HTMLVideoElement} videoEl
   * @returns {Promise<{ ok: boolean, reason?: string }>}
   */
  async start(videoEl) {
    this.stop();
    this.videoEl = videoEl;
    videoEl.setAttribute('autoplay', '');
    videoEl.setAttribute('muted', '');
    videoEl.setAttribute('playsinline', '');
    videoEl.muted = true;
    videoEl.playsInline = true;

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return { ok: false, reason: 'Trình duyệt chưa hỗ trợ camera trực tiếp. Em có thể tải ảnh từ thư viện nhé!' };
    }

    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 960 },
        },
        audio: false,
      });
      videoEl.srcObject = this.stream;
      await videoEl.play();
      this.isActive = true;
      return { ok: true };
    } catch (err) {
      console.warn('[CameraService] Camera unavailable:', err);
      return {
        ok: false,
        reason: 'Không mở được camera (hoặc chưa cấp quyền). Em vẫn có thể chọn ảnh có sẵn từ thư viện để ghép khung Noel nha! 📸',
      };
    }
  }

  /**
   * Stop camera stream and clear video element immediately.
   */
  stop() {
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.videoEl) {
      this.videoEl.srcObject = null;
      this.videoEl = null;
    }
    this.isActive = false;
  }

  /**
   * Capture a horizontally-mirrored 4:3 frame from the live video stream.
   * @param {string} filterCss CSS filter string
   * @param {(ctx: CanvasRenderingContext2D, w: number, h: number) => void} [overlayFn]
   * @returns {HTMLCanvasElement | null}
   */
  captureFrame(filterCss = 'none', overlayFn = null) {
    if (!this.videoEl || !this.isActive || this.videoEl.readyState < 2) return null;
    const outW = 640;
    const outH = 480;
    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');

    // Compute cover crop from video source to 4:3
    const vw = this.videoEl.videoWidth || outW;
    const vh = this.videoEl.videoHeight || outH;
    const targetRatio = outW / outH;
    const srcRatio = vw / vh;
    let sx = 0;
    let sy = 0;
    let sw = vw;
    let sh = vh;
    if (srcRatio > targetRatio) {
      sw = vh * targetRatio;
      sx = (vw - sw) / 2;
    } else {
      sh = vw / targetRatio;
      sy = (vh - sh) / 2;
    }

    // Horizontal mirror matching live preview
    ctx.save();
    ctx.filter = filterCss;
    ctx.translate(outW, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(this.videoEl, sx, sy, sw, sh, 0, 0, outW, outH);
    ctx.restore();

    if (typeof overlayFn === 'function') {
      overlayFn(ctx, outW, outH);
    }

    return canvas;
  }

  /**
   * Load uploaded gallery image files into 4:3 offscreen canvases.
   * Repeats/cycles if fewer than 4 images are uploaded so strips stay full.
   * @param {FileList | File[]} files
   * @param {string} filterCss
   * @param {(ctx: CanvasRenderingContext2D, w: number, h: number) => void} [overlayFn]
   * @returns {Promise<HTMLCanvasElement[]>}
   */
  async loadGalleryFrames(files, filterCss = 'none', overlayFn = null) {
    const list = Array.from(files || []).slice(0, 4);
    if (list.length === 0) return [];
    const loaded = [];
    for (const file of list) {
      const img = await readImageFile(file);
      if (!img) continue;
      const outW = 640;
      const outH = 480;
      const c = document.createElement('canvas');
      c.width = outW;
      c.height = outH;
      const ctx = c.getContext('2d');
      const srcRatio = img.width / img.height;
      const targetRatio = outW / outH;
      let sx = 0;
      let sy = 0;
      let sw = img.width;
      let sh = img.height;
      if (srcRatio > targetRatio) {
        sw = img.height * targetRatio;
        sx = (img.width - sw) / 2;
      } else {
        sh = img.width / targetRatio;
        sy = (img.height - sh) / 2;
      }
      ctx.save();
      ctx.filter = filterCss;
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
      ctx.restore();
      if (typeof overlayFn === 'function') overlayFn(ctx, outW, outH);
      loaded.push(c);
    }
    if (loaded.length === 0) return [];
    while (loaded.length < 4) {
      loaded.push(loaded[loaded.length % loaded.length]);
    }
    return loaded.slice(0, 4);
  }
}

function readImageFile(file) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}
