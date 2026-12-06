// The Last Light — game data: scenes, hotspots, items and every line of dialogue.
// One job: hold the game's content so world.js (rules) and render.js (painting) stay clean.

export const VIEW = { width: 1280, height: 800 };
export const GROUND_Y = 560; // where Wren's feet walk on the exterior cliff
export const ROOM_FLOOR_Y = 560; // where Wren's feet walk in the lamp room

export const PALETTE = {
  skyTop: '#141c38',
  skyMid: '#3a3560',
  skyHorizon: '#e88a5a',
  seaDeep: '#16324a',
  seaLight: '#2e5d7a',
  cliff: '#4a3a52',
  cliffDark: '#372a3e',
  stone: '#8d7f8a',
  stoneDark: '#6b5f68',
  tower: '#e8dcc8',
  towerShade: '#c9b99e',
  roof: '#7a2e2e',
  lampGlow: '#ffcf6e',
  lampCore: '#fff3c4',
  wood: '#6e4a2f',
  woodDark: '#54371f',
  wrenCoat: '#b3372e',
  wrenCap: '#e8b93c',
  bramGhost: '#cfe4ef',
  dialogueBg: 'rgba(16, 20, 38, 0.92)',
  dialogueLine: '#e8dcc8',
  inventoryBg: '#1d2340',
  inventorySlot: '#2a3160',
  gold: '#e8b93c',
};

// Every item the player can carry. The strip always shows at least the two the
// player starts with: Matches and the Pocket Watch.
export const ITEMS = {
  matches: { id: 'matches', name: 'Matches', blurb: 'A box of matches, nearly full.' },
  watch: { id: 'watch', name: 'Pocket Watch', blurb: "Father's watch. It still ticks." },
  key: { id: 'key', name: 'Brass Key', blurb: 'Heavy, green at the edges. Smells of gull.' },
  oil: { id: 'oil', name: 'Oil Can', blurb: 'Lamp oil, for stiff cranks and cold nights.' },
};

// A hotspot: a rectangle in its scene, a label, and what happens when Wren
// reaches it (or uses an item on it). `walkTo` is where her feet stop.
export const HOTSPOTS = {
  exterior: [
    {
      id: 'door', label: 'Lighthouse Door', x: 986, y: 430, w: 104, h: 130,
      walkTo: { x: 1038, y: GROUND_Y }, glow: '#ffcf6e',
    },
    {
      id: 'bram', label: 'Old Bram', x: 236, y: 415, w: 96, h: 145,
      walkTo: { x: 330, y: GROUND_Y }, glow: '#cfe4ef',
    },
    {
      id: 'board', label: 'Notice Board', x: 96, y: 400, w: 118, h: 160,
      walkTo: { x: 160, y: GROUND_Y }, glow: '#e8b93c',
    },
    {
      id: 'crate', label: 'Supply Crate', x: 420, y: 500, w: 92, h: 60,
      walkTo: { x: 466, y: GROUND_Y }, glow: '#e8b93c',
    },
    {
      id: 'nest', label: "Gull's Nest", x: 690, y: 400, w: 110, h: 80,
      walkTo: { x: 745, y: GROUND_Y }, glow: '#e8b93c',
    },
    {
      id: 'boat', label: 'Rowboat', x: 812, y: 470, w: 150, h: 90,
      walkTo: { x: 887, y: GROUND_Y }, glow: '#7fb8c9',
    },
  ],
  lampRoom: [
    {
      id: 'lens', label: 'The Great Lens', x: 560, y: 150, w: 180, h: 290,
      walkTo: { x: 650, y: ROOM_FLOOR_Y }, glow: '#ffcf6e',
    },
    {
      id: 'crank', label: 'Lens Crank', x: 880, y: 368, w: 120, h: 162,
      walkTo: { x: 940, y: ROOM_FLOOR_Y }, glow: '#e8b93c',
    },
    {
      id: 'lamp', label: 'The Lamp', x: 610, y: 90, w: 80, h: 70,
      walkTo: { x: 650, y: ROOM_FLOOR_Y }, glow: '#ffcf6e',
    },
    {
      id: 'logbook', label: "Bram's Logbook", x: 140, y: 470, w: 170, h: 90,
      walkTo: { x: 225, y: ROOM_FLOOR_Y }, glow: '#e8b93c',
    },
    {
      id: 'portrait', label: "Bram's Portrait", x: 330, y: 120, w: 110, h: 130,
      walkTo: { x: 385, y: ROOM_FLOOR_Y }, glow: '#cfe4ef',
    },
    {
      id: 'window', label: 'Sea Window', x: 1030, y: 110, w: 170, h: 210,
      walkTo: { x: 1115, y: ROOM_FLOOR_Y }, glow: '#7fb8c9',
    },
    {
      id: 'stairs', label: 'Stairs Down', x: 60, y: 400, w: 90, h: 160,
      walkTo: { x: 105, y: ROOM_FLOOR_Y }, glow: '#7fb8c9',
    },
  ],
};

// Bram remembers what you did: his lines change as the flags change.
export function bramLines(flags) {
  if (flags.lampLit) {
    return [
      { speaker: 'Bram', text: 'There she burns! Gull\u2019s Rest shines again, and every ship for ten miles can see her.' },
      { speaker: 'Bram', text: 'Thank you, Wren. A hundred years I kept that light\u2026 and tonight, you did. I can rest now.' },
      { speaker: 'Wren', text: 'Rest well, Bram. I\u2019ll keep her burning.' },
    ];
  }
  if (flags.crankTurned) {
    return [
      { speaker: 'Bram', text: 'The lens turns! Smooth as a millpond. Now strike a match for the lamp \u2014 she\u2019s waited long enough.' },
      { speaker: 'Wren', text: 'One match. Here goes.' },
    ];
  }
  if (flags.crankOiled) {
    return [
      { speaker: 'Bram', text: 'Oil\u2019s in. Now turn her slow, Wren. The lens likes a gentle hand \u2014 she\u2019s older than both of us.' },
      { speaker: 'Wren', text: 'Slow and steady. Like you taught me.' },
    ];
  }
  if (flags.doorOpen) {
    return [
      { speaker: 'Bram', text: 'Mind the stairs \u2014 they\u2019re older than me. The crank\u2019s rusted stiff; there\u2019s oil in the crate by the wall.' },
      { speaker: 'Bram', text: 'And mind the lens. She turns, or the light just stares at one spot all night.' },
    ];
  }
  if (flags.hasKey) {
    return [
      { speaker: 'Bram', text: 'There\u2019s the key! The gull\u2019s been using it as a pillow. Unlock the door, then \u2014 the lamp room\u2019s waiting.' },
      { speaker: 'Wren', text: 'One locked door, coming up.' },
    ];
  }
  if (flags.metBram) {
    return [
      { speaker: 'Bram', text: 'Still here, still haunting. The key\u2019s in the gull\u2019s nest on the ledge \u2014 gulls love shiny things.' },
      { speaker: 'Bram', text: 'I should know. I was shiny once.' },
    ];
  }
  return [
    { speaker: 'Bram', text: 'You\u2019re late, Wren. The lamp won\u2019t light itself\u2026 well. It never did, even when I was alive.' },
    { speaker: 'Bram', text: 'The door\u2019s locked and the key\u2019s gone walkabout. A gull took it \u2014 check the nest on the ledge.' },
    { speaker: 'Wren', text: 'A gull stole the key. Of course it did. Right \u2014 the nest it is.' },
  ];
}

// What Wren thinks when she looks at something, or uses the wrong thing on it.
export const LOOK_TEXT = {
  doorLocked: 'Locked tight. The old brass lock hasn\u2019t turned in years.',
  doorOpen: 'The door stands open, breathing cold stair air.',
  board: 'NOTICE: The light must burn every night. \u2014 By order of the Harbour Master, 1897.',
  crate: 'Ropes, rags, and \u2014 ah \u2014 a can of lamp oil.',
  crateEmpty: 'Empty now, save for rope and the smell of oil.',
  nest: 'Twigs, string, one shiny button\u2026 and the brass key! The gull has taste.',
  nestEmpty: 'The nest is empty. The gull has moved out \u2014 key and all.',
  boat: 'Old Tilda\u2019s rowboat. She leaks, but she floats. Mostly.',
  lens: 'The great lens \u2014 a hundred prisms of glass, dusty as a library.',
  lensTurning: 'The lens turns, throwing little rainbows across the room.',
  crankStuck: 'The crank won\u2019t budge. Rust has it in a bear hug.',
  crankReady: 'The crank turns smooth now. One good pull and the lens will spin.',
  lampDark: 'The lamp is cold and dark. She needs the lens turning first.',
  lampLit: 'The lamp burns bright and steady. Beautiful.',
  logbook: 'Bram\u2019s log: \u201cDay 4,102. The lens turns. The sea listens. The gulls steal everything.\u201d',
  portrait: 'Old Bram, painted in his prime. He looks\u2026 proud. And a little smug.',
  window: 'The sea stretches to the edge of the world. Somewhere out there, a ship is waiting for our light.',
  stairs: 'The stairs wind down to the cliff path. The night air smells of salt.',
};

export const USE_TEXT = {
  keyOnDoor: 'The key turns with a clunk that echoes up the tower. The door swings open!',
  keyElsewhere: 'The key doesn\u2019t fit anything here.',
  matchesOnLamp: 'The match catches \u2014 and the great lamp blooms into light!',
  matchesOnDoor: 'The door isn\u2019t cold, it\u2019s locked.',
  matchesOnSea: 'The sea declines to be lit.',
  matchesElsewhere: 'Nothing here wants burning.',
  oilOnCrank: 'Oil hisses into the rust. The crank sighs\u2026 and turns, just a little.',
  oilOnDoor: 'The door doesn\u2019t need oil. The crank does \u2014 if Bram\u2019s to be believed.',
  oilElsewhere: 'Oil won\u2019t help that.',
  watchAnywhere: 'The watch ticks on. Dawn is coming, but there\u2019s time yet.',
};

export const WIN_TITLE = 'The light is lit.';
export const WIN_TEXT =
  'Dawn breaks over Gull\u2019s Rest, and the great lamp sweeps the sea one last time before morning. ' +
  'Somewhere out there, a ship turns for home. Wren Halloway kept the light \u2014 and Old Bram can finally rest.';
