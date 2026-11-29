// Canvas rendering for Tinkerfall Yard: scenery, bodies, toolbar and HUD.

import { STAGE_W, STAGE_H, GROUND_Y, MATERIALS } from './config.js';
import { ghostSize, snapped } from './tools.js';
import { goalText, allStarsDown } from './goals.js';

const { Composite } = window.Matter;

export function drawScene(ctx, state, tools, buttons, view) {
  ctx.save();
  if (state.shake > 0.4) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawSky(ctx, state.time);
  drawHills(ctx);
  drawGround(ctx);
  drawCannon(ctx);
  drawShadows(ctx, state);
  drawBodies(ctx, state);
  drawParticles(ctx, state);
  drawGhost(ctx, tools);
  drawFloaters(ctx, state);
  ctx.restore();
  drawToolbar(ctx, tools, buttons, view);
  drawHud(ctx, state, tools, view);
  if (allStarsDown(state)) drawWinBanner(ctx);
}

function drawSky(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, STAGE_H);
  sky.addColorStop(0, '#7ec8f7');
  sky.addColorStop(0.55, '#bfe6fb');
  sky.addColorStop(1, '#fdf3d8');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.arc(1150, 120, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 290 + time * 0.008) % (STAGE_W + 240)) - 120;
    const cy = 96 + (i % 3) * 44;
    cloud(ctx, cx, cy, 1 + (i % 2) * 0.35);
  }
}

function cloud(ctx, x, y, scale) {
  ctx.beginPath();
  ctx.ellipse(x, y, 52 * scale, 18 * scale, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 34 * scale, y + 4, 34 * scale, 13 * scale, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 36 * scale, y + 4, 36 * scale, 14 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawHills(ctx) {
  ctx.fillStyle = '#9fd08a';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.quadraticCurveTo(220, GROUND_Y - 130, 470, GROUND_Y);
  ctx.quadraticCurveTo(760, GROUND_Y - 90, 1010, GROUND_Y);
  ctx.quadraticCurveTo(1160, GROUND_Y - 120, STAGE_W, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7fb96b';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.quadraticCurveTo(340, GROUND_Y - 64, 680, GROUND_Y);
  ctx.quadraticCurveTo(980, GROUND_Y - 54, STAGE_W, GROUND_Y);
  ctx.closePath();
  ctx.fill();
}

function drawGround(ctx) {
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(0, GROUND_Y, STAGE_W, STAGE_H - GROUND_Y);
  ctx.fillStyle = '#69a84f';
  ctx.fillRect(0, GROUND_Y, STAGE_W, 12);
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  for (let x = 24; x < STAGE_W; x += 72) {
    ctx.beginPath();
    ctx.ellipse(x + (x % 37), GROUND_Y + 34, 16, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCannon(ctx) {
  const x = 84;
  const y = GROUND_Y - 86;
  ctx.fillStyle = '#3c465c';
  ctx.beginPath();
  ctx.arc(x, y, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 6, y - 44, 52, 18);
  ctx.fillStyle = '#222a3c';
  ctx.beginPath();
  ctx.arc(x, y, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a6a86';
  ctx.fillRect(x - 26, y + 18, 52, 10);
}

function drawShadows(ctx, state) {
  ctx.fillStyle = 'rgba(40,30,10,0.22)';
  for (const body of Composite.allBodies(state.world)) {
    if (body.isStatic) continue;
    const height = Math.max(0, GROUND_Y - body.position.y);
    const spread = Math.max(12, 44 - height * 0.05);
    ctx.beginPath();
    ctx.ellipse(body.position.x, GROUND_Y + 8, spread, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function bodyPath(ctx, body) {
  const v = body.vertices;
  ctx.beginPath();
  ctx.moveTo(v[0].x, v[0].y);
  for (let i = 1; i < v.length; i++) ctx.lineTo(v[i].x, v[i].y);
  ctx.closePath();
}

function drawBodies(ctx, state) {
  const bodies = Composite.allBodies(state.world);
  for (const body of bodies) {
    const kind = body.plugin.kind;
    if (kind === 'ground' || kind === 'wall') continue;
    if (kind === 'pedestal') drawPedestal(ctx, body);
    else if (kind === 'star') drawStarCrate(ctx, body);
    else if (kind === 'wheel') drawWheel(ctx, body);
    else if (body.circleRadius) drawBallBody(ctx, body);
    else drawBoxBody(ctx, body);
  }
}

function drawPedestal(ctx, body) {
  bodyPath(ctx, body);
  ctx.fillStyle = '#6f7b92';
  ctx.fill();
  ctx.strokeStyle = '#454f63';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  const b = body.bounds;
  ctx.fillRect(b.min.x + 4, b.min.y + 4, b.max.x - b.min.x - 8, 8);
}

function drawBoxBody(ctx, body) {
  const mat = MATERIALS[body.plugin.material] || MATERIALS.wood;
  bodyPath(ctx, body);
  ctx.fillStyle = mat.fill;
  ctx.fill();
  ctx.strokeStyle = mat.edge;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.save();
  bodyPath(ctx, body);
  ctx.clip();
  ctx.translate(body.position.x, body.position.y);
  ctx.rotate(body.angle);
  const w = body.bounds.max.x - body.bounds.min.x;
  const h = body.bounds.max.y - body.bounds.min.y;
  ctx.strokeStyle = mat.grain;
  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.55;
  if (body.plugin.material === 'wood') {
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(-w / 2, i * h / 6 + Math.sin(body.plugin.seed * 9 + i) * 2);
      ctx.lineTo(w / 2, i * h / 6 - Math.sin(body.plugin.seed * 7 + i) * 2);
      ctx.stroke();
    }
  } else if (body.plugin.material === 'stone') {
    ctx.fillStyle = mat.grain;
    for (let i = 0; i < 7; i++) {
      const px = Math.sin(body.plugin.seed * 40 + i * 2.4) * w * 0.36;
      const py = Math.cos(body.plugin.seed * 31 + i * 1.7) * h * 0.34;
      ctx.beginPath();
      ctx.arc(px, py, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (body.plugin.material === 'ice') {
    ctx.strokeStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-w * 0.3, -h * 0.3);
    ctx.lineTo(-w * 0.05, h * 0.3);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBallBody(ctx, body) {
  const mat = MATERIALS[body.plugin.material] || MATERIALS.rubber;
  const r = body.circleRadius;
  ctx.beginPath();
  ctx.arc(body.position.x, body.position.y, r, 0, Math.PI * 2);
  ctx.fillStyle = mat.fill;
  ctx.fill();
  ctx.strokeStyle = mat.edge;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.save();
  ctx.translate(body.position.x, body.position.y);
  ctx.rotate(body.angle);
  ctx.strokeStyle = mat.grain;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.62, 0.4, 2.4);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.arc(body.position.x - r * 0.32, body.position.y - r * 0.36, r * 0.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawWheel(ctx, body) {
  const r = body.circleRadius;
  ctx.beginPath();
  ctx.arc(body.position.x, body.position.y, r, 0, Math.PI * 2);
  ctx.fillStyle = '#4a5468';
  ctx.fill();
  ctx.strokeStyle = '#232a38';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.save();
  ctx.translate(body.position.x, body.position.y);
  ctx.rotate(body.angle);
  ctx.strokeStyle = '#cfd8e6';
  ctx.lineWidth = 4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(i * Math.PI * 2 / 3) * (r - 5), Math.sin(i * Math.PI * 2 / 3) * (r - 5));
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(body.position.x, body.position.y, 6, 0, Math.PI * 2);
  ctx.fill();
}

function drawStarCrate(ctx, body) {
  bodyPath(ctx, body);
  ctx.fillStyle = body.plugin.down ? '#c9a227' : '#ffd94d';
  ctx.fill();
  ctx.strokeStyle = '#9c7a12';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.save();
  ctx.translate(body.position.x, body.position.y);
  ctx.rotate(body.angle);
  drawStar(ctx, 0, 0, 15, 7, '#fff7cc');
  ctx.restore();
  if (!body.plugin.down) {
    ctx.fillStyle = 'rgba(255,217,77,0.25)';
    ctx.beginPath();
    ctx.arc(body.position.x, body.position.y, 38, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStar(ctx, x, y, outer, inner, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawGhost(ctx, tools) {
  const size = ghostSize(tools);
  if (!size) return;
  const p = snapped(tools, tools.mouse.x, tools.mouse.y);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(tools.angle);
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#2b6cb0';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  if (size.round) {
    ctx.beginPath();
    ctx.arc(0, 0, size.w / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillRect(-size.w / 2, -size.h / 2, size.w, size.h);
    ctx.strokeRect(-size.w / 2, -size.h / 2, size.w, size.h);
  }
  ctx.restore();
}

function drawFloaters(ctx, state) {
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, f.life);
    ctx.fillStyle = f.color;
    ctx.strokeStyle = 'rgba(60,40,0,0.6)';
    ctx.lineWidth = 4;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawToolbar(ctx, tools, buttons, view) {
  ctx.fillStyle = 'rgba(16,24,43,0.88)';
  roundRect(ctx, 8, 8, STAGE_W - 16, 62, 12);
  ctx.fill();
  for (const b of buttons) {
    const active = (b.kind === 'tool' && tools.tool === b.id)
      || (b.id === 'slow' && view.slow)
      || (b.id === 'gravity' && view.gravityIndex !== 0);
    ctx.fillStyle = active ? '#ffd94d' : '#2a3854';
    roundRect(ctx, b.x, b.y, b.w, b.h, 9);
    ctx.fill();
    ctx.fillStyle = active ? '#3a2c00' : '#e8eef7';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + 24);
    ctx.font = '11px system-ui, sans-serif';
    ctx.globalAlpha = 0.75;
    const sub = b.kind === 'tool' ? b.key : (b.id === 'gravity' ? view.gravityLabel : '');
    if (sub) ctx.fillText(sub, b.x + b.w / 2, b.y + 42);
    ctx.globalAlpha = 1;
  }
}

function drawHud(ctx, state, tools, view) {
  ctx.fillStyle = 'rgba(16,24,43,0.82)';
  roundRect(ctx, 14, 82, 430, 64, 10);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TINKERFALL YARD', 28, 110);
  ctx.fillStyle = '#e8eef7';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(goalText(state), 28, 134);
  ctx.fillStyle = 'rgba(16,24,43,0.82)';
  roundRect(ctx, STAGE_W - 264, 82, 250, 64, 10);
  ctx.fill();
  ctx.fillStyle = '#e8eef7';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`Score ${state.score}`, STAGE_W - 28, 110);
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText(`Material: ${MATERIALS[tools.material].label} (M)`, STAGE_W - 28, 134);
  ctx.fillStyle = 'rgba(16,24,43,0.75)';
  roundRect(ctx, 14, STAGE_H - 40, STAGE_W - 28, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#dbe7f5';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Click: place part   Drag with Grab: throw   R: rotate   M: material   L: launch   G: grid   Space: pause', STAGE_W / 2, STAGE_H - 20);
  if (view.paused) {
    ctx.fillStyle = 'rgba(10,16,30,0.45)';
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillText('PAUSED', STAGE_W / 2, STAGE_H / 2);
  }
}

function drawWinBanner(ctx) {
  ctx.fillStyle = 'rgba(16,24,43,0.85)';
  roundRect(ctx, STAGE_W / 2 - 260, 150, 520, 84, 14);
  ctx.fill();
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 3;
  roundRect(ctx, STAGE_W / 2 - 260, 150, 520, 84, 14);
  ctx.stroke();
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 32px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('YARD CLEARED!', STAGE_W / 2, 188);
  ctx.fillStyle = '#e8eef7';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('Build something taller and topple it again', STAGE_W / 2, 214);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
