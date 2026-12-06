// The Last Light — dialogue: a typewriter line queue. One job: hold the lines
// being spoken, reveal them letter by letter, and advance on click.

export class Dialogue {
  constructor() {
    this.queue = []; // lines still to speak: {speaker, text}
    this.current = null; // line on screen now
    this.shown = 0; // characters of current.text revealed
    this.charTimer = 0;
    this.done = false; // true once the queue is empty
  }

  get active() {
    return this.current !== null;
  }

  get lineComplete() {
    return this.current !== null && this.shown >= this.current.text.length;
  }

  /** Start speaking a list of lines, replacing anything on screen. */
  say(lines) {
    this.queue = lines.slice();
    this.current = this.queue.shift() ?? null;
    this.shown = 0;
    this.charTimer = 0;
    this.done = this.current === null;
  }

  /** Click on the dialogue box: finish the line, or move to the next one. */
  advance() {
    if (!this.current) return;
    if (!this.lineComplete) {
      this.shown = this.current.text.length;
      return;
    }
    this.current = this.queue.shift() ?? null;
    this.shown = 0;
    this.charTimer = 0;
    this.done = this.current === null;
  }

  /** Reveal letters over time; call every frame with seconds since last frame. */
  update(dt) {
    if (!this.current || this.lineComplete) return;
    this.charTimer += dt;
    const step = 0.018; // seconds per letter: brisk, never leaves you waiting
    while (this.charTimer >= step && this.shown < this.current.text.length) {
      this.charTimer -= step;
      this.shown += 1;
    }
  }

  /** The text currently visible, for the renderer. */
  visibleText() {
    if (!this.current) return '';
    return this.current.text.slice(0, this.shown);
  }

  /** The name of the speaker on screen, or '' when nobody speaks. */
  speaker() {
    return this.current ? this.current.speaker : '';
  }
}
