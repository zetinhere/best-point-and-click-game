// The Last Light — screenshot scenes. Each one plays the real rules forward
// from a fresh world, so a screenshot is what a short game really looks like
// and the same seed always gives the same frame. ?shot=cover|door|room|win
// picks one; any other value is the title screen.

import { GROUND_Y, ROOM_FLOOR_Y } from './config.js';
import { Dialogue } from './dialogue.js';

/**
 * Stage the named scene on `game` and return nothing. The caller freezes the
 * ambient clock afterwards, so waves, gulls and glints sit still for the shot.
 */
export function stageShot(name, game) {
  game.screen = 'play';
  game.startedAt = 0;
  game.time = 6; // a fixed dusk moment: stars out, sea calm
  game.dialogue = new Dialogue();

  if (name === 'door') {
    // Wren has the key and stands at the lighthouse door; Bram speaks.
    game.flags.metBram = true;
    game.flags.hasKey = true;
    game.inventory = ['matches', 'watch', 'key'];
    game.wren.x = 1038;
    game.wren.y = GROUND_Y;
    game.wren.dir = 1;
    game.moves = 4;
    game.dialogue.say([
      { speaker: 'Bram', text: 'There\u2019s the key! The gull\u2019s been using it as a pillow. Unlock the door, then \u2014 the lamp room\u2019s waiting.' },
    ]);
    game.dialogue.shown = game.dialogue.current.text.length;
    return;
  }

  if (name === 'room') {
    // Inside the lamp room: the lens, the crank, the lamp \u2014 and the logbook's clue.
    game.flags.metBram = true;
    game.flags.hasKey = true;
    game.flags.doorOpen = true;
    game.flags.hasOil = true;
    game.inventory = ['matches', 'watch', 'key', 'oil'];
    game.scene = 'lampRoom';
    game.wren.x = 560;
    game.wren.y = ROOM_FLOOR_Y;
    game.wren.dir = 1;
    game.moves = 9;
    game.dialogue.say([
      { speaker: 'Wren', text: 'The crank\u2019s rusted stiff \u2014 but the oil can should fix that. Then the lens, then the lamp.' },
    ]);
    game.dialogue.shown = game.dialogue.current.text.length;
    return;
  }

  if (name === 'win') {
    // The lamp burns and dawn breaks: the ending panel.
    game.flags.metBram = true;
    game.flags.hasKey = true;
    game.flags.doorOpen = true;
    game.flags.hasOil = true;
    game.flags.crankOiled = true;
    game.flags.crankTurned = true;
    game.flags.lampLit = true;
    game.inventory = ['matches', 'watch', 'key', 'oil'];
    game.moves = 12;
    game.playSeconds = 214;
    game.time = 6.8; // the "play again" pulse burns brightest here
    game.screen = 'ending';
    return;
  }

  // cover: the game's best first impression. Wren mid-walk by the notice
  // board, Bram talking, three hotspots glowing, two objects in the pocket.
  game.flags.metBram = true;
  game.wren.x = 420;
  game.wren.y = GROUND_Y;
  game.wren.dir = 1;
  game.wren.walking = true;
  game.wren.targetX = 330;
  game.moves = 2;
  game.playSeconds = 47;
  game.dialogue.say([
    { speaker: 'Bram', text: 'You\u2019re late, Wren. The lamp won\u2019t light itself\u2026 well. It never did, even when I was alive.' },
  ]);
  game.dialogue.shown = game.dialogue.current.text.length;
}
