/**
 * App Bootstrap — Interactive 16-bit Christmas Gift Web App
 * Mounts CastleBackdrop, SnowCanvas, WindWhispers, Shiba Mascot ("Cún"),
 * AudioEngine toggle, Hub navigation tabs, StateMachine, and ResizeObserver.
 */

import { eventBus } from './core/eventBus.js';
import { STAGES, HUB_TABS, StateMachine } from './core/stateMachine.js';
import { bindAudioUnlock, setupViewportVars } from './core/deviceGuard.js';
import { audioEngine } from './core/audioEngine.js';

import { CastleBackdrop } from './graphics/castleBackdrop.js';
import { SnowCanvas } from './graphics/snowCanvas.js';
import { WindWhispers } from './graphics/windWhispers.js';
import { drawAudioIcon } from './graphics/pixelSprites.js';

import { MascotChat } from './features/mascot/mascotChat.js';
import { CastlePortal } from './features/castleExplore/castlePortal.js';
import { createCastleGalleryUI } from './features/castleExplore/castleGalleryUI.js';
import { createIntroBlizzardStage } from './stages/introBlizzardStage.js';
import { createBlowSnowStage } from './stages/blowSnowStage.js';
import { createMeltSugarStage } from './stages/meltSugarStage.js';
import { createLoveLetterStage } from './stages/loveLetterStage.js';
import { createPhotoboothUI } from './features/photobooth/photoboothUI.js';
import { createLuckyDrawUI } from './features/luckyDraw/luckyDrawUI.js';

function bootstrap() {
  // 1. Mobile/iPad viewport height & safe-area setup
  setupViewportVars();
  bindAudioUnlock(audioEngine);

  // 2. Grab DOM anchors
  const castleEl = document.getElementById('castle-backdrop');
  const snowEl = document.getElementById('snow-canvas');
  const windEl = document.getElementById('wind-whispers-layer');
  const stageRoot = document.getElementById('stage-root');
  const castlePortalRoot = document.getElementById('castle-portal-root');
  const mascotRoot = document.getElementById('mascot-root');
  const modalRoot = document.getElementById('modal-root');
  const hubTabsEl = document.getElementById('hub-tabs');
  const audioToggleBtn = document.getElementById('btn-audio-toggle');
  const audioIconCanvas = document.getElementById('audio-icon-canvas');

  // 3. Mount persistent pixel-art layers
  const castle = new CastleBackdrop(castleEl);
  castle.mount();

  const snow = new SnowCanvas(snowEl);
  snow.mount();

  const windWhispers = new WindWhispers(windEl);
  windWhispers.mount();

  const mascot = new MascotChat(mascotRoot);
  mascot.mount();

  // 4. Wire Audio Mute/Unmute button
  const refreshAudioIcon = () => {
    drawAudioIcon(audioIconCanvas, audioEngine.isMuted());
    audioToggleBtn.setAttribute(
      'aria-label',
      audioEngine.isMuted() ? 'Bật nhạc nền 8-bit' : 'Tắt nhạc nền 8-bit'
    );
  };
  refreshAudioIcon();

  audioToggleBtn.addEventListener('click', () => {
    audioEngine.unlock();
    const muted = audioEngine.toggleMute();
    if (!muted && !audioEngine.bgmRunning) {
      audioEngine.startBgm();
    } else if (!muted) {
      audioEngine.playClick();
    }
    refreshAudioIcon();
  });
  eventBus.on('audio:toggle', refreshAudioIcon);

  // 5. Wire State Machine (INTRO -> BLIZZARD -> BLOW -> MELT -> LETTER -> HUB)
  const machine = new StateMachine(stageRoot, {
    [STAGES.INTRO]: () => createIntroBlizzardStage(() => {
      machine.transition(STAGES.BLOW);
    }),
    [STAGES.BLOW]: () => createBlowSnowStage(() => {
      machine.transition(STAGES.MELT);
    }),
    [STAGES.MELT]: () => createMeltSugarStage(() => {
      machine.transition(STAGES.LETTER);
    }),
    [STAGES.LETTER]: () => createLoveLetterStage((tab) => {
      machine.navigateHub(tab);
    }),
    [HUB_TABS.LETTER]: () => createLoveLetterStage((tab) => {
      machine.navigateHub(tab);
    }),
    [HUB_TABS.CASTLE]: () => createCastleGalleryUI(modalRoot),
    [HUB_TABS.PHOTOBOOTH]: () => createPhotoboothUI(modalRoot),
    [HUB_TABS.LUCKYDRAW]: () => createLuckyDrawUI(modalRoot),
  });

  // 5b. Interactive golden archway portal overlaid on the White Pixel Snow Castle
  const castlePortal = new CastlePortal(castlePortalRoot, () => {
    machine.navigateHub(HUB_TABS.CASTLE);
  });
  castlePortal.mount();

  // 6. Persistent Hub Tab Bar (visible once user unlocks the Love Letter)
  const tabButtons = hubTabsEl.querySelectorAll('[data-tab]');
  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab;
      audioEngine.unlock();
      audioEngine.playClick();
      machine.navigateHub(tab);
    });
  });

  eventBus.on('stage:change', ({ unlockedHub, tab }) => {
    hubTabsEl.classList.toggle('is-hidden', !unlockedHub);
    if (unlockedHub && tab) {
      tabButtons.forEach((btn) => {
        const active = btn.dataset.tab === tab;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
    }
  });

  // 7. ResizeObserver for crisp cross-device Canvas redraws
  const onResize = () => {
    snow.resize();
    windWhispers.resize();
    castle.redraw();
  };
  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(onResize);
    ro.observe(document.documentElement);
  } else {
    window.addEventListener('resize', onResize, { passive: true });
  }

  // Expose minimal debug hook on window for easy manual testing of wind gusts
  window.__christmasGiftApp = {
    triggerFrostWind: () => windWhispers.playGust('frost'),
    triggerWarmWind: () => windWhispers.playGust('warm'),
    navigateHub: (tab) => machine.navigateHub(tab),
    getState: () => machine.getState(),
  };

  // 8. Start at Stage 0 (Welcome)
  machine.transition(STAGES.INTRO);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
