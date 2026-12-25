/**
 * State Machine controlling the full gift flow:
 * INTRO -> BLIZZARD -> BLOW -> MELT -> LETTER -> HUB (letter | photobooth | luckydraw)
 */

import { eventBus } from './eventBus.js';

export const STAGES = Object.freeze({
  INTRO: 'INTRO',
  BLIZZARD: 'BLIZZARD',
  BLOW: 'BLOW',
  MELT: 'MELT',
  LETTER: 'LETTER',
  HUB: 'HUB',
});

export const HUB_TABS = Object.freeze({
  LETTER: 'letter',
  CASTLE: 'castle',
  PHOTOBOOTH: 'photobooth',
  LUCKYDRAW: 'luckydraw',
});

export class StateMachine {
  /**
   * @param {HTMLElement} stageRoot
   * @param {Record<string, () => { mount: (el: HTMLElement, ctx?: any) => void, unmount: () => void }>} stageFactories
   */
  constructor(stageRoot, stageFactories) {
    this.stageRoot = stageRoot;
    this.stageFactories = stageFactories;
    this.currentState = null;
    this.currentHubTab = HUB_TABS.LETTER;
    this.activeInstance = null;
    this.unlockedHub = false;
  }

  /**
   * Transition to a main stage or Hub tab.
   * @param {string} nextState
   * @param {object} [options]
   */
  transition(nextState, options = {}) {
    const prevState = this.currentState;

    // Unmount previous view cleanly so rAF loops, listeners, mic & camera tracks stop
    this._unmountCurrent();

    this.currentState = nextState;

    if (nextState === STAGES.LETTER || nextState === STAGES.HUB) {
      this.unlockedHub = true;
    }

    const viewKey = nextState === STAGES.HUB
      ? (options.tab || this.currentHubTab || HUB_TABS.LETTER)
      : nextState;

    if (nextState === STAGES.HUB) {
      this.currentHubTab = viewKey;
    } else if (nextState === STAGES.LETTER) {
      this.currentHubTab = HUB_TABS.LETTER;
    }

    const factory = this.stageFactories[viewKey];
    if (!factory) {
      console.error(`[StateMachine] Unknown stage factory: ${viewKey}`);
      return;
    }

    this.stageRoot.innerHTML = '';
    const instance = factory();
    this.activeInstance = instance;
    instance.mount(this.stageRoot, {
      from: prevState,
      ...options,
    });

    eventBus.emit('stage:change', {
      from: prevState,
      to: nextState,
      tab: this.unlockedHub ? this.currentHubTab : null,
      unlockedHub: this.unlockedHub,
    });
  }

  /**
   * Switch between Hub tabs (Lá thư / Photobooth / Bốc thăm).
   * @param {'letter' | 'photobooth' | 'luckydraw'} tab
   * @param {object} [options]
   */
  navigateHub(tab, options = {}) {
    if (!Object.values(HUB_TABS).includes(tab)) return;
    this.currentHubTab = tab;
    this.transition(STAGES.HUB, { ...options, tab });
    eventBus.emit('hub:navigate', { tab });
  }

  getState() {
    return this.currentState;
  }

  getHubTab() {
    return this.currentHubTab;
  }

  _unmountCurrent() {
    if (this.activeInstance && typeof this.activeInstance.unmount === 'function') {
      try {
        this.activeInstance.unmount();
      } catch (err) {
        console.error('[StateMachine] Error unmounting stage:', err);
      }
    }
    this.activeInstance = null;
  }

  destroy() {
    this._unmountCurrent();
    this.stageRoot.innerHTML = '';
  }
}
