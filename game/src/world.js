// The Last Light — the rules: scenes, walking, inventory, the puzzle chain and
// the win. One job: decide what happens when the player clicks. It draws
// nothing and touches no DOM, so the logic can be driven by tests or by shots.

import { GROUND_Y, ROOM_FLOOR_Y, VIEW, HOTSPOTS, ITEMS, bramLines, LOOK_TEXT, USE_TEXT } from './config.js';
import { Dialogue } from './dialogue.js';
import { mulberry32, range } from './random.js';

const WALK_SPEED = 280; // pixels per second: brisk, never leaves you waiting
const ARRIVE_EPSILON = 4;

export class Game {
  constructor(seed = 1) {
    this.reset(seed);
  }

  /** Start a fresh night, keeping the same object so input stays wired. */
  reset(seed = 1) {
    this.seed = seed;
    this.rng = mulberry32(seed);
    this.screen = 'title'; // title | play | ending
    this.scene = 'exterior'; // exterior | lampRoom
    this.time = 0; // ambient clock, seconds
    this.wren = { x: 560, y: GROUND_Y, dir: 1, targetX: null, walking: false };
    this.inventory = ['matches', 'watch'];
    this.selected = null; // id of the inventory item armed for use, or null
    this.flags = {
      metBram: false, hasKey: false, doorOpen: false, hasOil: false,
      crankOiled: false, crankTurned: false, lampLit: false,
    };
    this.dialogue = new Dialogue();
    this.moves = 0; // hotspot activations: the ending is scored on this
    this.startedAt = null; // seconds on the ambient clock when play began
    this.playSeconds = 0;
    this.beamT = 0; // seconds since the lamp was lit
    this.hover = null; // hotspot id under the cursor, or null
    this.hoverLabel = '';
    this.cursor = { x: 0, y: 0, visible: false };
    this.muted = false;
    this.events = []; // sounds / flashes the renderer and audio pick up, then clear
    this.gulls = [];
    for (let i = 0; i < 3; i += 1) {
      this.gulls.push({
        x: range(this.rng, 0, VIEW.width), y: range(this.rng, 50, 200),
        speed: range(this.rng, 24, 46), phase: range(this.rng, 0, Math.PI * 2),
      });
    }
    this.starField = [];
    for (let i = 0; i < 90; i += 1) {
      this.starField.push({
        x: range(this.rng, 0, VIEW.width), y: range(this.rng, 0, 320),
        r: range(this.rng, 0.6, 1.8), twinkle: range(this.rng, 0, Math.PI * 2),
      });
    }
    this.motes = [];
    for (let i = 0; i < 26; i += 1) {
      this.motes.push({
        x: range(this.rng, 0, VIEW.width), y: range(this.rng, 400, 560),
        speed: range(this.rng, 4, 12), phase: range(this.rng, 0, Math.PI * 2),
      });
    }
  }

  // ---- scene helpers -------------------------------------------------------

  floorY() {
    return this.scene === 'lampRoom' ? ROOM_FLOOR_Y : GROUND_Y;
  }

  hotspots() {
    return HOTSPOTS[this.scene];
  }

  hotspotAt(x, y) {
    for (const spot of this.hotspots()) {
      if (x >= spot.x && x <= spot.x + spot.w && y >= spot.y && y <= spot.y + spot.h) return spot;
    }
    return null;
  }

  itemName(id) {
    return ITEMS[id] ? ITEMS[id].name : id;
  }

  // ---- input ---------------------------------------------------------------

  /** A click at canvas coordinates. `instant` (double-click) skips the walk. */
  clickAt(x, y, instant = false) {
    if (this.screen === 'title') {
      this.startPlay();
      return;
    }
    if (this.screen === 'ending') return; // the ending panel has its own button

    // A line is on screen: the click belongs to the dialogue.
    if (this.dialogue.active) {
      this.dialogue.advance();
      this.events.push('blip');
      return;
    }

    // Inventory strip: pick an item up, or put it back down.
    const slot = this.inventorySlotAt(x, y);
    if (slot) {
      this.selected = this.selected === slot ? null : slot;
      this.events.push('blip');
      return;
    }

    const spot = this.hotspotAt(x, y);
    if (spot) {
      this.goAndDo(spot, this.selected, instant);
      return;
    }

    // Empty ground: walk there. A selected item is put away first.
    this.selected = null;
    const floor = this.floorY();
    const targetX = Math.max(40, Math.min(VIEW.width - 40, x));
    this.wren.targetX = targetX;
    this.wren.walking = true;
    this.wren.dir = targetX >= this.wren.x ? 1 : -1;
    this.pending = null;
    void floor;
  }

  /** Walk to a hotspot, then do its thing (at once when `instant`). */
  goAndDo(spot, itemId, instant) {
    const action = () => this.activate(spot, itemId);
    if (instant) {
      this.wren.x = spot.walkTo.x;
      this.wren.y = this.floorY();
      this.wren.targetX = null;
      this.wren.walking = false;
      this.selected = null;
      action();
      return;
    }
    this.wren.targetX = spot.walkTo.x;
    this.wren.walking = true;
    this.wren.dir = spot.walkTo.x >= this.wren.x ? 1 : -1;
    this.pending = action;
    this.selected = null;
  }

  /** The hotspot's own action, with or without an item in hand. */
  activate(spot, itemId) {
    this.moves += 1;
    this.events.push('step');
    if (itemId) {
      this.useItemOn(itemId, spot);
      return;
    }
    switch (spot.id) {
      case 'door': {
        if (this.flags.doorOpen) {
          this.enterLampRoom();
        } else {
          this.think(LOOK_TEXT.doorLocked);
        }
        break;
      }
      case 'bram': {
        const first = !this.flags.metBram;
        this.flags.metBram = true;
        this.dialogue.say(bramLines(this.flags));
        this.events.push(first ? 'greet' : 'talk');
        break;
      }
      case 'board': this.think(LOOK_TEXT.board); break;
      case 'crate': {
        if (!this.flags.hasOil) {
          this.flags.hasOil = true;
          this.inventory.push('oil');
          this.think(LOOK_TEXT.crate);
          this.events.push('pickup');
        } else {
          this.think(LOOK_TEXT.crateEmpty);
        }
        break;
      }
      case 'nest': {
        if (!this.flags.hasKey) {
          this.flags.hasKey = true;
          this.inventory.push('key');
          this.think(LOOK_TEXT.nest);
          this.events.push('pickup');
        } else {
          this.think(LOOK_TEXT.nestEmpty);
        }
        break;
      }
      case 'boat': this.think(LOOK_TEXT.boat); break;
      case 'lens': {
        this.think(this.flags.crankTurned ? LOOK_TEXT.lensTurning : LOOK_TEXT.lens);
        break;
      }
      case 'crank': {
        if (!this.flags.crankOiled) {
          this.think(LOOK_TEXT.crankStuck);
        } else if (!this.flags.crankTurned) {
          this.flags.crankTurned = true;
          this.think(LOOK_TEXT.crankReady);
          this.events.push('crank');
        } else {
          this.think(LOOK_TEXT.lensTurning);
        }
        break;
      }
      case 'lamp': {
        if (this.flags.lampLit) this.think(LOOK_TEXT.lampLit);
        else if (!this.flags.crankTurned) this.think(LOOK_TEXT.lampDark);
        else this.think('The lamp is ready \u2014 it only wants a match.');
        break;
      }
      case 'logbook': this.think(LOOK_TEXT.logbook); break;
      case 'portrait': this.think(LOOK_TEXT.portrait); break;
      case 'window': this.think(LOOK_TEXT.window); break;
      case 'stairs': this.leaveLampRoom(); break;
      default: this.think('Nothing here answers back.');
    }
  }

  /** Using an inventory item on a hotspot: the story decides, not the pairing. */
  useItemOn(itemId, spot) {
    switch (itemId) {
      case 'key': {
        if (spot.id === 'door' && !this.flags.doorOpen) {
          this.flags.doorOpen = true;
          this.think(USE_TEXT.keyOnDoor);
          this.events.push('unlock');
        } else if (spot.id === 'door') {
          this.enterLampRoom();
        } else {
          this.think(USE_TEXT.keyElsewhere);
        }
        break;
      }
      case 'matches': {
        if (spot.id === 'lamp') {
          if (this.flags.crankTurned && !this.flags.lampLit) {
            this.flags.lampLit = true;
            this.beamT = 0;
            this.think(USE_TEXT.matchesOnLamp);
            this.events.push('light');
          } else if (this.flags.lampLit) {
            this.think(LOOK_TEXT.lampLit);
          } else {
            this.think(LOOK_TEXT.lampDark);
          }
        } else if (spot.id === 'door') {
          this.think(USE_TEXT.matchesOnDoor);
        } else if (spot.id === 'boat' || spot.id === 'window') {
          this.think(USE_TEXT.matchesOnSea);
        } else {
          this.think(USE_TEXT.matchesElsewhere);
        }
        break;
      }
      case 'oil': {
        if (spot.id === 'crank' && !this.flags.crankOiled) {
          this.flags.crankOiled = true;
          this.think(USE_TEXT.oilOnCrank);
          this.events.push('oil');
        } else if (spot.id === 'door') {
          this.think(USE_TEXT.oilOnDoor);
        } else {
          this.think(USE_TEXT.oilElsewhere);
        }
        break;
      }
      case 'watch': {
        this.think(USE_TEXT.watchAnywhere);
        break;
      }
      default: this.think('That doesn\u2019t work here.');
    }
  }

  /** Wren's own thought, spoken in the dialogue box. */
  think(text) {
    this.dialogue.say([{ speaker: 'Wren', text }]);
  }

  // ---- scene changes --------------------------------------------------------

  startPlay() {
    this.screen = 'play';
    this.startedAt = this.time;
    this.events.push('start');
  }

  enterLampRoom() {
    this.scene = 'lampRoom';
    this.wren.x = 120;
    this.wren.y = ROOM_FLOOR_Y;
    this.wren.targetX = null;
    this.wren.walking = false;
    this.hover = null;
    this.events.push('door');
  }

  leaveLampRoom() {
    this.scene = 'exterior';
    this.wren.x = 1038;
    this.wren.y = GROUND_Y;
    this.wren.targetX = null;
    this.wren.walking = false;
    this.hover = null;
    this.events.push('door');
  }

  // ---- inventory hit test --------------------------------------------------

  inventorySlotAt(x, y) {
    const stripY = VIEW.height - 96;
    if (y < stripY + 10 || y > stripY + 86) return null;
    for (let i = 0; i < this.inventory.length; i += 1) {
      const slotX = 24 + i * 92;
      if (x >= slotX && x <= slotX + 80) return this.inventory[i];
    }
    return null;
  }

  // ---- ending ---------------------------------------------------------------

  stars() {
    if (this.moves <= 14) return 3;
    if (this.moves <= 20) return 2;
    return 1;
  }

  // ---- per-frame update ------------------------------------------------------

  update(dt) {
    this.time += dt;
    if (this.screen === 'play' && this.startedAt !== null) this.playSeconds = this.time - this.startedAt;
    this.dialogue.update(dt);

    // Walk toward the target; on arrival, do the pending action at once.
    if (this.wren.walking && this.wren.targetX !== null) {
      const dx = this.wren.targetX - this.wren.x;
      const step = WALK_SPEED * dt;
      if (Math.abs(dx) <= Math.max(step, ARRIVE_EPSILON)) {
        this.wren.x = this.wren.targetX;
        this.wren.targetX = null;
        this.wren.walking = false;
        if (this.pending) {
          const action = this.pending;
          this.pending = null;
          action();
        }
      } else {
        this.wren.x += Math.sign(dx) * step;
        this.wren.dir = Math.sign(dx);
      }
    }

    // The lamp's beam warms up, then the night ends.
    if (this.flags.lampLit && this.screen === 'play') {
      this.beamT += dt;
      if (this.beamT > 2.5) this.screen = 'ending';
    }

    // Gulls drift across the sky and wrap around.
    for (const gull of this.gulls) {
      gull.x += gull.speed * dt;
      if (gull.x > VIEW.width + 40) gull.x = -40;
    }
  }
}
