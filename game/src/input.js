// input.js — keyboard + mouse, plus the ?shot= query used to stage
// deterministic screenshot scenes (real renders of the game itself).

export class Input {
  constructor() {
    this.keys = new Set();
    this.pressed = new Set(); // keys pressed since last poll
    this.mouseClicked = false;
    this.mouseX = 0;
    this.mouseY = 0;
    window.addEventListener('keydown', (e) => {
      if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('mousedown', (e) => {
      this.mouseClicked = true;
      this.mouseX = e.clientX;
      this.mouseY = e.clientY;
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.pressed.clear();
    });
  }

  down(code) {
    return this.keys.has(code);
  }

  // True once per physical press; callers drain it each frame.
  wasPressed(code) {
    return this.pressed.has(code);
  }

  jumpPressed() {
    return (
      this.wasPressed('Space') ||
      this.wasPressed('ArrowUp') ||
      this.wasPressed('KeyW') ||
      this.mouseClicked
    );
  }

  slidePressed() {
    return this.wasPressed('ArrowDown') || this.wasPressed('KeyS');
  }

  hidePressed() {
    return this.wasPressed('KeyH');
  }

  endFrame() {
    this.pressed.clear();
    this.mouseClicked = false;
  }
}

// Read ?shot=title|play|kitchen|caught|escaped&seed=7 from the URL.
// Returns null when the page is played normally.
export function shotFromUrl() {
  const q = new URLSearchParams(window.location.search);
  const shot = q.get('shot');
  if (!shot) return null;
  const seed = Number.parseInt(q.get('seed') || '7', 10) || 7;
  return { shot, seed };
}
