// Screenshot staging for EMBERLEX: a deterministic `?shot=` parameter that
// puts the game into a real, rendered state for screenshots. The staged
// states are produced by the game itself (game.stage), so every screenshot
// is a genuine frame of the app, never a mock-up.
//   ?shot=title  — title screen with the rules and mode picker
//   ?shot=play   — mid-game: chain x3, a half-built word, one fuse nearly out
//   ?shot=chain  — hot streak: chain x5, QUENCH banked, a long word half-built
//   ?shot=over   — game-over screen with final stats
//   &seed=N      — optional seed for the tray (default 7)
//   &freeze=1    — pause the fuse drain so the staged frame never changes
export function readShotParams() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return null;
  const seed = Number(params.get('seed') ?? '7');
  return {
    shot,
    seed: Number.isFinite(seed) ? seed : 7,
    freeze: params.get('freeze') === '1',
  };
}
