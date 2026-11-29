// Toolbar and placement tools for Tinkerfall Yard.

import { TOOLS, ACTIONS, GRID, STAGE_W } from './config.js';
import { addBlock, addPlank, addBall, addWheel, addRamp, removeBodyAt, burst } from './world.js';

export function createTools() {
  return {
    tool: 'block',
    material: 'wood',
    angle: 0,
    snap: true,
    mouse: { x: 640, y: 340, down: false },
    grabConstraint: null,
  };
}

export function toolbarButtons() {
  const buttons = [];
  const toolW = 78;
  const gap = 6;
  let x = 14;
  for (const tool of TOOLS) {
    buttons.push({ ...tool, kind: 'tool', x, y: 12, w: toolW, h: 52 });
    x += toolW + gap;
  }
  let ax = STAGE_W - 14;
  for (let i = ACTIONS.length - 1; i >= 0; i--) {
    const w = ACTIONS[i].id === 'gravity' ? 92 : 72;
    ax -= w;
    buttons.push({ ...ACTIONS[i], kind: 'action', x: ax, y: 12, w, h: 52 });
    ax -= gap;
  }
  return buttons;
}

export function hitButton(buttons, x, y) {
  return buttons.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) || null;
}

export function snapped(tools, x, y) {
  if (!tools.snap) return { x, y };
  return { x: Math.round(x / GRID) * GRID, y: Math.round(y / GRID) * GRID };
}

export function placeAt(state, tools, x, y) {
  const p = snapped(tools, x, y);
  const mat = tools.material;
  switch (tools.tool) {
    case 'block': addBlock(state, p.x, p.y, mat, tools.angle); break;
    case 'plank': addPlank(state, p.x, p.y, mat, tools.angle); break;
    case 'ball': addBall(state, p.x, p.y, mat === 'wood' ? 'rubber' : mat); break;
    case 'wheel': addWheel(state, p.x, p.y, mat); break;
    case 'ramp': addRamp(state, p.x, p.y, mat, tools.angle); break;
    case 'erase': removeBodyAt(state, x, y); return;
    default: return;
  }
  burst(state, p.x, p.y, 6, '#ffffff', 1.4);
}

export function ghostSize(tools) {
  switch (tools.tool) {
    case 'block': return { w: 54, h: 54 };
    case 'plank': return { w: 190, h: 18 };
    case 'ball': return { w: 52, h: 52, round: true };
    case 'wheel': return { w: 60, h: 60, round: true };
    case 'ramp': return { w: 170, h: 60 };
    default: return null;
  }
}

export function rotateTool(tools, direction, fine) {
  const step = fine ? Math.PI / 60 : Math.PI / 12;
  tools.angle += direction * step;
}
