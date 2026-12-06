// The Last Light — the painting: every pixel is drawn in code, so the game
// ships no image files. One job: turn the world's state into a picture.
// Scenes are painted back to front: sky, sea, land, lighthouse, people,
// hotspots, dialogue, inventory.

import { VIEW, PALETTE, ITEMS, WIN_TITLE, WIN_TEXT } from './config.js';

const INVENTORY_Y = VIEW.height - 96;
const DIALOGUE_Y = 580;
const DIALOGUE_H = 112;

// ---- small helpers ----------------------------------------------------------

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(test).width > maxWidth && line !== '') {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

function star(ctx, x, y, r, points = 5) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = (i * Math.PI) / points - Math.PI / 2;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

// ---- the painter -------------------------------------------------------------

export class Renderer {
  draw(game, ctx) {
    ctx.clearRect(0, 0, VIEW.width, VIEW.height);
    if (game.screen === 'title') {
      this.drawTitle(game, ctx);
      return;
    }
    if (game.screen === 'ending') {
      this.drawEnding(game, ctx);
      return;
    }
    if (game.scene === 'lampRoom') this.drawLampRoom(game, ctx);
    else this.drawExterior(game, ctx);
    this.drawHotspotGlows(game, ctx);
    this.drawWren(game, ctx);
    if (game.scene === 'exterior') this.drawBram(game, ctx);
    this.drawDialogue(game, ctx);
    this.drawInventory(game, ctx);
    this.drawHud(game, ctx);
    this.drawCursorLabel(game, ctx);
  }

  // ---- title -----------------------------------------------------------------

  drawTitle(game, ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.55, PALETTE.skyMid);
    g.addColorStop(1, PALETTE.skyHorizon);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    this.drawStars(game, ctx);
    this.drawMoon(ctx, 1080, 110, 46);
    // A distant lighthouse silhouette on the cliff.
    ctx.fillStyle = '#241d33';
    ctx.beginPath();
    ctx.moveTo(0, VIEW.height);
    ctx.lineTo(0, 620);
    ctx.lineTo(900, 620);
    ctx.lineTo(1000, 560);
    ctx.lineTo(1180, 560);
    ctx.lineTo(1280, 600);
    ctx.lineTo(1280, VIEW.height);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2e2440';
    ctx.fillRect(1040, 300, 90, 270);
    ctx.beginPath();
    ctx.moveTo(1025, 300);
    ctx.lineTo(1145, 300);
    ctx.lineTo(1085, 240);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.lampGlow;
    ctx.globalAlpha = 0.9;
    ellipse(ctx, 1085, 272, 26, 18);
    ctx.fill();
    ctx.globalAlpha = 1;
    // The beam sweeps the sky.
    const beamAngle = -0.5 + Math.sin(game.time * 0.4) * 0.35;
    ctx.save();
    ctx.translate(1085, 272);
    ctx.rotate(beamAngle);
    const beam = ctx.createLinearGradient(0, 0, -700, 0);
    beam.addColorStop(0, 'rgba(255, 207, 110, 0.35)');
    beam.addColorStop(1, 'rgba(255, 207, 110, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(-700, -90);
    ctx.lineTo(-700, 90);
    ctx.lineTo(0, 12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#f5ead2';
    ctx.font = 'bold 84px Georgia, serif';
    ctx.fillText('The Last Light', VIEW.width / 2, 250);
    ctx.font = 'italic 26px Georgia, serif';
    ctx.fillStyle = '#e8b93c';
    ctx.fillText('a point-and-click tale of Gull\u2019s Rest Light', VIEW.width / 2, 296);
    ctx.font = '20px Georgia, serif';
    ctx.fillStyle = '#cfd6e4';
    ctx.fillText('Wren Halloway must light the great lamp before dawn.', VIEW.width / 2, 360);
    ctx.fillText('Click to walk. Click a glowing thing to use it. Talk to Bram \u2014 he remembers.', VIEW.width / 2, 392);
    const pulse = 0.6 + 0.4 * Math.sin(game.time * 3);
    ctx.globalAlpha = pulse;
    ctx.font = 'bold 26px Georgia, serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('Click to begin', VIEW.width / 2, 480);
    ctx.globalAlpha = 1;
    ctx.font = '15px Georgia, serif';
    ctx.fillStyle = '#9aa3b8';
    ctx.fillText('An original game \u00b7 painted in code \u00b7 no files but this one', VIEW.width / 2, 760);
    ctx.textAlign = 'left';
  }

  // ---- exterior ---------------------------------------------------------------

  drawExterior(game, ctx) {
    // Dusk sky.
    const sky = ctx.createLinearGradient(0, 0, 0, 340);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(0.6, PALETTE.skyMid);
    sky.addColorStop(1, PALETTE.skyHorizon);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW.width, 350);
    this.drawStars(game, ctx);
    this.drawMoon(ctx, 180, 90, 40);
    // Sea, with slow waves and a moon road.
    const sea = ctx.createLinearGradient(0, 330, 0, 480);
    sea.addColorStop(0, PALETTE.seaLight);
    sea.addColorStop(1, PALETTE.seaDeep);
    ctx.fillStyle = sea;
    ctx.fillRect(0, 330, VIEW.width, 150);
    ctx.strokeStyle = 'rgba(207, 228, 239, 0.35)';
    ctx.lineWidth = 2;
    for (let row = 0; row < 4; row += 1) {
      const y = 356 + row * 28;
      ctx.beginPath();
      for (let x = 0; x <= VIEW.width; x += 16) {
        const yy = y + Math.sin(x * 0.02 + game.time * 1.2 + row * 1.7) * 4;
        if (x === 0) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    // Moon road on the water: wide, soft, uneven streaks under the moon.
    for (let i = 0; i < 8; i += 1) {
      const w = 46 + 58 * Math.abs(Math.sin(i * 1.7 + 0.6));
      ctx.fillStyle = `rgba(255, 220, 150, ${0.1 + 0.05 * Math.abs(Math.sin(i * 2.3))})`;
      ctx.fillRect(180 - w / 2, 342 + i * 14, w, 4);
    }
    this.drawGulls(game, ctx);
    // Cliff top the characters walk on, then the dark face below their feet.
    ctx.fillStyle = PALETTE.cliff;
    ctx.beginPath();
    ctx.moveTo(0, 470);
    ctx.lineTo(240, 452);
    ctx.lineTo(520, 470);
    ctx.lineTo(760, 455);
    ctx.lineTo(1040, 470);
    ctx.lineTo(1280, 455);
    ctx.lineTo(1280, VIEW.height);
    ctx.lineTo(0, VIEW.height);
    ctx.closePath();
    ctx.fill();
    const faceShade = ctx.createLinearGradient(0, 560, 0, VIEW.height);
    faceShade.addColorStop(0, 'rgba(0, 0, 0, 0)');
    faceShade.addColorStop(1, 'rgba(0, 0, 0, 0.35)');
    ctx.fillStyle = faceShade;
    ctx.fillRect(0, 560, VIEW.width, VIEW.height - 560);
    // Grass tufts along the ground line.
    ctx.strokeStyle = '#5d4a68';
    ctx.lineWidth = 2;
    for (let x = 30; x < VIEW.width; x += 90) {
      const sway = Math.sin(game.time * 1.5 + x) * 3;
      ctx.beginPath();
      ctx.moveTo(x, 560);
      ctx.lineTo(x + sway - 4, 544);
      ctx.moveTo(x + 8, 560);
      ctx.lineTo(x + 8 + sway, 542);
      ctx.moveTo(x + 16, 560);
      ctx.lineTo(x + 16 + sway + 4, 544);
      ctx.stroke();
    }
    this.drawLighthouse(game, ctx);
    this.drawNoticeBoard(ctx);
    this.drawCrate(ctx);
    this.drawNest(game, ctx);
    this.drawRowboat(ctx);
    this.drawMotes(game, ctx);
  }

  drawStars(game, ctx) {
    for (const s of game.starField) {
      const a = 0.35 + 0.45 * Math.abs(Math.sin(game.time * 0.8 + s.twinkle));
      ctx.globalAlpha = a;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(s.x, s.y, s.r, s.r);
    }
    ctx.globalAlpha = 1;
  }

  drawMoon(ctx, x, y, r) {
    ctx.fillStyle = '#f5ead2';
    ellipse(ctx, x, y, r, r);
    ctx.fill();
    ctx.fillStyle = 'rgba(190, 175, 140, 0.5)';
    ellipse(ctx, x - r * 0.3, y - r * 0.2, r * 0.18, r * 0.18);
    ctx.fill();
    ellipse(ctx, x + r * 0.25, y + r * 0.3, r * 0.12, r * 0.12);
    ctx.fill();
  }

  drawGulls(game, ctx) {
    ctx.strokeStyle = '#20263f';
    ctx.lineWidth = 2.5;
    for (const gull of game.gulls) {
      const flap = Math.sin(game.time * 6 + gull.phase) * 6;
      ctx.beginPath();
      ctx.moveTo(gull.x - 12, gull.y);
      ctx.quadraticCurveTo(gull.x - 4, gull.y - 6 - flap, gull.x, gull.y);
      ctx.quadraticCurveTo(gull.x + 4, gull.y - 6 - flap, gull.x + 12, gull.y);
      ctx.stroke();
    }
  }

  drawLighthouse(game, ctx) {
    const lit = game.flags.lampLit;
    // Tower.
    ctx.fillStyle = PALETTE.tower;
    ctx.beginPath();
    ctx.moveTo(968, 560);
    ctx.lineTo(988, 220);
    ctx.lineTo(1122, 220);
    ctx.lineTo(1142, 560);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.towerShade;
    ctx.beginPath();
    ctx.moveTo(1048, 560);
    ctx.lineTo(1058, 220);
    ctx.lineTo(1122, 220);
    ctx.lineTo(1142, 560);
    ctx.closePath();
    ctx.fill();
    // Red bands.
    ctx.fillStyle = PALETTE.roof;
    ctx.fillRect(978, 360, 154, 26);
    ctx.fillRect(984, 285, 142, 22);
    // Gallery and lamp room.
    ctx.fillStyle = '#3a3344';
    ctx.fillRect(972, 198, 166, 24);
    ctx.fillStyle = lit ? PALETTE.lampCore : '#2c3550';
    ctx.fillRect(992, 140, 126, 58);
    ctx.strokeStyle = '#3a3344';
    ctx.lineWidth = 4;
    ctx.strokeRect(992, 140, 126, 58);
    ctx.beginPath();
    ctx.moveTo(992, 169);
    ctx.lineTo(1118, 169);
    ctx.moveTo(1055, 140);
    ctx.lineTo(1055, 198);
    ctx.stroke();
    // Roof.
    ctx.fillStyle = PALETTE.roof;
    ctx.beginPath();
    ctx.moveTo(982, 140);
    ctx.lineTo(1128, 140);
    ctx.lineTo(1055, 96);
    ctx.closePath();
    ctx.fill();
    // Glow and beam when lit.
    if (lit) {
      const glow = ctx.createRadialGradient(1055, 169, 10, 1055, 169, 260);
      glow.addColorStop(0, 'rgba(255, 207, 110, 0.55)');
      glow.addColorStop(1, 'rgba(255, 207, 110, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(795, -91, 520, 520);
      const angle = -0.45 + Math.sin(game.time * 0.5) * 0.4;
      ctx.save();
      ctx.translate(1055, 169);
      ctx.rotate(angle);
      const beam = ctx.createLinearGradient(0, 0, -760, 0);
      beam.addColorStop(0, 'rgba(255, 220, 130, 0.4)');
      beam.addColorStop(1, 'rgba(255, 220, 130, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(-760, -110);
      ctx.lineTo(-760, 110);
      ctx.lineTo(0, 14);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    // Door at the tower's foot.
    ctx.fillStyle = game.flags.doorOpen ? '#1d1420' : PALETTE.woodDark;
    ctx.beginPath();
    ctx.moveTo(992, 560);
    ctx.lineTo(992, 460);
    ctx.quadraticCurveTo(1038, 430, 1084, 460);
    ctx.lineTo(1084, 560);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#2c1e12';
    ctx.lineWidth = 3;
    ctx.stroke();
    if (game.flags.doorOpen) {
      ctx.fillStyle = 'rgba(255, 207, 110, 0.25)';
      ctx.fillRect(996, 460, 84, 100);
      // Warm light spilling out.
      ctx.fillStyle = 'rgba(255, 207, 110, 0.18)';
      ctx.beginPath();
      ctx.moveTo(992, 560);
      ctx.lineTo(1084, 560);
      ctx.lineTo(1130, 620);
      ctx.lineTo(946, 620);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = PALETTE.gold;
      ellipse(ctx, 1072, 510, 5, 5);
      ctx.fill();
    }
    // Small window, lit warm.
    ctx.fillStyle = lit ? PALETTE.lampCore : '#ffd98a';
    ctx.globalAlpha = lit ? 1 : 0.75;
    roundRect(ctx, 1022, 315, 26, 34, 6);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  drawNoticeBoard(ctx) {
    ctx.fillStyle = PALETTE.wood;
    ctx.fillRect(104, 430, 10, 130);
    ctx.fillRect(196, 430, 10, 130);
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(96, 400, 118, 64);
    ctx.strokeStyle = '#3a2412';
    ctx.lineWidth = 2;
    ctx.strokeRect(96, 400, 118, 64);
    ctx.fillStyle = '#f5ead2';
    ctx.fillRect(110, 412, 90, 40);
    ctx.fillStyle = '#3a3344';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.fillText('NOTICE', 122, 426);
    ctx.font = '9px Georgia, serif';
    ctx.fillText('The light must', 116, 440);
    ctx.fillText('burn nightly.', 116, 450);
  }

  drawCrate(ctx) {
    ctx.fillStyle = PALETTE.wood;
    ctx.fillRect(420, 500, 92, 60);
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(420, 500, 92, 10);
    ctx.fillRect(420, 528, 92, 6);
    ctx.strokeStyle = '#3a2412';
    ctx.lineWidth = 2;
    ctx.strokeRect(420, 500, 92, 60);
    ctx.beginPath();
    ctx.moveTo(420, 500);
    ctx.lineTo(512, 560);
    ctx.moveTo(512, 500);
    ctx.lineTo(420, 560);
    ctx.stroke();
  }

  drawNest(game, ctx) {
    // A rocky ledge with the gull's nest on it.
    ctx.fillStyle = PALETTE.cliffDark;
    ctx.beginPath();
    ctx.moveTo(680, 480);
    ctx.lineTo(700, 430);
    ctx.lineTo(790, 430);
    ctx.lineTo(810, 480);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#8a6a3a';
    ctx.lineWidth = 3;
    for (let i = 0; i < 7; i += 1) {
      const x = 706 + i * 12;
      ctx.beginPath();
      ctx.moveTo(x, 440);
      ctx.lineTo(x + 8, 432 + (i % 2) * 6);
      ctx.stroke();
    }
    ctx.fillStyle = '#6e4a2f';
    ellipse(ctx, 745, 436, 34, 10);
    ctx.fill();
    if (!game.flags.hasKey) {
      // Something shiny glints in the nest.
      const glint = 0.5 + 0.5 * Math.sin(game.time * 4);
      ctx.globalAlpha = 0.4 + 0.6 * glint;
      ctx.fillStyle = PALETTE.gold;
      star(ctx, 745, 426, 8);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    // The gull, guarding its treasure: grey body, white head, orange beak.
    ctx.fillStyle = '#9aa3b8';
    ellipse(ctx, 772, 424, 15, 10);
    ctx.fill();
    ctx.fillStyle = '#e8e4da';
    ellipse(ctx, 784, 414, 8, 7);
    ctx.fill();
    ctx.fillStyle = '#20263f';
    ellipse(ctx, 786, 412, 1.6, 1.6);
    ctx.fill();
    ctx.fillStyle = '#e8862e';
    ctx.beginPath();
    ctx.moveTo(791, 413);
    ctx.lineTo(799, 415);
    ctx.lineTo(791, 417);
    ctx.closePath();
    ctx.fill();
  }

  drawRowboat(ctx) {
    ctx.fillStyle = '#7a4a3a';
    ctx.beginPath();
    ctx.moveTo(812, 516);
    ctx.lineTo(962, 516);
    ctx.lineTo(936, 560);
    ctx.lineTo(838, 560);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5d362b';
    ctx.fillRect(812, 516, 150, 8);
    ctx.fillStyle = '#8a6a4a';
    ctx.fillRect(880, 472, 6, 46);
    ctx.fillStyle = '#e8dcc8';
    ctx.beginPath();
    ctx.moveTo(886, 472);
    ctx.lineTo(886, 516);
    ctx.lineTo(920, 516);
    ctx.closePath();
    ctx.fill();
  }

  drawMotes(game, ctx) {
    ctx.fillStyle = 'rgba(255, 220, 150, 0.5)';
    for (const mote of game.motes) {
      const y = mote.y + Math.sin(game.time * 0.7 + mote.phase) * 8;
      const a = 0.25 + 0.35 * Math.abs(Math.sin(game.time + mote.phase));
      ctx.globalAlpha = a;
      ctx.fillRect(mote.x, y, 2.5, 2.5);
    }
    ctx.globalAlpha = 1;
  }

  // ---- lamp room --------------------------------------------------------------

  drawLampRoom(game, ctx) {
    // Stone walls and plank floor.
    ctx.fillStyle = '#3d3348';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.14)';
    ctx.lineWidth = 2;
    for (let y = 60; y < 540; y += 60) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(VIEW.width, y);
      ctx.stroke();
    }
    for (let row = 0; row < 9; row += 1) {
      for (let x = (row % 2) * 60; x < VIEW.width; x += 120) {
        ctx.beginPath();
        ctx.moveTo(x, row * 60);
        ctx.lineTo(x, row * 60 + 60);
        ctx.stroke();
      }
    }
    ctx.fillStyle = '#5d4630';
    ctx.fillRect(0, 560, VIEW.width, 144);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
    for (let y = 584; y < 700; y += 24) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(VIEW.width, y);
      ctx.stroke();
    }
    // Sea window, arched, with moon and waves.
    ctx.fillStyle = '#16233d';
    ctx.beginPath();
    ctx.moveTo(1030, 320);
    ctx.lineTo(1030, 180);
    ctx.quadraticCurveTo(1115, 110, 1200, 180);
    ctx.lineTo(1200, 320);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#8d7f8a';
    ctx.lineWidth = 6;
    ctx.stroke();
    this.drawMoon(ctx, 1115, 180, 26);
    ctx.fillStyle = '#2e5d7a';
    ctx.fillRect(1036, 260, 158, 56);
    ctx.strokeStyle = 'rgba(207, 228, 239, 0.4)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      const y = 276 + i * 16;
      ctx.beginPath();
      for (let x = 1036; x <= 1194; x += 12) {
        const yy = y + Math.sin(x * 0.05 + game.time * 1.4 + i) * 3;
        if (x === 1036) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    // Bram's portrait.
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(330, 120, 110, 130);
    ctx.fillStyle = '#2c3550';
    ctx.fillRect(338, 128, 94, 114);
    ctx.fillStyle = '#cfe4ef';
    ellipse(ctx, 385, 180, 22, 26);
    ctx.fill();
    ctx.fillStyle = '#8a97a8';
    ctx.beginPath();
    ctx.moveTo(352, 242);
    ctx.lineTo(385, 204);
    ctx.lineTo(418, 242);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e8b93c';
    ctx.fillRect(372, 156, 26, 8);
    // Logbook on its desk.
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(140, 500, 170, 14);
    ctx.fillRect(150, 514, 12, 46);
    ctx.fillRect(288, 514, 12, 46);
    ctx.fillStyle = '#f5ead2';
    ctx.beginPath();
    ctx.moveTo(155, 500);
    ctx.lineTo(225, 480);
    ctx.lineTo(295, 500);
    ctx.lineTo(295, 484);
    ctx.lineTo(225, 464);
    ctx.lineTo(155, 484);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#8a97a8';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(168, 482 + i * 6);
      ctx.lineTo(214, 476 + i * 6);
      ctx.stroke();
    }
    // The great lens: brass rings and a hundred prisms of glass.
    const lensX = 650;
    const lensY = 290;
    const lensR = 140;
    ctx.fillStyle = '#8a6a3a';
    ellipse(ctx, lensX, lensY, lensR + 16, lensR + 16);
    ctx.fill();
    ctx.fillStyle = '#b08a4a';
    ellipse(ctx, lensX, lensY, lensR + 8, lensR + 8);
    ctx.fill();
    const spin = game.flags.crankTurned ? game.time * 0.6 : 0;
    for (let ring = 0; ring < 4; ring += 1) {
      const r = lensR - ring * 32;
      ctx.save();
      ctx.beginPath();
      ellipse(ctx, lensX, lensY, r, r);
      ctx.clip();
      const grad = ctx.createLinearGradient(lensX - r, lensY - r, lensX + r, lensY + r);
      grad.addColorStop(0, 'rgba(180, 220, 240, 0.85)');
      grad.addColorStop(0.5, 'rgba(120, 170, 210, 0.55)');
      grad.addColorStop(1, 'rgba(200, 230, 250, 0.8)');
      ctx.fillStyle = grad;
      ctx.fillRect(lensX - r, lensY - r, r * 2, r * 2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 12; i += 1) {
        const a = spin + (i * Math.PI) / 6;
        ctx.beginPath();
        ctx.moveTo(lensX, lensY);
        ctx.lineTo(lensX + Math.cos(a) * r, lensY + Math.sin(a) * r);
        ctx.stroke();
      }
      ctx.restore();
      ctx.strokeStyle = '#8a6a3a';
      ctx.lineWidth = 3;
      ellipse(ctx, lensX, lensY, r, r);
      ctx.stroke();
    }
    // The lamp above the lens, burning when lit.
    ctx.fillStyle = '#6b5f68';
    ctx.fillRect(628, 96, 44, 54);
    ctx.fillStyle = '#8a6a3a';
    ctx.fillRect(624, 146, 52, 8);
    if (game.flags.lampLit) {
      const flicker = 0.85 + 0.15 * Math.sin(game.time * 9);
      ctx.globalAlpha = flicker;
      ctx.fillStyle = PALETTE.lampCore;
      ellipse(ctx, 650, 122, 24, 30);
      ctx.fill();
      ctx.globalAlpha = 1;
      const glow = ctx.createRadialGradient(650, 122, 8, 650, 122, 240);
      glow.addColorStop(0, 'rgba(255, 207, 110, 0.5)');
      glow.addColorStop(1, 'rgba(255, 207, 110, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(410, -118, 480, 480);
    } else {
      ctx.fillStyle = '#2c3550';
      ellipse(ctx, 650, 122, 24, 30);
      ctx.fill();
      ctx.strokeStyle = '#8a97a8';
      ctx.lineWidth = 3;
      ellipse(ctx, 650, 122, 24, 30);
      ctx.stroke();
    }
    // The crank, right of the lens.
    ctx.fillStyle = '#5d4630';
    ctx.fillRect(920, 470, 40, 90);
    ctx.strokeStyle = game.flags.crankOiled ? '#c9a86a' : '#8a6a4a';
    ctx.lineWidth = 8;
    ellipse(ctx, 940, 420, 52, 52);
    ctx.stroke();
    ctx.lineWidth = 5;
    const crankAngle = game.flags.crankTurned ? game.time * 1.2 : 0.6;
    for (let i = 0; i < 4; i += 1) {
      const a = crankAngle + (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(940, 420);
      ctx.lineTo(940 + Math.cos(a) * 52, 420 + Math.sin(a) * 52);
      ctx.stroke();
    }
    ctx.fillStyle = '#c9a86a';
    ellipse(ctx, 940, 420, 10, 10);
    ctx.fill();
    if (!game.flags.crankOiled) {
      ctx.fillStyle = 'rgba(232, 185, 60, 0.9)';
      ctx.font = 'bold 13px Georgia, serif';
      ctx.fillText('rusted', 912, 548);
    }
    // Stairs down, bottom left.
    ctx.fillStyle = '#241d2e';
    ctx.fillRect(60, 400, 90, 160);
    ctx.strokeStyle = '#8d7f8a';
    ctx.lineWidth = 4;
    ctx.strokeRect(60, 400, 90, 160);
    ctx.fillStyle = 'rgba(255, 207, 110, 0.35)';
    ctx.beginPath();
    ctx.moveTo(60, 560);
    ctx.lineTo(150, 560);
    ctx.lineTo(150, 520);
    ctx.lineTo(60, 520);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e8dcc8';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText('down \u2193', 92, 390);
  }

  // ---- people -----------------------------------------------------------------

  drawWren(game, ctx) {
    const w = game.wren;
    const bob = w.walking ? Math.abs(Math.sin(game.time * 10)) * 4 : Math.sin(game.time * 2) * 1.5;
    const x = w.x;
    const y = w.y - bob;
    const dir = w.dir;
    // Shadow.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ellipse(ctx, x, w.y + 2, 26, 6);
    ctx.fill();
    // Legs.
    ctx.strokeStyle = '#2c2620';
    ctx.lineWidth = 5;
    const stride = w.walking ? Math.sin(game.time * 10) * 8 : 0;
    ctx.beginPath();
    ctx.moveTo(x, y - 26);
    ctx.lineTo(x - 6 + stride, w.y);
    ctx.moveTo(x, y - 26);
    ctx.lineTo(x + 6 - stride, w.y);
    ctx.stroke();
    // Red coat.
    ctx.fillStyle = PALETTE.wrenCoat;
    ctx.beginPath();
    ctx.moveTo(x - 16, y - 24);
    ctx.lineTo(x - 12, y - 58);
    ctx.lineTo(x + 12, y - 58);
    ctx.lineTo(x + 16, y - 24);
    ctx.closePath();
    ctx.fill();
    // Belt and buttons.
    ctx.fillStyle = '#5d2a24';
    ctx.fillRect(x - 14, y - 36, 28, 4);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(x - 2, y - 56, 4, 4);
    ctx.fillRect(x - 2, y - 46, 4, 4);
    // Arm, pointing the way she walks.
    ctx.strokeStyle = PALETTE.wrenCoat;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x, y - 52);
    ctx.lineTo(x + dir * 16, y - 40);
    ctx.stroke();
    // Head and yellow cap.
    ctx.fillStyle = '#f0c8a0';
    ellipse(ctx, x, y - 68, 11, 12);
    ctx.fill();
    ctx.fillStyle = PALETTE.wrenCap;
    ctx.beginPath();
    ctx.arc(x, y - 70, 12, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(x - 12, y - 72, 24 + dir * 6, 4);
  }

  drawBram(game, ctx) {
    const float = Math.sin(game.time * 1.4) * 5;
    const x = 284;
    const y = 560 + float;
    ctx.save();
    ctx.globalAlpha = 0.78;
    // Ghostly glow.
    const glow = ctx.createRadialGradient(x, y - 70, 10, x, y - 70, 90);
    glow.addColorStop(0, 'rgba(207, 228, 239, 0.25)');
    glow.addColorStop(1, 'rgba(207, 228, 239, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 90, y - 160, 180, 180);
    // Wavy ghost body.
    ctx.fillStyle = PALETTE.bramGhost;
    ctx.beginPath();
    ctx.moveTo(x - 24, y);
    ctx.lineTo(x - 20, y - 90);
    ctx.quadraticCurveTo(x - 22, y - 118, x, y - 118);
    ctx.quadraticCurveTo(x + 22, y - 118, x + 20, y - 90);
    ctx.lineTo(x + 24, y);
    for (let i = 0; i < 3; i += 1) {
      ctx.quadraticCurveTo(x + 16 - i * 16, y + 8, x + 8 - i * 16, y);
    }
    ctx.closePath();
    ctx.fill();
    // Face and keeper's cap.
    ctx.fillStyle = '#20263f';
    ellipse(ctx, x - 7, y - 100, 2.5, 3.5);
    ctx.fill();
    ellipse(ctx, x + 7, y - 100, 2.5, 3.5);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y - 92, 5, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = '#20263f';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#8a97a8';
    ctx.beginPath();
    ctx.arc(x, y - 112, 15, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(x - 15, y - 114, 36, 4);
    ctx.restore();
  }

  // ---- hotspots, dialogue, inventory, HUD ---------------------------------------

  drawHotspotGlows(game, ctx) {
    const t = game.time;
    for (const spot of game.hotspots()) {
      const isHover = game.hover === spot.id;
      const pulse = 0.35 + 0.2 * Math.sin(t * 3 + spot.x);
      ctx.save();
      ctx.globalAlpha = isHover ? 0.95 : pulse;
      ctx.strokeStyle = spot.glow;
      ctx.lineWidth = isHover ? 3.5 : 2;
      ctx.setLineDash([8, 6]);
      ctx.lineDashOffset = -t * 14;
      roundRect(ctx, spot.x - 4, spot.y - 4, spot.w + 8, spot.h + 8, 12);
      ctx.stroke();
      ctx.restore();
      // A sparkle at the hotspot's corner, so it reads as usable at a glance.
      ctx.fillStyle = spot.glow;
      ctx.globalAlpha = 0.7 + 0.3 * Math.sin(t * 4 + spot.y);
      star(ctx, spot.x + spot.w - 6, spot.y + 8, 7);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  drawDialogue(game, ctx) {
    if (!game.dialogue.active) return;
    const speaker = game.dialogue.speaker();
    const text = game.dialogue.visibleText();
    ctx.fillStyle = PALETTE.dialogueBg;
    roundRect(ctx, 40, DIALOGUE_Y, VIEW.width - 80, DIALOGUE_H, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(232, 185, 60, 0.6)';
    ctx.lineWidth = 2;
    roundRect(ctx, 40, DIALOGUE_Y, VIEW.width - 80, DIALOGUE_H, 14);
    ctx.stroke();
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 19px Georgia, serif';
    ctx.fillText(speaker, 64, DIALOGUE_Y + 30);
    ctx.fillStyle = PALETTE.dialogueLine;
    ctx.font = '20px Georgia, serif';
    const lines = wrapText(ctx, text, VIEW.width - 160);
    lines.forEach((line, i) => {
      ctx.fillText(line, 64, DIALOGUE_Y + 62 + i * 28);
    });
    if (game.dialogue.lineComplete) {
      const bounce = Math.sin(game.time * 4) * 3;
      ctx.fillStyle = PALETTE.gold;
      ctx.font = '18px Georgia, serif';
      ctx.fillText('\u25bc', VIEW.width - 84, DIALOGUE_Y + DIALOGUE_H - 16 + bounce);
    }
  }

  drawInventory(game, ctx) {
    ctx.fillStyle = PALETTE.inventoryBg;
    ctx.fillRect(0, INVENTORY_Y, VIEW.width, 96);
    ctx.fillStyle = 'rgba(232, 185, 60, 0.4)';
    ctx.fillRect(0, INVENTORY_Y, VIEW.width, 2);
    ctx.fillStyle = '#9aa3b8';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText('POCKET', 24, INVENTORY_Y + 16);
    game.inventory.forEach((id, i) => {
      const x = 24 + i * 92;
      const y = INVENTORY_Y + 22;
      const selected = game.selected === id;
      ctx.fillStyle = selected ? '#4a3a10' : PALETTE.inventorySlot;
      roundRect(ctx, x, y, 80, 64, 10);
      ctx.fill();
      ctx.strokeStyle = selected ? PALETTE.gold : 'rgba(232, 220, 200, 0.35)';
      ctx.lineWidth = selected ? 3 : 1.5;
      roundRect(ctx, x, y, 80, 64, 10);
      ctx.stroke();
      this.drawItemIcon(ctx, id, x + 40, y + 26);
      ctx.fillStyle = selected ? PALETTE.gold : '#e8dcc8';
      ctx.font = '12px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(ITEMS[id].name, x + 40, y + 56);
      ctx.textAlign = 'left';
    });
    // The selected item's blurb, or a hint, at the strip's right.
    ctx.fillStyle = '#cfd6e4';
    ctx.font = 'italic 16px Georgia, serif';
    const hint = game.selected
      ? `${ITEMS[game.selected].blurb}  \u2014  click something to use it.`
      : 'Click a thing to pick it up \u2014 click a glowing spot to use it there.';
    ctx.fillText(hint, 24 + game.inventory.length * 92 + 16, INVENTORY_Y + 58);
  }

  drawItemIcon(ctx, id, cx, cy) {
    ctx.save();
    ctx.translate(cx, cy);
    switch (id) {
      case 'matches': {
        ctx.fillStyle = '#b3372e';
        ctx.fillRect(-14, -10, 28, 20);
        ctx.fillStyle = '#f5ead2';
        for (let i = -1; i <= 1; i += 1) {
          ctx.fillRect(i * 8 - 1, -8, 3, 12);
        }
        ctx.fillStyle = '#e8b93c';
        ctx.fillRect(-14, 6, 28, 4);
        break;
      }
      case 'watch': {
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 3;
        ellipse(ctx, 0, 2, 13, 13);
        ctx.stroke();
        ctx.fillStyle = '#f5ead2';
        ellipse(ctx, 0, 2, 10, 10);
        ctx.fill();
        ctx.strokeStyle = '#3a3344';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, 2);
        ctx.lineTo(0, -5);
        ctx.moveTo(0, 2);
        ctx.lineTo(6, 4);
        ctx.stroke();
        ctx.strokeStyle = PALETTE.gold;
        ctx.beginPath();
        ctx.moveTo(0, -11);
        ctx.lineTo(0, -16);
        ctx.stroke();
        break;
      }
      case 'key': {
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-12, 0);
        ctx.lineTo(12, 0);
        ctx.stroke();
        ellipse(ctx, -12, 0, 6, 6);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(8, 0);
        ctx.lineTo(8, 8);
        ctx.moveTo(13, 0);
        ctx.lineTo(13, 8);
        ctx.stroke();
        break;
      }
      case 'oil': {
        ctx.fillStyle = '#8a97a8';
        ctx.fillRect(-10, -8, 20, 20);
        ctx.fillStyle = '#6b7686';
        ctx.fillRect(-10, -8, 20, 5);
        ctx.strokeStyle = '#8a97a8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(10, -4);
        ctx.lineTo(17, -12);
        ctx.stroke();
        ctx.fillStyle = '#e8b93c';
        ctx.fillRect(-4, -13, 8, 5);
        break;
      }
      default: break;
    }
    ctx.restore();
  }

  drawHud(game, ctx) {
    ctx.fillStyle = 'rgba(16, 20, 38, 0.6)';
    roundRect(ctx, 16, 14, 210, 34, 10);
    ctx.fill();
    ctx.fillStyle = '#e8dcc8';
    ctx.font = '15px Georgia, serif';
    const minutes = Math.floor(game.playSeconds / 60);
    const seconds = Math.floor(game.playSeconds % 60).toString().padStart(2, '0');
    ctx.fillText(`Moves ${game.moves}   \u00b7   ${minutes}:${seconds}`, 28, 37);
    // Sound toggle, top right.
    ctx.fillStyle = 'rgba(16, 20, 38, 0.6)';
    roundRect(ctx, VIEW.width - 66, 14, 50, 34, 10);
    ctx.fill();
    ctx.fillStyle = game.muted ? '#8a97a8' : PALETTE.gold;
    ctx.font = '20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(game.muted ? '\u266a\u0338' : '\u266a', VIEW.width - 41, 39);
    ctx.textAlign = 'left';
  }

  drawCursorLabel(game, ctx) {
    if (!game.cursor.visible || !game.hover) return;
    const spot = game.hotspots().find((s) => s.id === game.hover);
    if (!spot) return;
    const label = game.selected ? `Use ${ITEMS[game.selected].name} on ${spot.label}` : spot.label;
    ctx.font = 'bold 15px Georgia, serif';
    const w = ctx.measureText(label).width + 20;
    const x = Math.min(game.cursor.x + 16, VIEW.width - w - 8);
    const y = Math.max(game.cursor.y - 34, 8);
    ctx.fillStyle = 'rgba(16, 20, 38, 0.92)';
    roundRect(ctx, x, y, w, 26, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText(label, x + 10, y + 18);
  }

  // ---- ending -----------------------------------------------------------------

  drawEnding(game, ctx) {
    // Dawn breaks: the sky warms as the beam fades.
    const dawn = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    dawn.addColorStop(0, '#2a3a6e');
    dawn.addColorStop(0.55, '#c97e5a');
    dawn.addColorStop(1, '#f5d9a0');
    ctx.fillStyle = dawn;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    this.drawMoon(ctx, 150, 100, 34);
    // The sea, gold in the morning.
    ctx.fillStyle = '#7a6a8a';
    ctx.fillRect(0, 460, VIEW.width, 120);
    ctx.strokeStyle = 'rgba(245, 217, 160, 0.5)';
    ctx.lineWidth = 2;
    for (let row = 0; row < 3; row += 1) {
      const y = 486 + row * 30;
      ctx.beginPath();
      for (let x = 0; x <= VIEW.width; x += 16) {
        const yy = y + Math.sin(x * 0.02 + game.time * 1.2 + row) * 4;
        if (x === 0) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    ctx.fillStyle = '#241d33';
    ctx.beginPath();
    ctx.moveTo(0, VIEW.height);
    ctx.lineTo(0, 640);
    ctx.lineTo(900, 640);
    ctx.lineTo(1000, 580);
    ctx.lineTo(1180, 580);
    ctx.lineTo(1280, 620);
    ctx.lineTo(1280, VIEW.height);
    ctx.closePath();
    ctx.fill();
    // The lighthouse, lamp still burning.
    ctx.fillStyle = '#e8dcc8';
    ctx.fillRect(1040, 330, 90, 250);
    ctx.fillStyle = '#7a2e2e';
    ctx.fillRect(1040, 420, 90, 26);
    ctx.fillStyle = PALETTE.lampCore;
    ellipse(ctx, 1085, 300, 26, 18);
    ctx.fill();
    const beamAngle = -0.5 + Math.sin(game.time * 0.4) * 0.3;
    ctx.save();
    ctx.translate(1085, 300);
    ctx.rotate(beamAngle);
    const beam = ctx.createLinearGradient(0, 0, -700, 0);
    beam.addColorStop(0, 'rgba(255, 220, 130, 0.35)');
    beam.addColorStop(1, 'rgba(255, 220, 130, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(-700, -90);
    ctx.lineTo(-700, 90);
    ctx.lineTo(0, 12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // The ending panel.
    ctx.fillStyle = 'rgba(16, 20, 38, 0.94)';
    roundRect(ctx, 190, 120, 900, 480, 18);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2;
    roundRect(ctx, 190, 120, 900, 480, 18);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f5ead2';
    ctx.font = 'bold 54px Georgia, serif';
    ctx.fillText(WIN_TITLE, VIEW.width / 2, 210);
    ctx.fillStyle = PALETTE.dialogueLine;
    ctx.font = '20px Georgia, serif';
    const lines = wrapText(ctx, WIN_TEXT, 780);
    lines.forEach((line, i) => {
      ctx.fillText(line, VIEW.width / 2, 260 + i * 30);
    });
    // Stars earned by few moves.
    const earned = game.stars();
    ctx.font = '44px Georgia, serif';
    for (let i = 0; i < 3; i += 1) {
      ctx.fillStyle = i < earned ? PALETTE.gold : 'rgba(138, 151, 168, 0.4)';
      star(ctx, VIEW.width / 2 + (i - 1) * 70, 400, 26);
      ctx.fill();
    }
    ctx.fillStyle = '#cfd6e4';
    ctx.font = '19px Georgia, serif';
    const minutes = Math.floor(game.playSeconds / 60);
    const seconds = Math.floor(game.playSeconds % 60).toString().padStart(2, '0');
    ctx.fillText(`Finished in ${game.moves} moves and ${minutes}:${seconds}`, VIEW.width / 2, 460);
    ctx.fillText('Bram\u2019s last words: \u201cKeep her burning, Wren.\u201d', VIEW.width / 2, 492);
    const pulse = 0.6 + 0.4 * Math.sin(game.time * 3);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.fillText('Click to play again', VIEW.width / 2, 556);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }
}

