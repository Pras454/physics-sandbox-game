// Physics world for Tinkerfall Yard: engine setup, body factories and scene presets.

import { STAGE_W, STAGE_H, GROUND_Y, MATERIALS } from './config.js';

const { Engine, Bodies, Body, Composite, Constraint, Events } = window.Matter;

let seedCounter = 7;
function nextSeed() {
  seedCounter = (seedCounter * 16807) % 2147483647;
  return seedCounter / 2147483647;
}

export function createWorld() {
  const engine = Engine.create({ enableSleeping: true });
  engine.gravity.y = 1;
  const state = {
    engine,
    world: engine.world,
    particles: [],
    floaters: [],
    score: 0,
    shake: 0,
    time: 0,
    lastImpactAt: 0,
    onImpact: null,
    onStarDown: null,
  };
  addStatics(state);
  Events.on(engine, 'collisionStart', (event) => handleCollisions(state, event));
  return state;
}

function addStatics(state) {
  const ground = Bodies.rectangle(STAGE_W / 2, GROUND_Y + 30, STAGE_W + 400, 60, { isStatic: true, friction: 0.9 });
  ground.plugin.kind = 'ground';
  const left = Bodies.rectangle(-30, STAGE_H / 2, 60, STAGE_H * 2, { isStatic: true });
  left.plugin.kind = 'wall';
  const right = Bodies.rectangle(STAGE_W + 30, STAGE_H / 2, 60, STAGE_H * 2, { isStatic: true });
  right.plugin.kind = 'wall';
  const ceiling = Bodies.rectangle(STAGE_W / 2, -80, STAGE_W + 400, 60, { isStatic: true });
  ceiling.plugin.kind = 'wall';
  Composite.add(state.world, [ground, left, right, ceiling]);
}

function tag(body, kind, material) {
  body.plugin.kind = kind;
  body.plugin.material = material;
  body.plugin.seed = nextSeed();
  return body;
}

function bodyOptions(material) {
  const m = MATERIALS[material];
  return { density: m.density, friction: m.friction, restitution: m.restitution, frictionAir: 0.008 };
}

export function addBlock(state, x, y, material = 'wood', angle = 0, size = 54) {
  const body = Bodies.rectangle(x, y, size, size, { ...bodyOptions(material), angle, chamfer: { radius: 4 } });
  Composite.add(state.world, tag(body, 'block', material));
  return body;
}

export function addPlank(state, x, y, material = 'wood', angle = 0, length = 190) {
  const body = Bodies.rectangle(x, y, length, 18, { ...bodyOptions(material), angle, chamfer: { radius: 3 } });
  Composite.add(state.world, tag(body, 'plank', material));
  return body;
}

export function addBall(state, x, y, material = 'rubber', radius = 26) {
  const body = Bodies.circle(x, y, radius, bodyOptions(material));
  Composite.add(state.world, tag(body, 'ball', material));
  return body;
}

export function addWheel(state, x, y, material = 'stone') {
  const body = Bodies.circle(x, y, 30, { ...bodyOptions(material), friction: 0.9 });
  Composite.add(state.world, tag(body, 'wheel', material));
  return body;
}

export function addRamp(state, x, y, material = 'wood', angle = 0) {
  const body = Bodies.trapezoid(x, y, 170, 60, 0.55, { ...bodyOptions(material), angle });
  Composite.add(state.world, tag(body, 'ramp', material));
  return body;
}

export function addStarCrate(state, x, y) {
  const body = Bodies.rectangle(x, y, 46, 46, { density: 0.0016, friction: 0.5, restitution: 0.1, chamfer: { radius: 5 } });
  body.plugin.kind = 'star';
  body.plugin.homeY = y;
  body.plugin.down = false;
  body.plugin.seed = nextSeed();
  Composite.add(state.world, body);
  return body;
}

export function addPedestal(state, x, height) {
  const body = Bodies.rectangle(x, GROUND_Y - height / 2, 90, height, { isStatic: true, friction: 0.8 });
  body.plugin.kind = 'pedestal';
  Composite.add(state.world, body);
  return body;
}

export function launchBall(state, targetX, targetY) {
  const fromX = 84;
  const fromY = GROUND_Y - 86;
  const ball = addBall(state, fromX, fromY, 'stone', 30);
  const dx = targetX - fromX;
  const dy = targetY - fromY;
  const dist = Math.max(120, Math.hypot(dx, dy));
  const speed = Math.min(30, 13 + dist / 55);
  Body.setVelocity(ball, { x: (dx / dist) * speed, y: (dy / dist) * speed - 4.5 });
  Body.setAngularVelocity(ball, 0.18);
  burst(state, fromX + 24, fromY, 10, '#cfd8e6', 2.2);
  return ball;
}

export function throwBall(state, x, y, vx, vy) {
  const ball = addBall(state, x, y, 'stone', 30);
  Body.setVelocity(ball, { x: vx, y: vy });
  Body.setAngularVelocity(ball, 0.22);
  return ball;
}

export function buildTower(state) {
  clearDynamic(state);
  addPedestal(state, 1010, 150);
  const baseX = 1010;
  const rows = 5;
  for (let row = 0; row < rows; row++) {
    const y = GROUND_Y - 150 - 27 - row * 55;
    const offset = row % 2 === 0 ? 0 : 14;
    addBlock(state, baseX - 58 + offset, y, row % 2 ? 'stone' : 'wood');
    addBlock(state, baseX + 58 - offset, y, row % 2 ? 'wood' : 'stone');
    if (row < rows - 1) addPlank(state, baseX, y - 36, 'wood', 0, 210);
  }
  addStarCrate(state, baseX, GROUND_Y - 150 - rows * 55 - 48);
  addStarCrate(state, 300, GROUND_Y - 190);
  addPedestal(state, 300, 166);
  addStarCrate(state, 640, GROUND_Y - 96);
  addPedestal(state, 640, 72);
  addBall(state, 170, GROUND_Y - 30, 'rubber');
  addBlock(state, 470, GROUND_Y - 27, 'wood');
  addBlock(state, 470, GROUND_Y - 81, 'wood', 0.12);
}

export function buildCart(state) {
  clearDynamic(state);
  addPedestal(state, 210, 210);
  addPlank(state, 330, GROUND_Y - 190, 'wood', 0.22, 330);
  addPlank(state, 560, GROUND_Y - 120, 'wood', 0.1, 260);
  addPedestal(state, 1020, 120);
  addStarCrate(state, 1020, GROUND_Y - 144);
  addStarCrate(state, 1150, GROUND_Y - 24);
  addPedestal(state, 640, 66);
  addStarCrate(state, 640, GROUND_Y - 90);
  const cart = spawnCart(state, 300, GROUND_Y - 235);
  Body.setVelocity(cart.chassis, { x: 8, y: 0 });
  addBlock(state, 880, GROUND_Y - 27, 'stone');
  addBlock(state, 880, GROUND_Y - 81, 'wood');
}

export function spawnCart(state, x, y) {
  const chassis = Bodies.rectangle(x, y, 150, 22, { density: 0.0014, friction: 0.4, restitution: 0.05, chamfer: { radius: 4 } });
  tag(chassis, 'plank', 'wood');
  const wheelA = addWheel(state, x - 52, y + 30);
  const wheelB = addWheel(state, x + 52, y + 30);
  const axleA = Constraint.create({ bodyA: chassis, pointA: { x: -52, y: 12 }, bodyB: wheelA, stiffness: 0.9, length: 18 });
  const axleB = Constraint.create({ bodyA: chassis, pointA: { x: 52, y: 12 }, bodyB: wheelB, stiffness: 0.9, length: 18 });
  const crate = addBlock(state, x, y - 40, 'rubber', 0.05, 48);
  Composite.add(state.world, [chassis, axleA, axleB]);
  return { chassis, wheelA, wheelB, crate };
}

export function buildBridge(state) {
  clearDynamic(state);
  addPedestal(state, 330, 190);
  addPedestal(state, 900, 190);
  addPlank(state, 480, GROUND_Y - 202, 'wood', 0.015, 350);
  addPlank(state, 785, GROUND_Y - 202, 'wood', -0.015, 350);
  addStarCrate(state, 900, GROUND_Y - 214);
  addStarCrate(state, 330, GROUND_Y - 214);
  addPedestal(state, 615, 60);
  addStarCrate(state, 615, GROUND_Y - 84);
  const cart = spawnCart(state, 350, GROUND_Y - 250);
  Body.setVelocity(cart.chassis, { x: 4.2, y: 0 });
  addBall(state, 1080, GROUND_Y - 28, 'ice', 24);
  addBlock(state, 1120, GROUND_Y - 27, 'stone');
}

export function clearDynamic(state) {
  const keep = new Set(['ground', 'wall']);
  for (const body of Composite.allBodies(state.world)) {
    if (!keep.has(body.plugin.kind)) Composite.remove(state.world, body);
  }
  for (const constraint of Composite.allConstraints(state.world)) {
    Composite.remove(state.world, constraint);
  }
  state.particles.length = 0;
  state.floaters.length = 0;
}

export function removeBodyAt(state, x, y) {
  const bodies = Composite.allBodies(state.world).filter((b) => !b.isStatic);
  const found = window.Matter.Query.point(bodies, { x, y })[0];
  if (found) {
    burst(state, found.position.x, found.position.y, 8, '#d8dee9', 1.8);
    Composite.remove(state.world, found);
    return true;
  }
  return false;
}

export function burst(state, x, y, count, color, power = 2) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = (0.4 + Math.random()) * power;
    state.particles.push({
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s - 1.2,
      life: 1,
      decay: 0.02 + Math.random() * 0.03,
      size: 2 + Math.random() * 4,
      color,
    });
  }
}

function handleCollisions(state, event) {
  for (const pair of event.pairs) {
    const speed = Math.max(pair.bodyA.speed, pair.bodyB.speed);
    if (speed < 3.2) continue;
    const contact = pair.contacts && pair.contacts[0];
    const x = contact ? contact.x : (pair.bodyA.position.x + pair.bodyB.position.x) / 2;
    const y = contact ? contact.y : (pair.bodyA.position.y + pair.bodyB.position.y) / 2;
    burst(state, x, y, Math.min(12, 3 + speed), '#e6d7b8', Math.min(3.4, speed * 0.32));
    state.shake = Math.min(6, state.shake + speed * 0.22);
    if (state.onImpact && state.time - state.lastImpactAt > 90) {
      state.lastImpactAt = state.time;
      state.onImpact(Math.min(1, speed / 16));
    }
  }
}

export function stepWorld(state, dtMs) {
  state.time += dtMs;
  Engine.update(state.engine, dtMs);
  for (const p of state.particles) {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.06;
    p.life -= p.decay;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const f of state.floaters) {
    f.y -= 0.7;
    f.life -= 0.012;
  }
  state.floaters = state.floaters.filter((f) => f.life > 0);
  state.shake *= 0.88;
  for (const body of Composite.allBodies(state.world)) {
    if (body.position.y > STAGE_H + 300) Composite.remove(state.world, body);
  }
}
