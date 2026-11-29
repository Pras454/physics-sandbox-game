// Goal tracking for Tinkerfall Yard: star crates, score and the win state.

import { GROUND_Y, STAR_POINTS } from './config.js';
import { burst } from './world.js';

const { Composite } = window.Matter;

export function starCrates(state) {
  return Composite.allBodies(state.world).filter((b) => b.plugin.kind === 'star');
}

export function starsDown(state) {
  return starCrates(state).filter((b) => b.plugin.down).length;
}

export function allStarsDown(state) {
  const stars = starCrates(state);
  return stars.length > 0 && stars.every((b) => b.plugin.down);
}

export function updateGoals(state) {
  for (const star of starCrates(state)) {
    if (star.plugin.down) continue;
    const fell = star.position.y > star.plugin.homeY + 110;
    const grounded = star.position.y > GROUND_Y - 34;
    const tipped = Math.abs(Math.sin(star.angle)) > 0.72 && star.position.y > star.plugin.homeY + 40;
    if (fell || grounded || tipped) {
      star.plugin.down = true;
      state.score += STAR_POINTS;
      state.floaters.push({
        x: star.position.x,
        y: star.position.y - 44,
        text: `+${STAR_POINTS}`,
        life: 1,
        color: '#ffd94d',
      });
      burst(state, star.position.x, star.position.y, 22, '#ffd94d', 3);
      if (state.onStarDown) state.onStarDown();
    }
  }
}

export function goalText(state) {
  const total = starCrates(state).length;
  const down = starsDown(state);
  if (total === 0) return 'Free build: make anything';
  if (down === total) return 'All stars down — yard cleared!';
  return `Knock the star crates down: ${down}/${total}`;
}
