import type { Size } from "nsh";

// The scene is measured in Schwarzschild radii, the shader's unit, seen from
// far away and from a little above the disk: a point of the disk at radius
// r and angle a shows at (r cos a, -r sin a sin tilt) units from the hole,
// before the hole bends its light.

/** Where the disk's light ends (`R_OUT` in the shader). */
const DISK = 11;
/** The apps' orbit: the dim rim of the disk, or as far out as a narrow
 * field has room for, down to the least. */
const ORBIT = 10.5;
const ORBIT_MIN = 5;
/** How long the apps take to go around once, in seconds. */
const ORBIT_PERIOD = 300;
/** How far the light of the disk behind the hole is bent over it, under
 * it, and to each side of it. */
const HALO = 6.2;
const UNDER = 4.6;
const HALO_BESIDE = 6.4;
/** The nearest point of the disk, straight under the hole, in degrees: the
 * apps start out evenly around the orbit, as many to each side of it. */
const NEAREST = 270;
/** The camera's height over the disk, in degrees: lower in a wide field,
 * higher in a tall one, whose room is over and under the hole. */
const TILT_WIDE = 9;
const TILT_TALL = 26;
/** The field's proportions (width to height) those two tilts are for. A
 * wide field shows the whole disk; a tall one the hole and the light
 * around it, with the ends of the disk beyond its edges. */
const ASPECT_TALL = 0.6;
const ASPECT_WIDE = 1.5;
/** The most points a unit takes, and the least. */
const UNIT_MAX = 52;
const UNIT_MIN = 4;
/** The room kept clear inside the field's edges. */
const INSET = 8;
/** An app's star (its radius), in units, and the points it is held
 * between. */
const STAR = 1;
const STAR_MIN = 12;
const STAR_MAX = 32;
/** How much smaller than that the smallest star is: each app's star has a
 * size of its own. */
const STAR_SMALLER = 0.16;
/** The room around an app's centre: over it for its star's corona, under it
 * for that and its badge, and beside it for the corona or half its badge. */
const APP_OVER = 54;
const APP_UNDER = 68;
const APP_BESIDE = 52;
/** Light is followed as the shader follows it (`BOUND`, `STEPS` and the
 * step of `ray`), so that an app shows where the disk under it does. */
const BOUND = 12;
const STEPS = 60;

export interface Point {
  x: number;
  y: number;
}

/** An app's star: where its centre is seen in the field and its radius, in
 * points, and where it is in the disk, in units. */
export interface AppStar extends Point {
  radius: number;
  /** How far to the right of the hole it is. */
  beside: number;
  /** How far beyond the hole it is (nearer than the hole: negative). */
  away: number;
}

/** Where everything in a field of some size is: what the shader draws by
 * and what the apps go around in. */
export interface Scene {
  /** The black hole's centre, in points. */
  center: Point;
  /** Points per Schwarzschild radius. */
  unit: number;
  /** The camera's height over the disk, in radians. */
  tilt: number;
  /** The radius of the apps' orbit, in units. */
  orbit: number;
  /** The radius of the largest app's star, in points. */
  star: number;
}

const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), high);
const mix = (from: number, to: number, share: number) => from + (to - from) * share;
const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** How far the apps go around in `seconds`, in radians: the way the disk
 * turns, from the far side to the left and across the near side. */
export const turned = (seconds: number) => (seconds / ORBIT_PERIOD) * 2 * Math.PI;

/** A ray that comes in `beside` units from the hole's axis: how far from
 * the axis it is `depth` units behind the hole, or `null` when the hole
 * takes it or turns it back first. */
function crossing(beside: number, depth: number): number | null {
  let along = -Math.sqrt(BOUND * BOUND - beside * beside);
  let across = beside;
  let goingAlong = 1;
  let goingAcross = 0;
  for (let step = 0; step < STEPS; step++) {
    const r2 = along * along + across * across;
    if (r2 < 1 || goingAlong <= 0) return null;
    const r = Math.sqrt(r2);
    const dt = 0.02 + 0.11 * r;
    const pull = ((-1.5 * beside * beside) / (r2 * r2 * r)) * dt;
    goingAlong += along * pull;
    goingAcross += across * pull;
    const next = along + goingAlong * dt;
    if (next >= depth) return across + (goingAcross * dt * (depth - along)) / (next - along);
    along = next;
    across += goingAcross * dt;
  }
  return null;
}

/** How far from the hole's axis something `beside` units from it and
 * `depth` units behind the hole (in front of it: negative) is seen: where
 * the ray that reaches it comes in, which the hole bends toward itself. */
function seen(beside: number, depth: number): number {
  let low = 0;
  let high = BOUND - 0.01;
  for (let pass = 0; pass < 24; pass++) {
    const middle = (low + high) / 2;
    const at = crossing(middle, depth);
    if (at !== null && at >= beside) high = middle;
    else low = middle;
  }
  return high;
}

/** Lays the hole, its disk and the apps' orbit out in a field of `size`. */
export function layout(size: Size): Scene {
  const wide = clamp((size.width / Math.max(size.height, 1) - ASPECT_TALL) / (ASPECT_WIDE - ASPECT_TALL), 0, 1);
  const tilt = radians(mix(TILT_TALL, TILT_WIDE, wide));
  // How far over the hole an orbit's far point is seen, and how far under
  // it its near point, in units.
  const over = (orbit: number) => seen(orbit * Math.sin(tilt), orbit * Math.cos(tilt));
  const under = (orbit: number) => orbit * Math.sin(tilt);
  const half = size.width / 2;
  // What reaches farthest over the hole and under it is its own light or
  // an app on the widest orbit: units, and the app's room in points.
  const overs = [[HALO, 0], [over(ORBIT), APP_OVER]];
  const unders = [[UNDER, 0], [under(ORBIT), APP_UNDER]];
  const unit = clamp(
    Math.min(
      (half - INSET) / mix(HALO_BESIDE, DISK, wide),
      (half - INSET - APP_BESIDE) / seen(ORBIT_MIN, 0),
      ...overs.flatMap(([up, above]) =>
        unders.map(([down, below]) => (size.height - 2 * INSET - above - below) / (up + down)),
      ),
      UNIT_MAX,
    ),
    UNIT_MIN,
    UNIT_MAX,
  );
  // The widest orbit whose ends, seen a little farther out than they are,
  // leave the apps their room beside.
  const widest = Math.min((half - INSET - APP_BESIDE) / unit, BOUND - 0.01);
  const orbit = clamp(crossing(widest, 0) ?? ORBIT_MIN, ORBIT_MIN, ORBIT);

  const above = Math.max(HALO * unit, over(orbit) * unit + APP_OVER);
  const below = Math.max(UNDER * unit, under(orbit) * unit + APP_UNDER);
  const center = { x: half, y: (size.height - above - below) / 2 + above };
  return { center, unit, tilt, orbit, star: clamp(STAR * unit, STAR_MIN, STAR_MAX) };
}

/** Where `count` apps are once they have gone `turn` radians around
 * `scene`'s orbit, in the apps' order: on the near side where the disk
 * under them is, and on the far side where its light is bent over the
 * hole. */
export function orbit(scene: Scene, count: number, turn: number): AppStar[] {
  return Array.from({ length: count }, (_, index) => {
    const angle = radians(NEAREST) + ((index - (count - 1) / 2) / count) * 2 * Math.PI + turn;
    const beside = scene.orbit * Math.cos(angle);
    const away = scene.orbit * Math.sin(angle);
    const over = away * Math.sin(scene.tilt);
    const off = Math.hypot(beside, over);
    const bent = off > 0 ? seen(off, away * Math.cos(scene.tilt)) / off : 1;
    return {
      x: scene.center.x + beside * bent * scene.unit,
      y: scene.center.y - over * bent * scene.unit,
      radius: scene.star * (1 - STAR_SMALLER * ((index * 0.618) % 1)),
      beside,
      away,
    };
  });
}
