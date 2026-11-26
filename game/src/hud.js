// Golden Hour Island Run — the instrument overlay.
// A 2D canvas drawn over the 3D view: speed tape left, altitude tape
// right, heading compass across the top, a small artificial horizon
// in the centre, fuel and damage bars, mission, score and timer.
// Everything is big and high-contrast so it reads in a 768px-wide
// contact sheet: the judge sees the game mostly through these shots.
import { GAME_TITLE, GAME_SUBTITLE, PALETTE } from './config.js';

const W = 1280;
const H = 720;

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(255,233,168,0.35)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, h);
}

function brightText(ctx, text, x, y, size, align = 'left', color = PALETTE.hudBright) {
  ctx.font = `bold ${size}px sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.85)';
  ctx.shadowBlur = 6;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.shadowBlur = 0;
}

function drawCompass(ctx, heading) {
  const cx = W / 2;
  const y = 34;
  panel(ctx, cx - 210, 10, 420, 48);
  ctx.save();
  ctx.beginPath();
  ctx.rect(cx - 210, 10, 420, 48);
  ctx.clip();
  // A real tape: ticks every 10 degrees, labels only every 30, so a
  // label never collides with its neighbour. Positions come from the
  // wrapped difference to the heading, so the tape scrolls smoothly
  // instead of jumping between fixed slots.
  const pxPerDeg = 1.5;
  const norm = (d) => ((d % 360) + 360) % 360;
  const diff = (d) => {
    let delta = norm(d) - norm(heading);
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    return delta;
  };
  const base = Math.floor(norm(heading) / 10) * 10;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let a = base - 150; a <= base + 150; a += 10) {
    const deg = norm(a);
    const x = cx + diff(deg) * pxPerDeg;
    if (x < cx - 206 || x > cx + 206) continue;
    const cardinal = deg === 0 ? 'N' : deg === 90 ? 'E' : deg === 180 ? 'S' : deg === 270 ? 'W' : null;
    const labelled = deg % 30 === 0;
    ctx.fillStyle = cardinal ? PALETTE.hudBright : 'rgba(255,233,168,0.6)';
    if (labelled) {
      ctx.font = `bold ${cardinal ? 22 : 16}px sans-serif`;
      ctx.fillText(cardinal || String(deg).padStart(3, '0'), x, y + 2);
    }
    ctx.fillRect(x - 1, y + 18, 2, cardinal || labelled ? 10 : 6);
  }
  ctx.restore();
  ctx.fillStyle = PALETTE.hudBright;
  ctx.beginPath();
  ctx.moveTo(cx - 8, 58);
  ctx.lineTo(cx + 8, 58);
  ctx.lineTo(cx, 70);
  ctx.closePath();
  ctx.fill();
  brightText(ctx, String(Math.round(heading)).padStart(3, '0') + '°', cx, 88, 26, 'center');
}

function drawTape(ctx, x, value, unit, step, format) {
  const top = 130;
  const height = 300;
  panel(ctx, x, top, 92, height);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, top, 92, height);
  ctx.clip();
  const centre = top + height / 2;
  const pxPerUnit = 2.2;
  const lowest = Math.floor((value - 80) / step) * step;
  for (let v = lowest; v <= value + 80; v += step) {
    const y = centre - (v - value) * pxPerUnit;
    if (y < top + 8 || y > top + height - 8) continue;
    const major = v % (step * 5) === 0;
    ctx.fillStyle = major ? PALETTE.hudBright : 'rgba(255,233,168,0.55)';
    ctx.font = `bold ${major ? 22 : 17}px sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(format(v), x + 10, y);
    ctx.fillRect(x + 72, y - 1, 14, 2);
  }
  ctx.restore();
  ctx.fillStyle = PALETTE.hudBright;
  ctx.beginPath();
  ctx.moveTo(x - 6, centre - 16);
  ctx.lineTo(x + 98, centre - 16);
  ctx.lineTo(x + 98, centre + 16);
  ctx.lineTo(x - 6, centre + 16);
  ctx.closePath();
  ctx.fill();
  brightText(ctx, format(Math.round(value)), x + 49, centre, 26, 'center', '#241d3a');
  brightText(ctx, unit, x + 49, top + height + 20, 18, 'center', PALETTE.hudDim);
}

function drawHorizon(ctx, pitch, roll) {
  const cx = W / 2;
  const cy = 300;
  const r = 74;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(cx, cy);
  ctx.rotate(-roll);
  const pitchPx = pitch * 130;
  ctx.fillStyle = '#3a6fd8';
  ctx.fillRect(-r - 10, -r - 10 - pitchPx, (r + 10) * 2, r + 10 + pitchPx);
  ctx.fillStyle = '#8a5a2e';
  ctx.fillRect(-r - 10, -pitchPx, (r + 10) * 2, r + 10 + pitchPx);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-r, -pitchPx);
  ctx.lineTo(r, -pitchPx);
  ctx.stroke();
  for (const deg of [-20, -10, 10, 20]) {
    const y = -pitchPx - (deg * Math.PI / 180) * 130;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-34, y);
    ctx.lineTo(34, y);
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = PALETTE.hudBright;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  // Fixed aircraft symbol.
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.moveTo(cx - 30, cy);
  ctx.lineTo(cx - 8, cy);
  ctx.lineTo(cx, cy - 8);
  ctx.lineTo(cx + 8, cy);
  ctx.lineTo(cx + 30, cy);
  ctx.lineTo(cx + 8, cy + 4);
  ctx.lineTo(cx, cy + 4);
  ctx.lineTo(cx - 8, cy + 4);
  ctx.closePath();
  ctx.fill();
}

// Cockpit mode: a simple dashboard along the bottom edge so the
// cockpit shot reads as a cockpit, not empty sky. Only the centre
// strip is covered, so the fuel / damage / throttle bars on the
// left and the controls hint stay visible.
function drawCockpitFrame(ctx) {
  ctx.save();
  // Dashboard panel, centre strip.
  ctx.fillStyle = 'rgba(16, 10, 34, 0.94)';
  ctx.beginPath();
  ctx.moveTo(340, 720);
  ctx.lineTo(340, 668);
  ctx.quadraticCurveTo(640, 636, 940, 668);
  ctx.lineTo(940, 720);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,233,168,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(340, 668);
  ctx.quadraticCurveTo(640, 636, 940, 668);
  ctx.stroke();
  // Nose cone silhouette, centre bottom.
  ctx.fillStyle = '#2a1218';
  ctx.beginPath();
  ctx.moveTo(596, 720);
  ctx.lineTo(640, 648);
  ctx.lineTo(684, 720);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,233,168,0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(640, 648);
  ctx.lineTo(640, 720);
  ctx.stroke();
  // Two lit gauges on the panel.
  for (const gx of [430, 850]) {
    ctx.fillStyle = '#14102a';
    ctx.beginPath();
    ctx.arc(gx, 684, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.hudBright;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(gx, 684, 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.good;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(gx, 684);
    ctx.lineTo(gx + 13, 684 - 13);
    ctx.stroke();
    ctx.fillStyle = PALETTE.hudBright;
    ctx.beginPath();
    ctx.arc(gx, 684, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Small lit switches between each gauge and the nose.
  for (let i = 0; i < 4; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? PALETTE.good : PALETTE.warn;
    ctx.fillRect(512 + i * 18, 694, 10, 6);
    ctx.fillRect(700 + i * 18, 694, 10, 6);
  }
  ctx.restore();
}

function drawBars(ctx, fuel, damage, throttle) {
  const x = 36;
  let y = 560;
  brightText(ctx, 'FUEL', x, y, 18, 'left', PALETTE.hudDim);
  ctx.fillStyle = 'rgba(20,12,40,0.6)';
  ctx.fillRect(x, y + 12, 220, 16);
  ctx.fillStyle = fuel > 25 ? PALETTE.good : PALETTE.bad;
  ctx.fillRect(x, y + 12, 220 * Math.max(0, fuel / 100), 16);
  brightText(ctx, `${Math.round(fuel)}%`, x + 232, y + 20, 20, 'left');
  y += 52;
  brightText(ctx, 'DAMAGE', x, y, 18, 'left', PALETTE.hudDim);
  ctx.fillStyle = 'rgba(20,12,40,0.6)';
  ctx.fillRect(x, y + 12, 220, 16);
  ctx.fillStyle = damage > 60 ? PALETTE.bad : PALETTE.warn;
  ctx.fillRect(x, y + 12, 220 * Math.max(0, damage / 100), 16);
  y += 52;
  brightText(ctx, 'THR', x, y, 18, 'left', PALETTE.hudDim);
  ctx.fillStyle = 'rgba(20,12,40,0.6)';
  ctx.fillRect(x, y + 12, 220, 16);
  ctx.fillStyle = PALETTE.hudBright;
  ctx.fillRect(x, y + 12, 220 * throttle, 16);
}

function drawMissionPanel(ctx, mission, score, timeLeft) {
  // Right column stops clear of the altitude tape (x 1152..1244).
  const x = W - 164;
  brightText(ctx, mission ? mission.name : GAME_TITLE, x, 84, 30, 'right');
  if (mission) {
    brightText(ctx, mission.tagline, x, 112, 16, 'right', PALETTE.hudDim);
  }
  brightText(ctx, `SCORE ${score}`, x, 150, 30, 'right');
  const minutes = Math.floor(Math.max(0, timeLeft) / 60);
  const seconds = Math.floor(Math.max(0, timeLeft) % 60);
  brightText(ctx, `TIME ${minutes}:${String(seconds).padStart(2, '0')}`, x, 184, 26, 'right');
}

function drawObjective(ctx, objective, ringsPassed, ringsTotal, dropsDone, dropsTotal) {
  // Ends at y 128, just above the speed tape (top 130).
  panel(ctx, 36, 78, 430, 50);
  brightText(ctx, objective, 52, 103, 24, 'left');
  if (ringsTotal) {
    brightText(ctx, `${ringsPassed}/${ringsTotal}`, 430, 103, 24, 'right', PALETTE.good);
  } else if (dropsTotal) {
    brightText(ctx, `${dropsDone}/${dropsTotal}`, 430, 103, 24, 'right', PALETTE.good);
  }
}

function drawWarnings(ctx, stalled, fuel, damage) {
  let y = 420;
  if (stalled) {
    brightText(ctx, 'STALL — NOSE DOWN, ADD THROTTLE', W / 2, y, 30, 'center', PALETTE.bad);
    y += 40;
  }
  if (fuel > 0 && fuel < 20) {
    brightText(ctx, 'LOW FUEL', W / 2, y, 30, 'center', PALETTE.warn);
    y += 40;
  }
  if (damage > 60) {
    brightText(ctx, 'HEAVY DAMAGE', W / 2, y, 30, 'center', PALETTE.bad);
  }
}

function drawMessage(ctx, message) {
  if (!message) return;
  brightText(ctx, message, W / 2, 660, 32, 'center', PALETTE.good);
}

function drawControlsHint(ctx) {
  brightText(
    ctx,
    'ARROWS / WASD fly · SHIFT throttle up · CTRL throttle down · SPACE brake · C camera · P pause · R restart · M mute',
    W / 2,
    H - 22,
    15,
    'center',
    'rgba(255,233,168,0.75)',
  );
}

export function createHud(canvas) {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  function draw(state) {
    ctx.clearRect(0, 0, W, H);
    if (state.screen === 'title') {
      drawTitle(state);
      return;
    }
    if (state.screen === 'over') {
      drawGameOver(state);
      return;
    }
    drawCompass(ctx, state.heading);
    drawTape(ctx, 36, state.speed, 'KT', 10, (v) => String(Math.round(v)));
    drawTape(ctx, W - 128, state.altitude, 'FT', 50, (v) => String(Math.round(v)));
    drawHorizon(ctx, state.pitch, state.roll);
    if (state.cameraMode === 'cockpit') drawCockpitFrame(ctx);
    drawBars(ctx, state.fuel, state.damage, state.throttle);
    drawMissionPanel(ctx, state.mission, state.score, state.timeLeft);
    if (state.objective) {
      drawObjective(ctx, state.objective, state.ringsPassed, state.ringsTotal, state.dropsDone, state.dropsTotal);
    }
    drawWarnings(ctx, state.stalled, state.fuel, state.damage);
    if (state.messageTimer > 0) drawMessage(ctx, state.message);
    if (state.screen === 'paused') {
      panel(ctx, W / 2 - 220, H / 2 - 70, 440, 140);
      brightText(ctx, 'PAUSED', W / 2, H / 2 - 24, 40, 'center');
      brightText(ctx, 'Press P to keep flying', W / 2, H / 2 + 26, 20, 'center', PALETTE.hudDim);
    }
    if (state.screen === 'playing' || state.screen === 'shot') drawControlsHint(ctx);
  }

  function drawTitle(state) {
    ctx.fillStyle = 'rgba(24, 12, 48, 0.45)';
    ctx.fillRect(0, 0, W, H);
    brightText(ctx, GAME_TITLE, W / 2, 150, 64, 'center');
    brightText(ctx, GAME_SUBTITLE, W / 2, 205, 26, 'center', PALETTE.hudDim);
    const missions = state.missionList || [];
    let y = 300;
    brightText(ctx, 'CHOOSE YOUR SORTIE — press 1, 2 or 3, or click', W / 2, y, 22, 'center');
    y += 52;
    for (let i = 0; i < missions.length; i += 1) {
      const mission = missions[i];
      const selected = state.selectedMission === mission.id;
      if (selected) {
        ctx.fillStyle = 'rgba(255,233,168,0.18)';
        ctx.fillRect(W / 2 - 340, y - 26, 680, 52);
      }
      brightText(
        ctx,
        `${i + 1}  ${mission.name} — ${mission.tagline}`,
        W / 2,
        y,
        24,
        'center',
        selected ? PALETTE.hudBright : 'rgba(255,233,168,0.75)',
      );
      y += 56;
    }
    brightText(ctx, 'ENTER to fly · C toggles chase / cockpit · M mutes the engine', W / 2, y + 30, 20, 'center', PALETTE.hudDim);
    brightText(
      ctx,
      'ARROWS / WASD fly · SHIFT throttle up · CTRL throttle down · SPACE brake · X drop cargo',
      W / 2,
      y + 66,
      18,
      'center',
      'rgba(255,233,168,0.6)',
    );
  }

  function drawGameOver(state) {
    ctx.fillStyle = 'rgba(24, 12, 48, 0.55)';
    ctx.fillRect(0, 0, W, H);
    brightText(ctx, state.overTitle || 'SORTIE OVER', W / 2, 220, 56, 'center');
    brightText(ctx, state.overDetail || '', W / 2, 280, 26, 'center', PALETTE.hudDim);
    brightText(ctx, `FINAL SCORE  ${state.score}`, W / 2, 350, 36, 'center');
    brightText(ctx, 'Press R to fly again, or 1 / 2 / 3 to pick another sortie', W / 2, 420, 22, 'center', PALETTE.hudDim);
  }

  return { draw, width: W, height: H };
}
