// Shared constants for Tinkerfall Yard: stage size, materials and tool definitions.

export const STAGE_W = 1280;
export const STAGE_H = 720;
export const GROUND_Y = 664;
export const GRID = 14;

export const MATERIALS = {
  wood:   { label: 'Wood',   density: 0.0012, friction: 0.65, restitution: 0.08, fill: '#b57e46', edge: '#7c5227', grain: '#96683a' },
  stone:  { label: 'Stone',  density: 0.0032, friction: 0.95, restitution: 0.04, fill: '#939cae', edge: '#5d6577', grain: '#79829a' },
  rubber: { label: 'Rubber', density: 0.0008, friction: 0.45, restitution: 0.86, fill: '#e2543e', edge: '#9c3222', grain: '#f2f0e6' },
  ice:    { label: 'Ice',    density: 0.0009, friction: 0.02, restitution: 0.22, fill: '#a9dcef', edge: '#5f9dbd', grain: '#e8f8ff' },
};
export const MATERIAL_ORDER = ['wood', 'stone', 'rubber', 'ice'];

export const TOOLS = [
  { id: 'grab',  label: 'Grab',  key: '1' },
  { id: 'block', label: 'Block', key: '2' },
  { id: 'plank', label: 'Plank', key: '3' },
  { id: 'ball',  label: 'Ball',  key: '4' },
  { id: 'wheel', label: 'Wheel', key: '5' },
  { id: 'ramp',  label: 'Ramp',  key: '6' },
  { id: 'erase', label: 'Erase', key: '7' },
];

export const ACTIONS = [
  { id: 'tower',   label: 'Tower' },
  { id: 'cart',    label: 'Cart' },
  { id: 'bridge',  label: 'Bridge' },
  { id: 'launch',  label: 'Launch' },
  { id: 'gravity', label: 'Gravity' },
  { id: 'slow',    label: 'Slow' },
  { id: 'clear',   label: 'Clear' },
];

export const GRAVITY_MODES = [
  { label: 'Earth', y: 1 },
  { label: 'Moon', y: 0.35 },
  { label: 'Float', y: 0.06 },
];

export const STAR_POINTS = 100;
export const IMPACT_POINTS = 5;
