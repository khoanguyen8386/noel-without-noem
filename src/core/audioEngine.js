/**
 * Rock-Solid 3-Bus Web Audio API Mixer (Mobile / iOS Safari / iPad / Desktop)
 * Buses:
 *   bgmGain   -> masterGain -> destination (volume: 0.38 normal / 0.10 ducked)
 *   voiceGain -> voiceAnalyser -> masterGain -> destination (volume: 1.0)
 *   sfxGain   -> masterGain -> destination (volume: 0.42)
 *
 * Features:
 * - Attempts to load custom ./assets/audio/christmas-8bit-bgm.mp3 (looping)
 *   and falls back seamlessly to an upgraded 2-channel procedural 8-bit
 *   Christmas Chiptune Medley (Jingle Bells + We Wish You a Merry Christmas)
 * - Pre-fetches & decodes ./assets/audio/voice-note.mp3 on first user tap
 *   with a primed <audio playsinline preload="auto"> fallback for iOS Safari
 * - Smooth linearRampToValueAtTime BGM ducking (0.6s down, 1.0s up)
 * - Dedicated AnalyserNode exposing getVoiceAmplitude() & getVoiceEqualizerBars(7)
 * - Graceful missing-file handling (never crashes or spams console errors)
 */

import { giftConfig } from '../config/giftConfig.js';
import { eventBus } from './eventBus.js';

const STORAGE_KEY = 'noel-gift-muted';

// Note frequencies (Hz)
const NOTE = {
  R: 0,
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, A5: 880.0, B5: 987.77,
  C6: 1046.5, D6: 1174.66, E6: 1318.51, G6: 1567.98,
};

// Upgraded 2-channel 8-bit Christmas Medley:
// Each entry: [leadNote, bassNote, beats, voiceStyle]
const BGM_MEDLEY = [
  // --- Part 1: Jingle Bells (cute warm 8-bit chiptune chorus) ---
  ['E5', 'C3', 0.5, 'lead'], ['E5', 'G3', 0.5, 'lead'], ['E5', 'C4', 1, 'lead'],
  ['E5', 'C3', 0.5, 'lead'], ['E5', 'G3', 0.5, 'lead'], ['E5', 'C4', 1, 'lead'],
  ['E5', 'C3', 0.5, 'lead'], ['G5', 'G3', 0.5, 'lead'], ['C5', 'E3', 0.75, 'lead'], ['D5', 'G3', 0.25, 'lead'],
  ['E5', 'C3', 1.5, 'lead'], ['R', 'G3', 0.5, 'lead'],

  ['F5', 'F3', 0.5, 'lead'], ['F5', 'C4', 0.5, 'lead'], ['F5', 'F3', 0.75, 'lead'], ['F5', 'C4', 0.25, 'lead'],
  ['F5', 'C3', 0.5, 'lead'], ['E5', 'G3', 0.5, 'lead'], ['E5', 'C4', 0.5, 'lead'], ['E5', 'G3', 0.25, 'lead'], ['E5', 'C3', 0.25, 'lead'],
  ['E5', 'G3', 0.5, 'lead'], ['D5', 'B3', 0.5, 'lead'], ['D5', 'D4', 0.5, 'lead'], ['E5', 'G3', 0.5, 'lead'],
  ['D5', 'G3', 1, 'lead'], ['G5', 'D4', 1, 'lead'],

  ['E5', 'C3', 0.5, 'lead'], ['E5', 'G3', 0.5, 'lead'], ['E5', 'C4', 1, 'lead'],
  ['E5', 'C3', 0.5, 'lead'], ['E5', 'G3', 0.5, 'lead'], ['E5', 'C4', 1, 'lead'],
  ['E5', 'C3', 0.5, 'lead'], ['G5', 'G3', 0.5, 'lead'], ['C5', 'E3', 0.75, 'lead'], ['D5', 'G3', 0.25, 'lead'],
  ['E5', 'C3', 1.5, 'lead'], ['R', 'G3', 0.5, 'lead'],

  ['F5', 'F3', 0.5, 'lead'], ['F5', 'C4', 0.5, 'lead'], ['F5', 'F3', 0.75, 'lead'], ['F5', 'C4', 0.25, 'lead'],
  ['F5', 'C3', 0.5, 'lead'], ['E5', 'G3', 0.5, 'lead'], ['E5', 'C4', 0.5, 'lead'], ['E5', 'G3', 0.25, 'lead'], ['E5', 'C3', 0.25, 'lead'],
  ['G5', 'G3', 0.5, 'lead'], ['G5', 'B3', 0.5, 'lead'], ['F5', 'D3', 0.5, 'lead'], ['D5', 'G3', 0.5, 'lead'],
  ['C5', 'C3', 1.5, 'lead'], ['R', 'G3', 0.75, 'lead'],

  // --- Part 2: We Wish You a Merry Christmas (music-box chiptune) ---
  ['D4', 'G3', 1, 'box'],
  ['G4', 'G3', 1, 'box'], ['G4', 'B3', 0.5, 'box'], ['A4', 'D4', 0.5, 'box'], ['G4', 'B3', 0.5, 'box'], ['Fs4', 'D3', 0.5, 'box'],
  ['E4', 'C3', 1, 'box'], ['E4', 'E3', 1, 'box'], ['E4', 'G3', 1, 'box'],
  ['A4', 'D3', 1, 'box'], ['A4', 'A3', 0.5, 'box'], ['B4', 'D4', 0.5, 'box'], ['A4', 'A3', 0.5, 'box'], ['G4', 'D3', 0.5, 'box'],
  ['Fs4', 'D3', 1, 'box'], ['D4', 'G3', 1, 'box'], ['D4', 'D3', 1, 'box'],
  ['B4', 'G3', 1, 'box'], ['B4', 'B3', 0.5, 'box'], ['C5', 'E4', 0.5, 'box'], ['B4', 'D4', 0.5, 'box'], ['A4', 'C4', 0.5, 'box'],
  ['G4', 'E3', 1, 'box'], ['E4', 'C3', 1, 'box'], ['D4', 'G3', 0.5, 'box'], ['D4', 'A3', 0.5, 'box'],
  ['E4', 'C3', 1, 'box'], ['A4', 'D3', 1, 'box'], ['Fs4', 'D3', 1, 'box'],
  ['G4', 'G3', 2, 'box'], ['R', 'G3', 1, 'box'],

  // Sparkling high octave echo
  ['D5', 'G3', 1, 'box'],
  ['G5', 'G3', 1, 'box'], ['G5', 'B3', 0.5, 'box'], ['A5', 'D4', 0.5, 'box'], ['G5', 'B3', 0.5, 'box'], ['Fs5', 'D3', 0.5, 'box'],
  ['E5', 'C3', 1, 'box'], ['E5', 'E3', 1, 'box'], ['E5', 'G3', 1, 'box'],
  ['A5', 'D3', 1, 'box'], ['A5', 'A3', 0.5, 'box'], ['B5', 'D4', 0.5, 'box'], ['A5', 'A3', 0.5, 'box'], ['G5', 'D3', 0.5, 'box'],
  ['Fs5', 'D3', 1, 'box'], ['D5', 'G3', 1, 'box'], ['D5', 'D3', 1, 'box'],
  ['B5', 'G3', 1, 'box'], ['B5', 'B3', 0.5, 'box'], ['C6', 'E4', 0.5, 'box'], ['B5', 'D4', 0.5, 'box'], ['A5', 'C4', 0.5, 'box'],
  ['G5', 'E3', 1, 'box'], ['E5', 'C3', 1, 'box'], ['D5', 'G3', 0.5, 'box'], ['D5', 'A3', 0.5, 'box'],
  ['E5', 'C3', 1, 'box'], ['A5', 'D3', 1, 'box'], ['Fs5', 'D3', 1, 'box'],
  ['G5', 'G3', 2, 'box'], ['R', 'G3', 1.25, 'box'],
];

function getAudioCfg() {
  return {
    bgmPath: './assets/audio/christmas-8bit-bgm.mp3',
    bgmVolume: 0.48,
    bgmDuckedVolume: 0.10,
    voiceNotePath: './assets/audio/voice-note.mp3',
    voiceVolume: 1.0,
    voiceSubtitle: 'Anh iu Minh Châu nhiều lắm, mãi là em bé của a ❤️',
    autoPlayVoiceOnLetterEnd: true,
    ...(giftConfig.audio || {}),
  };
}

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.bgmGain = null;
    this.voiceGain = null;
    this.voiceAnalyser = null;
    this.sfxGain = null;

    this.muted = false;
    this.unlocked = false;

    // BGM state
    this.bgmRunning = false;
    this.bgmMode = null; // 'custom' | 'procedural'
    this.bgmBuffer = null;
    this.bgmLoadPromise = null;
    this.bgmSourceNode = null;
    this.bgmFallbackEl = null;
    this.bgmUsingFallbackEl = false;
    this.bgmTimer = null;
    this.bgmStep = 0;

    // Voice Note state
    this.voiceStatus = 'idle'; // 'idle' | 'loading' | 'ready' | 'missing'
    this.voiceBuffer = null;
    this.voiceLoadPromise = null;
    this.voiceSourceNode = null;
    this.voiceFallbackEl = null;
    this.voicePlaying = false;
    this.voiceUsingFallbackEl = false;
    this.voiceStartedAtCtxTime = 0;
    this.voicePauseOffset = 0;
    this.voiceFreqData = null;
    this.voiceTimeData = null;
    this.voiceDucked = false;
    this.voiceFallbackPrimed = false;

    // Always start unmuted on a fresh visit so recipients never land on silence
    this.muted = false;
  }

  /**
   * Initialize AudioContext and 3-bus gain graph inside a user gesture.
   */
  unlock() {
    const cfg = getAudioCfg();
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 1.0;
      this.masterGain.connect(this.ctx.destination);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = cfg.bgmVolume;
      this.bgmGain.connect(this.masterGain);

      this.voiceGain = this.ctx.createGain();
      this.voiceGain.gain.value = cfg.voiceVolume;
      this.voiceAnalyser = this.ctx.createAnalyser();
      this.voiceAnalyser.fftSize = 64;
      this.voiceAnalyser.smoothingTimeConstant = 0.65;
      this.voiceFreqData = new Uint8Array(this.voiceAnalyser.frequencyBinCount);
      this.voiceTimeData = new Uint8Array(this.voiceAnalyser.fftSize);
      this.voiceGain.connect(this.voiceAnalyser);
      this.voiceAnalyser.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.42;
      this.sfxGain.connect(this.masterGain);

      this.ctx.addEventListener('statechange', () => {
        if (this.ctx.state === 'running' && this.bgmRunning && !this.muted) {
          if (this.bgmBuffer && this.bgmMode !== 'custom') {
            this._stopProceduralBgm();
            this._stopBgmFallbackEl();
            this._startCustomBgm(this.bgmBuffer);
          }
        }
      });
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().then(() => {
        if (this.bgmRunning && !this.muted && this.bgmBuffer && this.bgmMode !== 'custom') {
          this._stopProceduralBgm();
          this._stopBgmFallbackEl();
          this._startCustomBgm(this.bgmBuffer);
        }
      }).catch(() => {});
    }

    // Play a 1-sample silent buffer to firmly unlock iOS Safari WebKit audio hardware
    if (!this.unlocked && this.ctx) {
      try {
        const silent = this.ctx.createBuffer(1, 1, 22050);
        const src = this.ctx.createBufferSource();
        src.buffer = silent;
        src.connect(this.ctx.destination);
        src.start(0);
      } catch {
        // ignore
      }
      this.unlocked = true;
      eventBus.emit('audio:unlocked', {});
    }

    return this.ctx;
  }

  /**
   * Call during the very first user gesture (Stage 0 button click)
   * so voice-note.mp3 is pre-fetched, decoded, and primed for iOS/Android autoplay later.
   */
  primeAudioAssets() {
    this.unlock();
    const cfg = getAudioCfg();

    // Prime an <audio playsinline preload="auto"> fallback element on the same gesture
    if (!this.voiceFallbackEl && cfg.voiceNotePath) {
      const el = document.createElement('audio');
      el.src = cfg.voiceNotePath;
      el.preload = 'auto';
      el.setAttribute('playsinline', '');
      el.setAttribute('webkit-playsinline', '');
      el.playsInline = true;
      el.volume = Math.max(0, Math.min(1, cfg.voiceVolume));
      el.addEventListener('ended', () => {
        if (!this.voiceUsingFallbackEl) return;
        this.voicePlaying = false;
        this.voiceUsingFallbackEl = false;
        this.voicePauseOffset = 0;
        this._duckBgm(false);
        eventBus.emit('voice:end', { completed: true });
      });
      this.voiceFallbackEl = el;
    }

    if (this.voiceFallbackEl && !this.voiceFallbackPrimed) {
      this.voiceFallbackPrimed = true;
      try {
        this.voiceFallbackEl.load();
      } catch {
        // ignore
      }
    }

    // Prime an <audio loop playsinline> fallback for BGM in restricted mobile WebViews (Messenger/Zalo)
    if (!this.bgmFallbackEl && cfg.bgmPath) {
      const bel = document.createElement('audio');
      bel.src = cfg.bgmPath;
      bel.loop = true;
      bel.preload = 'auto';
      bel.setAttribute('playsinline', '');
      bel.setAttribute('webkit-playsinline', '');
      bel.playsInline = true;
      bel.volume = Math.max(0, Math.min(1, cfg.bgmVolume));
      this.bgmFallbackEl = bel;
    }

    // Pre-fetch & decode voice-note.mp3 into AudioBuffer
    this._ensureVoiceLoaded();
    // Kick off non-blocking custom BGM check
    this._ensureCustomBgmLoaded();
  }

  async _fetchAudioBuffer(url) {
    if (!url || !this.ctx) return null;
    try {
      const res = await fetch(url, { cache: 'force-cache' });
      if (!res.ok) return null;
      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      // Reject SPA HTML fallbacks when file is missing on static hosts
      if (contentType.includes('text/html')) return null;
      const arrayBuf = await res.arrayBuffer();
      if (!arrayBuf || arrayBuf.byteLength < 128) return null;
      return await this.ctx.decodeAudioData(arrayBuf.slice(0));
    } catch {
      return null;
    }
  }

  _ensureVoiceLoaded() {
    if (this.voiceStatus === 'ready' || this.voiceStatus === 'missing') {
      return Promise.resolve(this.voiceBuffer);
    }
    if (this.voiceLoadPromise) return this.voiceLoadPromise;

    const cfg = getAudioCfg();
    if (!cfg.voiceNotePath || !this.ctx) {
      this.voiceStatus = 'missing';
      return Promise.resolve(null);
    }

    this.voiceStatus = 'loading';
    this.voiceLoadPromise = this._fetchAudioBuffer(cfg.voiceNotePath)
      .then((buf) => {
        if (buf) {
          this.voiceBuffer = buf;
          this.voiceStatus = 'ready';
        } else {
          this.voiceStatus = 'missing';
        }
        return buf;
      })
      .catch(() => {
        this.voiceStatus = 'missing';
        return null;
      });
    return this.voiceLoadPromise;
  }

  _ensureCustomBgmLoaded() {
    if (this.bgmBuffer) return Promise.resolve(this.bgmBuffer);
    if (this.bgmLoadPromise) return this.bgmLoadPromise;
    const cfg = getAudioCfg();
    if (!cfg.bgmPath || !this.ctx) return Promise.resolve(null);

    this.bgmLoadPromise = this._fetchAudioBuffer(cfg.bgmPath)
      .then((buf) => {
        this.bgmBuffer = buf;
        return buf;
      })
      .catch(() => null);
    return this.bgmLoadPromise;
  }

  getContext() {
    return this.ctx;
  }

  isMuted() {
    return this.muted;
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  setMuted(value) {
    this.muted = Boolean(value);
    try {
      localStorage.setItem(STORAGE_KEY, this.muted ? '1' : '0');
    } catch {
      // ignore storage errors
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1.0, this.ctx.currentTime, 0.03);
    }
    if (this.voiceFallbackEl) {
      this.voiceFallbackEl.muted = this.muted;
    }
    if (this.bgmFallbackEl) {
      this.bgmFallbackEl.muted = this.muted;
      if (!this.muted && this.bgmRunning && this.bgmUsingFallbackEl) {
        this.bgmFallbackEl.play().catch(() => {});
      }
    }
    eventBus.emit('audio:toggle', { muted: this.muted });
  }

  /**
   * Smoothly duck BGM while voice recording is speaking (0.6s down, 1.0s up).
   */
  _duckBgm(active) {
    this.voiceDucked = Boolean(active);
    const cfg = getAudioCfg();
    const target = active ? cfg.bgmDuckedVolume : cfg.bgmVolume;
    const rampSec = active ? 0.6 : 1.0;

    if (this.bgmFallbackEl) {
      this.bgmFallbackEl.volume = Math.max(0, Math.min(1, target));
    }

    if (!this.bgmGain || !this.ctx) return;
    const now = this.ctx.currentTime;

    try {
      this.bgmGain.gain.cancelScheduledValues(now);
      this.bgmGain.gain.setValueAtTime(this.bgmGain.gain.value, now);
      this.bgmGain.gain.linearRampToValueAtTime(target, now + rampSec);
    } catch {
      this.bgmGain.gain.value = target;
    }
  }

  /**
   * Start 8-bit Christmas BGM (custom MP3 if available, otherwise procedural medley).
   */
  startBgm() {
    if (this.bgmRunning) return;
    this.unlock();
    if (!this.ctx) return;
    this.bgmRunning = true;

    // Immediately start custom MP3 if already decoded; otherwise begin procedural medley
    // and seamlessly upgrade to the custom MP3 the instant it finishes decoding.
    if (this.bgmBuffer && this.ctx.state === 'running') {
      this._startCustomBgm(this.bgmBuffer);
      return;
    }

    // If AudioContext is still suspended (strict in-app WebViews), try <audio loop> fallback
    if (this.ctx.state !== 'running' && this.bgmFallbackEl && !this.muted) {
      this.bgmFallbackEl.muted = false;
      this.bgmFallbackEl.volume = Math.max(0, Math.min(1, this.voiceDucked ? getAudioCfg().bgmDuckedVolume : getAudioCfg().bgmVolume));
      this.bgmFallbackEl.play().then(() => {
        this.bgmUsingFallbackEl = true;
      }).catch(() => {});
    }

    this._startProceduralBgm();
    this._ensureCustomBgmLoaded().then((buf) => {
      if (buf && this.bgmRunning && this.bgmMode !== 'custom' && this.ctx.state === 'running') {
        this._stopProceduralBgm();
        this._stopBgmFallbackEl();
        this._startCustomBgm(buf);
      }
    });
  }

  _stopBgmFallbackEl() {
    if (this.bgmFallbackEl && this.bgmUsingFallbackEl) {
      try {
        this.bgmFallbackEl.pause();
      } catch {
        // ignore
      }
    }
    this.bgmUsingFallbackEl = false;
  }

  _startCustomBgm(buffer) {
    if (!this.ctx || !this.bgmGain) return;
    this._stopCustomBgm();
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.connect(this.bgmGain);
    src.start(0);
    this.bgmSourceNode = src;
    this.bgmMode = 'custom';
  }

  _stopCustomBgm() {
    if (this.bgmSourceNode) {
      try {
        this.bgmSourceNode.stop();
        this.bgmSourceNode.disconnect();
      } catch {
        // ignore
      }
      this.bgmSourceNode = null;
    }
  }

  _startProceduralBgm() {
    if (this.bgmTimer) return;
    this.bgmMode = 'procedural';
    this._scheduleNextBgmNote();
  }

  _stopProceduralBgm() {
    if (this.bgmTimer) {
      clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  stopBgm() {
    this.bgmRunning = false;
    this.bgmMode = null;
    this._stopProceduralBgm();
    this._stopCustomBgm();
    this._stopBgmFallbackEl();
  }

  _scheduleNextBgmNote() {
    if (!this.bgmRunning || this.bgmMode !== 'procedural' || !this.ctx) return;

    const [leadName, bassName, beats, style] = BGM_MEDLEY[this.bgmStep % BGM_MEDLEY.length];
    const beatMs = style === 'lead' ? 375 : 410;
    const durationSec = (beats * beatMs) / 1000;
    const leadFreq = NOTE[leadName] || 0;
    const bassFreq = NOTE[bassName] || 0;

    if (!this.muted && this.ctx.state !== 'closed' && !this.bgmUsingFallbackEl) {
      if (leadFreq > 0) {
        this._playMedleyLead(leadFreq, durationSec * 0.94, style);
      }
      if (bassFreq > 0) {
        this._playMedleyBass(bassFreq, durationSec * 0.92);
      }
    }

    this.bgmStep = (this.bgmStep + 1) % BGM_MEDLEY.length;
    this.bgmTimer = setTimeout(() => this._scheduleNextBgmNote(), beats * beatMs);
  }

  _playMedleyLead(freq, durationSec, style) {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const overGain = this.ctx.createGain();
    const holdEnd = now + Math.max(0.05, durationSec * 0.72);
    const end = now + Math.max(0.12, durationSec);

    if (style === 'lead') {
      osc.type = 'square';
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq, now);
      overGain.gain.value = 0.35;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.012);
      gain.gain.linearRampToValueAtTime(0.18, holdEnd);
      gain.gain.exponentialRampToValueAtTime(0.0001, end);
    } else {
      osc.type = 'triangle';
      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(freq * 2, now);
      overGain.gain.value = 0.28;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.32, now + 0.012);
      gain.gain.linearRampToValueAtTime(0.2, holdEnd);
      gain.gain.exponentialRampToValueAtTime(0.0001, end);
    }

    osc.frequency.setValueAtTime(freq, now);
    osc.connect(gain);
    overtone.connect(overGain);
    overGain.connect(gain);
    gain.connect(this.bgmGain);

    osc.start(now);
    overtone.start(now);
    osc.stop(end + 0.04);
    overtone.stop(end + 0.04);
  }

  _playMedleyBass(freq, durationSec) {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const end = now + Math.max(0.14, durationSec);
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.018);
    gain.gain.linearRampToValueAtTime(0.12, now + Math.max(0.05, durationSec * 0.72));
    gain.gain.exponentialRampToValueAtTime(0.0001, end);

    osc.connect(gain);
    gain.connect(this.bgmGain);
    osc.start(now);
    osc.stop(end + 0.04);
  }

  // ==================== VOICE NOTE API ====================

  getVoiceStatus() {
    return this.voiceStatus;
  }

  isVoicePlaying() {
    return this.voicePlaying;
  }

  getVoiceDuration() {
    if (this.voiceBuffer) return this.voiceBuffer.duration;
    if (this.voiceFallbackEl && Number.isFinite(this.voiceFallbackEl.duration)) {
      return this.voiceFallbackEl.duration;
    }
    return 0;
  }

  /**
   * Play or resume the personal voice recording with smooth BGM ducking.
   * @param {{ autoTriggered?: boolean }} [options]
   * @returns {Promise<{ ok: boolean, reason?: string }>}
   */
  async playVoiceNote({ autoTriggered = false } = {}) {
    if (autoTriggered && this.muted) {
      return { ok: false, reason: 'muted' };
    }
    if (!autoTriggered && this.muted) {
      this.setMuted(false);
    }

    this.unlock();
    if (!this.ctx) {
      return { ok: false, reason: 'unsupported' };
    }

    if (this.voiceStatus === 'idle' || this.voiceStatus === 'loading') {
      await this._ensureVoiceLoaded();
    }

    if (this.voiceStatus === 'missing' && !this.voiceBuffer) {
      return { ok: false, reason: 'missing' };
    }

    if (this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch {
        // Check fallback below
      }
    }

    if (this.voicePlaying) {
      return { ok: true };
    }

    // Primary path: Web Audio AudioBufferSourceNode (best equalizer & ducking sync)
    if (this.voiceBuffer && this.ctx.state === 'running') {
      this._detachVoiceSource();
      const offset = Math.max(0, Math.min(this.voicePauseOffset, Math.max(0, this.voiceBuffer.duration - 0.05)));
      const src = this.ctx.createBufferSource();
      src.buffer = this.voiceBuffer;
      src.connect(this.voiceGain);

      this.voiceSourceNode = src;
      this.voiceUsingFallbackEl = false;
      this.voicePlaying = true;
      this.voiceStartedAtCtxTime = this.ctx.currentTime - offset;

      src.onended = () => {
        if (this.voiceSourceNode !== src) return;
        this.voiceSourceNode = null;
        this.voicePlaying = false;
        this.voicePauseOffset = 0;
        this._duckBgm(false);
        eventBus.emit('voice:end', { completed: true });
      };

      this._duckBgm(true);
      src.start(0, offset);
      eventBus.emit('voice:start', { duration: this.voiceBuffer.duration, offset });
      return { ok: true };
    }

    // Secondary path: primed <audio playsinline> fallback for strict WebKit cases
    if (this.voiceFallbackEl) {
      try {
        this.voiceFallbackEl.muted = this.muted;
        this.voiceFallbackEl.currentTime = this.voicePauseOffset || 0;
        await this.voiceFallbackEl.play();
        this.voiceUsingFallbackEl = true;
        this.voicePlaying = true;
        this._duckBgm(true);
        eventBus.emit('voice:start', { duration: this.getVoiceDuration(), offset: this.voicePauseOffset });
        return { ok: true };
      } catch {
        return { ok: false, reason: 'blocked' };
      }
    }

    return { ok: false, reason: 'blocked' };
  }

  pauseVoiceNote() {
    if (!this.voicePlaying) return;

    if (this.voiceUsingFallbackEl && this.voiceFallbackEl) {
      this.voicePauseOffset = this.voiceFallbackEl.currentTime || 0;
      this.voiceFallbackEl.pause();
      this.voiceUsingFallbackEl = false;
    } else if (this.voiceSourceNode && this.ctx) {
      this.voicePauseOffset = Math.max(0, this.ctx.currentTime - this.voiceStartedAtCtxTime);
      this._detachVoiceSource();
    }

    this.voicePlaying = false;
    this._duckBgm(false);
    eventBus.emit('voice:end', { completed: false, paused: true });
  }

  async replayVoiceNote() {
    this.stopVoiceNote(false);
    this.voicePauseOffset = 0;
    return this.playVoiceNote({ autoTriggered: false });
  }

  stopVoiceNote(emitEvent = true) {
    const wasPlaying = this.voicePlaying;
    this._detachVoiceSource();
    if (this.voiceFallbackEl) {
      try {
        this.voiceFallbackEl.pause();
        this.voiceFallbackEl.currentTime = 0;
      } catch {
        // ignore
      }
    }
    this.voiceUsingFallbackEl = false;
    this.voicePlaying = false;
    this.voicePauseOffset = 0;
    if (this.voiceDucked) {
      this._duckBgm(false);
    }
    if (emitEvent && wasPlaying) {
      eventBus.emit('voice:end', { completed: false, stopped: true });
    }
  }

  _detachVoiceSource() {
    if (!this.voiceSourceNode) return;
    const old = this.voiceSourceNode;
    this.voiceSourceNode = null;
    old.onended = null;
    try {
      old.stop();
      old.disconnect();
    } catch {
      // ignore if already stopped
    }
  }

  /**
   * Normalized real-time voice amplitude (0..1) for pixel visualizers.
   */
  getVoiceAmplitude() {
    if (!this.voicePlaying) return 0;
    if (this.voiceUsingFallbackEl) {
      // Smooth animated pulse when running on <audio> fallback
      const t = performance.now() / 130;
      return 0.35 + 0.3 * Math.abs(Math.sin(t)) + 0.2 * Math.abs(Math.sin(t * 2.1));
    }
    if (!this.voiceAnalyser || !this.voiceTimeData) return 0;
    this.voiceAnalyser.getByteTimeDomainData(this.voiceTimeData);
    let sumSq = 0;
    for (let i = 0; i < this.voiceTimeData.length; i++) {
      const norm = (this.voiceTimeData[i] - 128) / 128;
      sumSq += norm * norm;
    }
    return Math.min(1, Math.sqrt(sumSq / this.voiceTimeData.length) * 3.8);
  }

  /**
   * Returns `count` normalized bar heights (0..1) for the 7-bar pixel equalizer.
   */
  getVoiceEqualizerBars(count = 7) {
    if (!this.voicePlaying) {
      return new Array(count).fill(0.14);
    }
    if (this.voiceUsingFallbackEl || !this.voiceAnalyser || !this.voiceFreqData) {
      const t = performance.now() / 110;
      return Array.from({ length: count }, (_, i) => {
        const wave = Math.abs(Math.sin(t + i * 0.9));
        return Math.max(0.18, Math.min(0.95, 0.22 + wave * 0.7));
      });
    }
    this.voiceAnalyser.getByteFrequencyData(this.voiceFreqData);
    const usableBins = Math.min(20, this.voiceFreqData.length);
    const step = Math.max(1, Math.floor(usableBins / count));
    const bars = [];
    for (let i = 0; i < count; i++) {
      const start = Math.min(this.voiceFreqData.length - 1, i * step);
      let acc = 0;
      let n = 0;
      for (let b = start; b < Math.min(this.voiceFreqData.length, start + step); b++) {
        acc += this.voiceFreqData[b] / 255;
        n++;
      }
      const val = n > 0 ? acc / n : 0;
      bars.push(Math.max(0.16, Math.min(1, val * 1.45)));
    }
    return bars;
  }

  // ==================== 8-BIT SFX BUS ====================

  _canPlaySfx() {
    return Boolean(this.ctx && this.sfxGain && !this.muted && this.ctx.state !== 'closed');
  }

  _tone(freq, startOffset, duration, type = 'square', peakGain = 0.14, slideToFreq = null) {
    if (!this._canPlaySfx()) return;
    const now = this.ctx.currentTime + startOffset;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideToFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  _noiseBurst(startOffset, duration, filterFreq = 900, filterEndFreq = 400, q = 2.0, peakGain = 0.16) {
    if (!this._canPlaySfx()) return;
    const sampleRate = this.ctx.sampleRate;
    const frameCount = Math.max(1, Math.floor(sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, frameCount, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frameCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    const now = this.ctx.currentTime + startOffset;
    filter.Q.setValueAtTime(q, now);
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(120, filterEndFreq), now + duration);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + duration * 0.25);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
    src.stop(now + duration + 0.05);
  }

  playClick() {
    this._tone(660, 0, 0.06, 'square', 0.08, 880);
  }

  playArf() {
    this._tone(420, 0, 0.09, 'square', 0.12, 680);
    this._tone(580, 0.1, 0.08, 'triangle', 0.12, 460);
  }

  playBlizzardHowl() {
    this._noiseBurst(0, 1.4, 380, 1350, 2.2, 0.24);
    this._noiseBurst(0.9, 1.6, 1200, 340, 1.8, 0.22);
    this._tone(240, 0.2, 1.1, 'sawtooth', 0.04, 160);
  }

  playBlowTick() {
    this._noiseBurst(0, 0.11, 1400, 900, 1.5, 0.09);
  }

  playMeltChime(ratio = 0.5) {
    const base = 520 + ratio * 520;
    this._tone(base, 0, 0.12, 'triangle', 0.09, base * 1.12);
    this._tone(base * 1.5, 0.04, 0.14, 'sine', 0.06);
  }

  playFanfare() {
    const notes = [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6, NOTE.G5, NOTE.C6];
    const times = [0, 0.09, 0.18, 0.28, 0.42, 0.52];
    const durs = [0.12, 0.12, 0.14, 0.22, 0.14, 0.45];
    notes.forEach((f, i) => {
      this._tone(f, times[i], durs[i], 'triangle', 0.18);
      this._tone(f * 2, times[i], durs[i] * 0.9, 'sine', 0.06);
    });
  }

  playFrostWind() {
    this._noiseBurst(0, 1.5, 2200, 750, 3.2, 0.13);
    const chimes = [NOTE.E6, NOTE.B5, NOTE.G5, NOTE.D6];
    chimes.forEach((f, i) => {
      this._tone(f, 0.12 + i * 0.16, 0.42, 'sine', 0.065);
    });
  }

  playWarmWind() {
    const arp = [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.B5, NOTE.D6];
    arp.forEach((f, i) => {
      this._tone(f, i * 0.11, 0.55, 'triangle', 0.1);
    });
    this._noiseBurst(0, 0.9, 650, 1100, 1.2, 0.055);
  }

  playCountdownBeep(step) {
    if (step === 0) {
      this._tone(NOTE.C6, 0, 0.22, 'square', 0.14);
    } else {
      this._tone(NOTE.G5, 0, 0.11, 'square', 0.1);
    }
  }

  playShutter() {
    this._noiseBurst(0, 0.09, 2800, 900, 0.8, 0.22);
    this._tone(240, 0.02, 0.07, 'square', 0.1, 110);
  }

  playShuffle() {
    [420, 520, 620, 480].forEach((f, i) => {
      this._tone(f, i * 0.07, 0.06, 'square', 0.09);
    });
  }

  playCastleDoor() {
    // Royal warm 8-bit archway chime arpeggio when entering the Snow Castle
    const notes = [NOTE.G4, NOTE.B4, NOTE.D5, NOTE.G5, NOTE.B5];
    notes.forEach((f, i) => {
      this._tone(f, i * 0.075, 0.24, 'triangle', 0.16);
      this._tone(f * 2, i * 0.075, 0.18, 'sine', 0.05);
    });
  }
}

export const audioEngine = new AudioEngine();
