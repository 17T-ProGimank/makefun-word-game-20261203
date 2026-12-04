// BLENDSMITH input: mouse clicks and keyboard for the whole round.
//
// Keys: 1–8 select a rack card, Enter fuses the pair, H asks for a hint,
// R restarts the round, Esc clears the selection (or closes the panels).

// bindBlendInput — wire every control to the actions main.js provides.
export function bindBlendInput(state, renderer, actions) {
  const { els } = renderer;

  els.rack.addEventListener('click', (event) => {
    const card = event.target.closest('.rack-card');
    if (!card) return;
    actions.selectCard(Number(card.dataset.index));
  });

  els.btnFuse.addEventListener('click', () => actions.fuse());
  els.btnHint.addEventListener('click', () => actions.hint());
  els.btnHowto.addEventListener('click', () => actions.openHowTo());
  els.btnRestart.addEventListener('click', () => actions.restart());
  els.btnCloseHowto.addEventListener('click', () => actions.closeHowTo());
  els.btnAgain.addEventListener('click', () => actions.restart());

  els.howtoOverlay.addEventListener('click', (event) => {
    if (event.target === els.howtoOverlay) actions.closeHowTo();
  });
  els.endOverlay.addEventListener('click', (event) => {
    if (event.target === els.endOverlay) actions.restart();
  });

  document.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;
    if (key >= '1' && key <= '8') {
      event.preventDefault();
      actions.selectCard(Number(key) - 1);
      return;
    }
    if (key === 'Enter') {
      event.preventDefault();
      if (state.phase !== 'playing') {
        actions.restart();
      } else {
        actions.fuse();
      }
      return;
    }
    if (key === 'h' || key === 'H') {
      event.preventDefault();
      actions.hint();
      return;
    }
    if (key === 'r' || key === 'R') {
      event.preventDefault();
      actions.restart();
      return;
    }
    if (key === 'Escape') {
      event.preventDefault();
      actions.escape();
    }
  });
}
