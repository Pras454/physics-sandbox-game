// Entry point for Tinkerfall Yard: input, game loop, sound and screenshot scenes.

import { STAGE_W, STAGE_H, GRAVITY_MODES, MATERIAL_ORDER, TOOLS } from './config.js';
import { createWorld, buildTower, buildCart, buildBridge, clearDynamic, launchBall, throwBall, stepWorld } from './world.js';
import { updateGoals } from './goals.js';
import { createTools, toolbarButtons, hitButton, placeAt, rotateTool } from './tools.js';
import { drawScene } from './render.js';

const { Composite, Constraint, Query } = window.Matter;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const state = createWorld();
const tools = createTools();
const buttons = toolbarButtons();
const view = { paused: false, slow: false, gravityIndex: 0, gravityLabel: GRAVITY_MODES[0].label };

let audio = null;
function ensureAudio() {
  if (!audio) {
    try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch { audio = null; }
  }
  if (audio && audio.state === 'suspended') audio.resume();
}

function thud(strength) {
  if (!audio) return;
  const t = audio.currentTime;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(90 + strength * 60, t);
  osc.frequency.exponentialRampToValueAtTime(45, t + 0.12);
  gain.gain.setValueAtTime(Math.min(0.25, 0.05 + strength * 0.2), t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
  osc.connect(gain).connect(audio.destination);
  osc.start(t);
  osc.stop(t + 0.15);
}

function chime() {
  if (!audio) return;
  const t = audio.currentTime;
  [880, 1174, 1568].forEach((freq, i) => {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.12, t + i * 0.07);
    gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.07 + 0.3);
    osc.connect(gain).connect(audio.destination);
    osc.start(t + i * 0.07);
    osc.stop(t + i * 0.07 + 0.32);
  });
}

state.onImpact = thud;
state.onStarDown = chime;

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (STAGE_W / rect.width),
    y: (event.clientY - rect.top) * (STAGE_H / rect.height),
  };
}

function runAction(id) {
  ensureAudio();
  if (id === 'tower') { buildTower(state); state.score = 0; }
  else if (id === 'cart') { buildCart(state); state.score = 0; }
  else if (id === 'bridge') { buildBridge(state); state.score = 0; }
  else if (id === 'launch') launchBall(state, tools.mouse.x, tools.mouse.y);
  else if (id === 'gravity') {
    view.gravityIndex = (view.gravityIndex + 1) % GRAVITY_MODES.length;
    const mode = GRAVITY_MODES[view.gravityIndex];
    state.engine.gravity.y = mode.y;
    view.gravityLabel = mode.label;
  } else if (id === 'slow') {
    view.slow = !view.slow;
    state.engine.timing.timeScale = view.slow ? 0.35 : 1;
  } else if (id === 'clear') {
    clearDynamic(state);
    state.score = 0;
  }
}

function startGrab(x, y) {
  const bodies = Composite.allBodies(state.world).filter((b) => !b.isStatic);
  const found = Query.point(bodies, { x, y })[0];
  if (!found) return;
  const constraint = Constraint.create({
    pointA: { x, y },
    bodyB: found,
    pointB: { x: x - found.position.x, y: y - found.position.y },
    stiffness: 0.18,
    damping: 0.08,
    length: 0,
  });
  tools.grabConstraint = constraint;
  Composite.add(state.world, constraint);
}

function endGrab() {
  if (tools.grabConstraint) {
    Composite.remove(state.world, tools.grabConstraint);
    tools.grabConstraint = null;
  }
}

canvas.addEventListener('pointermove', (event) => {
  const p = canvasPoint(event);
  tools.mouse.x = p.x;
  tools.mouse.y = p.y;
  if (tools.grabConstraint) {
    tools.grabConstraint.pointA.x = p.x;
    tools.grabConstraint.pointA.y = p.y;
  }
});

canvas.addEventListener('pointerdown', (event) => {
  ensureAudio();
  const p = canvasPoint(event);
  tools.mouse.x = p.x;
  tools.mouse.y = p.y;
  tools.mouse.down = true;
  const button = hitButton(buttons, p.x, p.y);
  if (button) {
    if (button.kind === 'tool') tools.tool = button.id;
    else runAction(button.id);
    return;
  }
  if (event.button === 2) {
    const was = tools.tool;
    tools.tool = 'erase';
    placeAt(state, tools, p.x, p.y);
    tools.tool = was;
    return;
  }
  if (tools.tool === 'grab') startGrab(p.x, p.y);
  else placeAt(state, tools, p.x, p.y);
});

window.addEventListener('pointerup', () => {
  tools.mouse.down = false;
  endGrab();
});

canvas.addEventListener('contextmenu', (event) => event.preventDefault());

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  const tool = TOOLS.find((t) => t.key === key);
  if (tool) tools.tool = tool.id;
  else if (key === 'r') rotateTool(tools, event.shiftKey ? -1 : 1, event.altKey);
  else if (key === 'm') {
    const i = MATERIAL_ORDER.indexOf(tools.material);
    tools.material = MATERIAL_ORDER[(i + 1) % MATERIAL_ORDER.length];
  } else if (key === 'l') runAction('launch');
  else if (key === 'g') tools.snap = !tools.snap;
  else if (key === ' ') { view.paused = !view.paused; event.preventDefault(); }
});

function fitCanvas() {
  const scale = Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H);
  canvas.style.width = `${Math.floor(STAGE_W * scale)}px`;
  canvas.style.height = `${Math.floor(STAGE_H * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function setupShot(name) {
  if (name === 'collapse') {
    buildTower(state);
    throwBall(state, 800, 270, 16, 3);
    for (let i = 0; i < 27; i++) { stepWorld(state, 1000 / 60); updateGoals(state); }
    tools.tool = 'grab';
    tools.mouse.x = 1010;
    tools.mouse.y = 260;
  } else if (name === 'cart') {
    buildCart(state);
    for (let i = 0; i < 44; i++) { stepWorld(state, 1000 / 60); updateGoals(state); }
    tools.tool = 'wheel';
    tools.mouse.x = 700;
    tools.mouse.y = 420;
  } else if (name === 'build') {
    buildBridge(state);
    for (let i = 0; i < 16; i++) { stepWorld(state, 1000 / 60); updateGoals(state); }
    tools.tool = 'plank';
    tools.angle = -0.28;
    tools.mouse.x = 540;
    tools.mouse.y = 300;
  } else {
    buildTower(state);
  }
}

const params = new URLSearchParams(window.location.search);
setupShot(params.get('shot') || 'default');

let last = performance.now();
function frame(now) {
  const dt = Math.min(33, now - last);
  last = now;
  if (!view.paused) {
    stepWorld(state, dt);
    updateGoals(state);
  }
  drawScene(ctx, state, tools, buttons, view);
  window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
