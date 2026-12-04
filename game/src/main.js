// BLENDSMITH bootstrap: build the state, wire input and rendering, and
// stage a ?shot= when one is requested. Timers exist only for the fuse
// animation (the forge glow and the miss shake clear themselves).

import {
  clearBlendSelection,
  newBlendGame,
  restartBlendGame,
  selectBlendCard,
  tryBlendFuse,
  useBlendHint,
} from './state.js';
import { createBlendRenderer } from './render.js';
import { bindBlendInput } from './input.js';
import { readBlendShotParams, stageBlendShot } from './shots.js';

const FORGE_GLOW_MS = 1800;
const RACK_SHAKE_MS = 550;

let forgeGlowTimer = null;
let rackShakeTimer = null;

function clearForgeGlowLater(renderer) {
  if (forgeGlowTimer) clearTimeout(forgeGlowTimer);
  forgeGlowTimer = setTimeout(() => {
    renderer.els.forge.classList.remove('forge-flash');
  }, FORGE_GLOW_MS);
}

function clearRackShakeLater(renderer) {
  if (rackShakeTimer) clearTimeout(rackShakeTimer);
  rackShakeTimer = setTimeout(() => {
    renderer.els.rack.classList.remove('rack-shake');
  }, RACK_SHAKE_MS);
}

// startBlendGame — create the round, renderer and input in one place.
function startBlendGame() {
  const params = readBlendShotParams();
  const seed = params ? params.seed : (Date.now() % 2147483647) || 1;
  const state = newBlendGame(seed);
  const renderer = createBlendRenderer(state);

  const actions = {
    selectCard(index) {
      selectBlendCard(state, index);
      renderer.renderAll();
    },
    fuse() {
      const result = tryBlendFuse(state);
      renderer.renderAll();
      if (result.ok) {
        renderer.flashForge();
        clearForgeGlowLater(renderer);
      } else if (result.reason === 'no-blend') {
        renderer.shakeRack();
        clearRackShakeLater(renderer);
      }
      if (state.phase === 'won' || state.phase === 'lost') {
        renderer.showEnd();
      }
    },
    hint() {
      const result = useBlendHint(state);
      renderer.renderAll();
      if (result.ok) renderer.renderHintLine();
    },
    restart() {
      restartBlendGame(state, (Date.now() % 2147483647) || 1);
      renderer.hideEnd();
      renderer.hideHowTo();
      renderer.renderAll();
    },
    openHowTo() {
      renderer.showHowTo();
    },
    closeHowTo() {
      renderer.hideHowTo();
    },
    escape() {
      const overlay = renderer.els.howtoOverlay;
      const howtoOpen = overlay.classList.contains('overlay-show');
      if (howtoOpen) {
        renderer.hideHowTo();
      } else {
        clearBlendSelection(state);
        renderer.renderAll();
      }
    },
  };

  bindBlendInput(state, renderer, actions);
  renderer.renderAll();

  if (params) {
    stageBlendShot(state, renderer, params);
  }

  return { state, renderer, actions };
}

startBlendGame();
