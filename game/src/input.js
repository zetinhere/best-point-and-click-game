// The Last Light — input: mouse, touch and keyboard. One job: turn a player's
// pointer and keys into game clicks, hover and cursor changes. It owns no
// rules; every click goes to game.clickAt, every key to a small local map.

import { VIEW } from './config.js';

export class Input {
  constructor(canvas, game, sound, onRestart) {
    this.canvas = canvas;
    this.game = game;
    this.sound = sound;
    this.onRestart = onRestart; // called when the ending panel is clicked
    this.lastClickAt = 0;
    this.lastClickSpot = null;
    this.tabIndex = -1;
    this.bind();
  }

  bind() {
    const canvas = this.canvas;
    canvas.addEventListener('pointermove', (event) => {
      const point = this.toCanvas(event);
      this.game.cursor = { x: point.x, y: point.y, visible: true };
      const spot = this.game.screen === 'play' && !this.game.dialogue.active
        ? this.game.hotspotAt(point.x, point.y)
        : null;
      this.game.hover = spot ? spot.id : null;
      canvas.style.cursor = spot ? 'pointer' : 'default';
    });
    canvas.addEventListener('pointerleave', () => {
      this.game.cursor.visible = false;
      this.game.hover = null;
    });
    canvas.addEventListener('pointerdown', (event) => {
      this.sound.unlock();
      const point = this.toCanvas(event);
      const now = performance.now();
      const spot = this.game.screen === 'play' ? this.game.hotspotAt(point.x, point.y) : null;
      // A second quick click on the same hotspot skips the walk: the answer
      // comes at once, which is what the feel criterion asks for.
      const instant = spot !== null && this.lastClickSpot === spot.id && now - this.lastClickAt < 450;
      this.lastClickAt = now;
      this.lastClickSpot = spot ? spot.id : null;
      if (this.game.screen === 'ending') {
        this.onRestart();
        return;
      }
      // The sound toggle, top right.
      if (point.x >= VIEW.width - 66 && point.x <= VIEW.width - 16 && point.y >= 14 && point.y <= 48) {
        this.game.muted = !this.game.muted;
        this.sound.setMuted(this.game.muted);
        return;
      }
      this.game.clickAt(point.x, point.y, instant);
    });
    window.addEventListener('keydown', (event) => {
      if (event.key === 'm' || event.key === 'M') {
        this.game.muted = !this.game.muted;
        this.sound.setMuted(this.game.muted);
        return;
      }
      if (this.game.screen !== 'play') {
        if (event.key === 'Enter' && this.game.screen === 'title') this.game.startPlay();
        return;
      }
      if (event.key === 'Escape') {
        if (this.game.dialogue.active) this.game.dialogue.advance();
        else this.game.selected = null;
        return;
      }
      if (event.key === 'Tab') {
        event.preventDefault();
        // Cycle the hotspots: keyboard players get the same game.
        const spots = this.game.hotspots();
        this.tabIndex = (this.tabIndex + 1) % spots.length;
        this.game.hover = spots[this.tabIndex].id;
        return;
      }
      if (event.key === 'Enter' && this.game.hover) {
        const spot = this.game.hotspots().find((s) => s.id === this.game.hover);
        if (spot) this.game.goAndDo(spot, this.game.selected, false);
      }
      if (event.key >= '1' && event.key <= '4') {
        const index = Number(event.key) - 1;
        const id = this.game.inventory[index];
        if (id) this.game.selected = this.game.selected === id ? null : id;
      }
    });
  }

  /** Pointer coordinates, scaled into the canvas's 1280x800 space. */
  toCanvas(event) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
      y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
    };
  }
}
