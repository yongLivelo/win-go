/** A ball in a round cage with radius 1 and its center at 0, 0. */
export type Tumbler = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
};

export const RADIUS = 0.18;
const GRAVITY = 16;
const SWIRL = 3;
const BOUNCE = 0.8;
const MAX_SPEED = 7;

/** Spread like sunflower seeds, so none start inside each other. */
export const makeTumblers = (count: number): Tumbler[] =>
  Array.from({ length: count }, (_, i) => {
    const distance = Math.sqrt((i + 0.5) / count) * (1 - RADIUS);
    return {
      x: Math.cos(i * 2.39996) * distance,
      y: Math.sin(i * 2.39996) * distance,
      vx: 0,
      vy: 0,
      angle: i,
    };
  });

/** The way the hand pushes at this moment. */
export const handAt = (time: number) => ({
  x: Math.sin(time * 13) * 45,
  y: Math.cos(time * 17) * 60,
});

const separate = (balls: Tumbler[]) => {
  for (let i = 0; i < balls.length; i++) {
    for (let j = i + 1; j < balls.length; j++) {
      const a = balls[i];
      const b = balls[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const distance = Math.hypot(dx, dy) || 1e-6;
      const overlap = 2 * RADIUS - distance;
      if (overlap <= 0) continue;
      const nx = dx / distance;
      const ny = dy / distance;
      a.x -= (nx * overlap) / 2;
      a.y -= (ny * overlap) / 2;
      b.x += (nx * overlap) / 2;
      b.y += (ny * overlap) / 2;
      const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (closing <= 0) continue;
      const push = (closing * (1 + BOUNCE)) / 2;
      a.vx -= push * nx;
      a.vy -= push * ny;
      b.vx += push * nx;
      b.vy += push * ny;
    }
  }

  // Last, so no ball is ever drawn outside the cage.
  for (const ball of balls) {
    const distance = Math.hypot(ball.x, ball.y);
    if (distance <= 1 - RADIUS) continue;
    const nx = ball.x / distance;
    const ny = ball.y / distance;
    ball.x = nx * (1 - RADIUS);
    ball.y = ny * (1 - RADIUS);
    const outward = ball.vx * nx + ball.vy * ny;
    if (outward <= 0) continue;
    ball.vx -= outward * (1 + BOUNCE) * nx;
    ball.vy -= outward * (1 + BOUNCE) * ny;
  }
};

/** Moves the balls `dt` seconds on. `vigor` is how wild the shaking is. */
export const tumble = (
  balls: Tumbler[],
  time: number,
  dt: number,
  vigor = 1,
) => {
  const hand = handAt(time);
  const maxSpeed = MAX_SPEED * vigor;
  for (const ball of balls) {
    ball.vx += (hand.x * vigor - ball.y * SWIRL) * dt;
    ball.vy += (hand.y * vigor + ball.x * SWIRL + GRAVITY) * dt;
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed > maxSpeed) {
      ball.vx *= maxSpeed / speed;
      ball.vy *= maxSpeed / speed;
    }
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.angle += ball.vx * dt * 2;
  }

  // A few rounds: in a pile, moving one ball pushes it into the next.
  for (let round = 0; round < 4; round++) separate(balls);
};
