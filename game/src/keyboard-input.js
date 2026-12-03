// Keyboard controls: ←/→ or 1-6 pick a ring, A-Z spins that letter onto the line, ↑/↓ spin one
// notch, Space spends a hint, Esc or ? shows the rules, 0 mutes; on a card Enter plays, P starts
// a practice lock and D goes back from practice to today's daily lock.
// Every letter key belongs to the rings, so no letter is ever a shortcut during play.

export function bindKeyboard(handlers) {
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const key = e.key;
    if (handlers.overlayOpen()) {
      if (key === 'Enter') handlers.overlayEnter();
      else if (key === 'Escape') handlers.overlayClose();
      else if (key === 'p' || key === 'P') handlers.practice();
      else if (key === 'd' || key === 'D') handlers.daily();
      else return;
      e.preventDefault();
      return;
    }
    if (key === 'ArrowLeft') handlers.select(-1, true);
    else if (key === 'ArrowRight') handlers.select(1, true);
    else if (key === 'ArrowUp') handlers.notch(-1);
    else if (key === 'ArrowDown') handlers.notch(1);
    else if (/^[1-6]$/.test(key)) handlers.select(Number(key) - 1, false);
    else if (key === '?' || key === '/' || key === 'Escape') handlers.rules();
    else if (key === '0') handlers.mute();
    else if (key === ' ') handlers.hint();
    else if (/^[a-zA-Z]$/.test(key)) handlers.letter(key.toUpperCase());
    else return;
    e.preventDefault();
  });
}
