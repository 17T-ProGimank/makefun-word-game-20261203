// BLENDSMITH render: every DOM update — rack, forge flash, brew book,
// header numbers, feedback line, how-to panel and the end overlay.
//
// The renderer never changes the rules; it only paints the state that
// state.js produces, so a repaint is always safe to call after any event.

import {
  BLENDSMITH_TARGET_BLENDS,
  BLENDSMITH_TOTAL_ATTEMPTS,
  bestBrewedBlends,
} from './state.js';

// createBlendRenderer — bind the renderer to the page's element ids.
export function createBlendRenderer(state) {
  const els = {
    score: document.getElementById('score'),
    blendsCount: document.getElementById('blends-count'),
    attemptsCount: document.getElementById('attempts-count'),
    goalLine: document.getElementById('goal-line'),
    rack: document.getElementById('rack'),
    forge: document.getElementById('forge'),
    forgeWord: document.getElementById('forge-word'),
    forgeClue: document.getElementById('forge-clue'),
    feedback: document.getElementById('feedback'),
    brewedList: document.getElementById('brewed-list'),
    brewedEmpty: document.getElementById('brewed-empty'),
    btnFuse: document.getElementById('btn-fuse'),
    btnHint: document.getElementById('btn-hint'),
    btnHowto: document.getElementById('btn-howto'),
    btnRestart: document.getElementById('btn-restart'),
    howtoOverlay: document.getElementById('howto-overlay'),
    btnCloseHowto: document.getElementById('btn-close-howto'),
    endOverlay: document.getElementById('end-overlay'),
    endTitle: document.getElementById('end-title'),
    endSub: document.getElementById('end-sub'),
    endScore: document.getElementById('end-score'),
    endBlends: document.getElementById('end-blends'),
    endBest: document.getElementById('end-best'),
    btnAgain: document.getElementById('btn-again'),
  };

  function renderBlendHeader() {
    els.score.textContent = String(state.score);
    els.blendsCount.textContent = `${state.brewed.length}/${BLENDSMITH_TARGET_BLENDS}`;
    els.attemptsCount.textContent = `${state.attemptsLeft}/${BLENDSMITH_TOTAL_ATTEMPTS}`;
    els.attemptsCount.classList.toggle('low', state.attemptsLeft <= 3);
    els.goalLine.textContent =
      `Goal: brew ${BLENDSMITH_TARGET_BLENDS} blends before your ` +
      `${BLENDSMITH_TOTAL_ATTEMPTS} fuse attempts run out.`;
  }

  function renderBlendRack() {
    els.rack.innerHTML = '';
    state.rack.forEach((word, index) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'rack-card';
      card.dataset.index = String(index);
      card.setAttribute('aria-label', `Card ${index + 1}: ${word}`);
      if (state.selected.includes(index)) card.classList.add('selected');
      if (state.phase !== 'playing') card.disabled = true;
      const key = document.createElement('span');
      key.className = 'card-key';
      key.textContent = String(index + 1);
      const label = document.createElement('span');
      label.className = 'card-word';
      label.textContent = word;
      card.appendChild(key);
      card.appendChild(label);
      els.rack.appendChild(card);
    });
    els.btnFuse.disabled =
      state.phase !== 'playing' || state.selected.length !== 2;
    els.btnHint.disabled = state.phase !== 'playing';
  }

  function renderBlendForge() {
    if (state.lastFuse) {
      els.forge.classList.add('lit');
      els.forgeWord.textContent = state.lastFuse.word;
      els.forgeClue.textContent = `${state.lastFuse.a} + ${state.lastFuse.b} — ${state.lastFuse.clue} (+${state.lastFuse.points})`;
    } else {
      els.forge.classList.remove('lit');
      els.forgeWord.textContent = '—';
      els.forgeClue.textContent =
        'The forge is cold. Fuse two cards to spark it.';
    }
  }

  function renderBlendBrewBook() {
    els.brewedList.innerHTML = '';
    if (state.brewed.length === 0) {
      els.brewedEmpty.hidden = false;
      return;
    }
    els.brewedEmpty.hidden = true;
    state.brewed.forEach((brewed, i) => {
      const item = document.createElement('li');
      const num = document.createElement('span');
      num.className = 'brew-num';
      num.textContent = `${i + 1}.`;
      const word = document.createElement('b');
      word.textContent = brewed.word;
      const clue = document.createElement('span');
      clue.className = 'brew-clue';
      clue.textContent = ` — ${brewed.clue}`;
      const pts = document.createElement('span');
      pts.className = 'brew-points';
      pts.textContent = ` +${brewed.points}`;
      item.appendChild(num);
      item.appendChild(word);
      item.appendChild(clue);
      item.appendChild(pts);
      els.brewedList.appendChild(item);
    });
  }

  function renderBlendFeedback() {
    els.feedback.textContent = state.feedback.text;
    els.feedback.className = `feedback-${state.feedback.kind}`;
  }

  function renderBlendHintLine() {
    if (state.hint) {
      els.feedback.textContent = `Hint (−${state.hint.cost} pts): ${state.hint.clue}`;
      els.feedback.className = 'feedback-info';
    }
  }

  function showBlendHowTo() {
    els.howtoOverlay.classList.remove('overlay-hidden');
    els.howtoOverlay.classList.add('overlay-show');
  }

  function hideBlendHowTo() {
    els.howtoOverlay.classList.add('overlay-hidden');
    els.howtoOverlay.classList.remove('overlay-show');
  }

  function showBlendEnd() {
    const won = state.phase === 'won';
    els.endTitle.textContent = won
      ? 'MASTER BLENDSMITH!'
      : 'THE FORGE GOES COLD';
    els.endSub.textContent = won
      ? `All ${BLENDSMITH_TARGET_BLENDS} blends brewed — the forge sings your name.`
      : `You brewed ${state.brewed.length} of ${BLENDSMITH_TARGET_BLENDS} blends before the attempts ran out.`;
    els.endScore.textContent = String(state.score);
    els.endBlends.textContent = `${state.brewed.length}/${BLENDSMITH_TARGET_BLENDS}`;
    const best = bestBrewedBlends(state, 3);
    els.endBest.innerHTML = '';
    if (best.length === 0) {
      const none = document.createElement('li');
      none.textContent = 'No blends brewed this round.';
      els.endBest.appendChild(none);
    } else {
      best.forEach((brewed) => {
        const item = document.createElement('li');
        const word = document.createElement('b');
        word.textContent = brewed.word;
        const clue = document.createElement('span');
        clue.textContent = ` — ${brewed.clue} (+${brewed.points})`;
        item.appendChild(word);
        item.appendChild(clue);
        els.endBest.appendChild(item);
      });
    }
    els.endOverlay.classList.remove('overlay-hidden');
    els.endOverlay.classList.add('overlay-show');
  }

  function hideBlendEnd() {
    els.endOverlay.classList.add('overlay-hidden');
    els.endOverlay.classList.remove('overlay-show');
  }

  function flashBlendForge() {
    els.forge.classList.remove('forge-flash');
    void els.forge.offsetWidth;
    els.forge.classList.add('forge-flash');
  }

  function shakeBlendRack() {
    els.rack.classList.remove('rack-shake');
    void els.rack.offsetWidth;
    els.rack.classList.add('rack-shake');
  }

  function renderAllBlend() {
    renderBlendHeader();
    renderBlendRack();
    renderBlendForge();
    renderBlendBrewBook();
    renderBlendFeedback();
  }

  return {
    els,
    renderAll: renderAllBlend,
    renderHeader: renderBlendHeader,
    renderRack: renderBlendRack,
    renderForge: renderBlendForge,
    renderBrewBook: renderBlendBrewBook,
    renderFeedback: renderBlendFeedback,
    renderHintLine: renderBlendHintLine,
    showHowTo: showBlendHowTo,
    hideHowTo: hideBlendHowTo,
    showEnd: showBlendEnd,
    hideEnd: hideBlendEnd,
    flashForge: flashBlendForge,
    shakeRack: shakeBlendRack,
  };
}
