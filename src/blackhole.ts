/** How many apps the shader draws a hole for (`apps` in its uniforms). */
export const APP_SLOTS = 8;

/** How an app's hole is lit (the `w` of its uniform): as it is, brighter,
 * or brighter with its brightest light in the accent. */
export const REST = 0;
export const HOVERED = 1;
export const OPEN = 2;

/** The most stripes a theme's `flag` has (`flag` in the shader's uniforms). */
export const FLAG_STRIPES = 7;

/**
 * The field: a black hole and its disk, seen from far away and a little
 * above the disk, with a small black hole per app, drawn as a grid of dots
 * in the theme's inks.
 *
 * Each dot is one ray. It starts parallel to the camera's axis and is bent
 * toward the hole as light is (a pull of 1.5 h² / r⁵ along the way, in
 * Schwarzschild radii, `h` the ray's angular momentum), which is what shows
 * the far side of the disk over and under the hole. Where it crosses the
 * disk it takes the disk's light, brighter on the side that turns toward
 * the camera. What it gathers is then dithered to one of five inks.
 *
 * An app's hole is the same hole with a smaller disk leaning its own way,
 * and stands in the field's disk facing the camera: a ray of the field
 * that meets it goes on as a ray of that hole, and only what that lets
 * through as the field's again. So an app behind the hole is seen as the
 * disk behind it is: drawn out over the hole, and again under it. The field's
 * ray goes on bent by the app's hole too, so what is behind an app (the
 * disk, the hole) shows close over its shadow and under it in turn.
 */
export const BLACK_HOLE = /* wgsl */ `
struct Uniforms {
  // The inks, from the background to the brightest.
  ink: array<vec4f, 5>,
  // The apps' holes: the x and y in the box it is seen at (points), the
  // radius of its shadow (points), and how it is lit (0 at rest, 1 hovered,
  // 2 open). A radius of 0 is no hole.
  apps: array<vec4f, 8>,
  // Where each app's hole is in the disk's plane, in Schwarzschild radii: x
  // to the right of the hole, y beyond it (nearer than it: negative).
  spots: array<vec4f, 8>,
  // The ink of an open app's light.
  accent: vec4f,
  // The colors the disk's light takes from its inner edge out, as a flag's
  // stripes from the top down: the first stripes of as many.
  flag: array<vec4f, 7>,
  // The hole's centre in the box, in points.
  center: vec2f,
  // Points per Schwarzschild radius.
  unit: f32,
  // The camera's height over the disk, in radians.
  tilt: f32,
  // A dot and the line after it, in points.
  cell: f32,
  // How many of flag are drawn (none: the inks only).
  stripes: f32,
}

// The disk, from its inner edge to where its light ends, and the share of
// the way there from which that light thins.
const R_IN = 2.2;
const R_OUT = 11.0;
const R_THIN = 0.59;
// A flag's last stripe ends this share of the way to where the light ends,
// about where the disk is last seen.
const FLAG_REACH = 0.75;
// How far either side of the line between two stripes they blend, in
// shares of a stripe (0.5: all the way to the middles).
const FLAG_BLEND = 0.35;
// How much brighter the side turning toward the camera is with a flag: the
// power of the Doppler factor (2 without one).
const FLAG_BEAM = 1.0;
// Rays start on a sphere of this radius, and are done once they leave it.
const BOUND = 12.0;
// No ray passing farther from the hole than this is bent onto the disk.
const BENT = 8.0;
const STEPS = 60;
// How much light fills an ink.
const EXPOSURE = 1.8;
// How fast the disk turns (radians a second at radius 1), and how long its
// gas is wound before it is drawn again unwound, in seconds.
const SPIN = 1.8;
const WIND = 30.0;
// The radius a hole's shadow shows at, in Schwarzschild radii: what the
// radius of an app's hole measures.
const SHADOW = 2.6;
// An app's hole is the same hole, small: its disk ends sooner (and past
// where no ray is bent onto it), is seen from its own height, and is lit
// more, more still while hovered. No light of it is farther from its
// centre than its reach, and the field's gas is gone from next to it within
// this share of that.
const APP_OUT = 6.0;
const APP_BENT = 5.4;
const APP_TILT = 0.3;
const APP_GLOW = 1.6;
const APP_LIFT = 0.8;
const APP_REACH = 6.4;
const APP_CLEAR = 0.55;
// An app's hole bends the light passing right by its shadow toward itself,
// by this many radians at the shadow's edge, a share 1/e of that this many
// of its Schwarzschild radii farther out (over the hole, under it, beside
// it), and none past a few of those. What is behind it, turned over so, is
// carried by its disk's own light bent over the shadow and under it (this
// share of it, fading this many radii out from the shadow); everywhere
// else around the shadow it is only nudged (this share of the bend).
const APP_LENS = 0.5;
const APP_NUDGE = 0.2;
const APP_MIRROR = 0.7;
const APP_MIRROR_FADE = 0.9;
const APP_LENS_OVER = 0.7;
const APP_LENS_UNDER = 0.45;
const APP_LENS_SIDE = 0.2;
// One dot in this many is a star.
const STARS = 0.004;

// An integer hash of the cell p is in: the same on every GPU.
fn hash(p: vec2f) -> f32 {
  let q = bitcast<vec2u>(vec2i(floor(p)));
  var h = (q.x * 1597334677u) ^ (q.y * 3812015801u);
  h = h * 1664525u + 1013904223u;
  h = (h ^ (h >> 16u)) * 2246822519u;
  h = h ^ (h >> 13u);
  return f32(h >> 8u) / 16777216.0;
}

fn noise(p: vec2f) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2f(1.0, 0.0)), u.x),
             mix(hash(i + vec2f(0.0, 1.0)), hash(i + vec2f(1.0, 1.0)), u.x), u.y);
}

// The 4 by 4 ordered dither: a threshold in 0..1 for the dot at a.
fn bayer2(a: vec2f) -> f32 {
  return fract(a.x * 0.5 + a.y * a.y * 0.75);
}
fn bayer4(a: vec2f) -> f32 {
  let m = a - 4.0 * floor(a / 4.0);
  return bayer2(floor(m * 0.5)) * 0.25 + bayer2(m) + 0.03125;
}

// p turned back by the angle a: where the gas now at p was.
fn unwound(p: vec2f, a: f32) -> vec2f {
  let c = cos(a);
  let s = sin(a);
  return vec2f(c * p.x + s * p.y, c * p.y - s * p.x);
}

fn gas(q: vec2f) -> f32 {
  return 0.65 * noise(q * 1.1) + 0.35 * noise(q * 2.9 + vec2f(7.3, 1.9));
}

// A disk that ends at out where a ray going along dir crosses it at hit:
// its light, how much of what is behind it it hides, and how far out it is
// (0 at its inner edge, 1 where a flag ends).
fn disk(hit: vec3f, dir: vec3f, out: f32) -> vec3f {
  let r = length(hit.xz);
  if (r <= R_IN || r >= out) {
    return vec3f(0.0);
  }
  let body = smoothstep(R_IN, R_IN + 0.6, r) * (1.0 - smoothstep(out * R_THIN, out, r));
  let heat = pow(R_IN / r, 1.5);
  // The gas turns faster the nearer it is, which winds it into streaks. Two
  // windings half a turn of the clock apart trade places, so it never
  // winds for good.
  let rate = SPIN * pow(r, -1.5);
  let lap = nsh.time / WIND;
  let first = fract(lap);
  let second = fract(lap + 0.5);
  let a = gas(unwound(hit.xz, rate * (first + 0.5) * WIND));
  let b = gas(unwound(hit.xz, rate * (second + 0.5) * WIND) + vec2f(31.0, 17.0));
  let grain = mix(b, a, 1.0 - abs(2.0 * first - 1.0));
  let rings = 0.7 + 0.6 * noise(vec2f(r * 2.6, 4.0));
  // The side turning toward the camera is the brighter one.
  let speed = sqrt(0.5 / r);
  let toward = dot(vec3f(-hit.z, 0.0, hit.x) / r, -normalize(dir));
  // With a flag, only some of that, so its stripes show all the way round.
  let beam = pow(1.0 / (1.0 - speed * toward), select(2.0, FLAG_BEAM, uniforms.stripes > 0.5));
  let share = clamp((r - R_IN) / (out * FLAG_REACH - R_IN), 0.0, 1.0);
  return vec3f(heat * body * (0.25 + grain) * rings * beam, body * 0.92, share);
}

// Of two pieces of light (how far out on its disk, how bright), the brighter.
fn brighter(a: vec2f, b: vec2f) -> vec2f {
  return select(a, b, b.y > a.y);
}

// What a ray gathered.
struct Seen {
  // Its light, and how much of the sky behind it shows.
  light: f32,
  clear: f32,
  // How far out on its disk its brightest light came from, and how bright.
  tint: vec2f,
  // The app's hole it went through first (its item of apps; none: a radius
  // of 0), where, in that hole's own Schwarzschild radii from its centre (x
  // right, y up), and how that hole's disk leans. Then front is the light
  // gathered before that hole and how much of what is behind shows, and
  // light and clear are of what is beyond the hole.
  hole: vec4f,
  at: vec2f,
  roll: f32,
  front: vec2f,
  front_tint: vec2f,
}

fn nothing() -> Seen {
  return Seen(0.0, 1.0, vec2f(0.0), vec4f(0.0), vec2f(0.0), 0.0, vec2f(0.0, 1.0), vec2f(0.0));
}

// Whether the ray of the dot at s passes clear of a disk that ends at out,
// seen from tilt radians over it: farther out than any ray is bent onto it
// (bent) and, unbent, crossing its plane beyond it.
fn clears(s: vec2f, tilt: f32, out: f32, bent: f32) -> bool {
  let across = s.y / sin(tilt);
  return dot(s, s) > bent * bent && s.x * s.x + across * across > out * out;
}

// The ray of the dot at s, in units from a hole's centre (x right, y up),
// seen from tilt radians over its disk, which ends at out. The field's ray
// also meets the apps' holes: each faces the camera from its spot in the
// disk, so a ray bent around the hole meets one behind it over the hole,
// and another under it. A hole has taken the gas next to it: what the ray
// crossed last before it, and what it crosses next.
fn ray(s: vec2f, tilt: f32, out: f32, field: bool, lens: f32) -> Seen {
  var seen = nothing();
  let b2 = dot(s, s);
  if (b2 >= BOUND * BOUND) {
    return seen;
  }
  let ce = cos(tilt);
  let se = sin(tilt);
  let forward = vec3f(0.0, -se, ce);
  let up = vec3f(0.0, ce, se);
  var pos = vec3f(s.x, 0.0, 0.0) + up * s.y - forward * sqrt(BOUND * BOUND - b2);
  var vel = forward;
  var h2 = dot(cross(pos, vel), cross(pos, vel));
  var light = 0.0;
  var tint = vec2f(0.0);
  var through = 1.0;
  var sky = 1.0;
  // What was gathered before the last crossing of the disk, and the app's
  // hole the ray met: its spot in the disk, and its Schwarzschild radii a
  // unit (none: 0).
  var prior = vec2f(0.0, 1.0);
  var prior_tint = vec2f(0.0);
  var gap = vec3f(0.0);
  for (var i = 0; i < STEPS; i++) {
    let r2 = dot(pos, pos);
    if (r2 < 1.0) {
      sky = 0.0;
      break;
    }
    if (r2 > BOUND * BOUND * 1.02 && dot(pos, vel) > 0.0) {
      break;
    }
    let r = sqrt(r2);
    let dt = 0.02 + 0.11 * r;
    vel += pos * (-1.5 * h2 / (r2 * r2 * r)) * dt;
    let next = pos + vel * dt;
    if (field && seen.hole.z <= 0.0) {
      let before = dot(pos, forward);
      let after = dot(next, forward);
      for (var j = 0; j < 8; j++) {
        let app = uniforms.apps[j];
        let spot = uniforms.spots[j].xy;
        let depth = spot.y * ce;
        if (app.z <= 0.0 || before >= depth || after < depth) {
          continue;
        }
        let here = mix(pos, next, (depth - before) / (after - before));
        let off = (vec2f(here.x, dot(here, up)) - vec2f(spot.x, spot.y * se)) * (uniforms.unit * SHADOW / app.z);
        let far = length(off);
        if (far < APP_REACH) {
          let taken = 1.0 - smoothstep(APP_CLEAR * APP_REACH, APP_REACH, far);
          gap = vec3f(spot, uniforms.unit * SHADOW / app.z);
          seen.hole = app;
          seen.at = off;
          // Each app's disk leans its own way.
          seen.roll = select(-1.0, 1.0, j % 2 == 0) * (0.2 + 0.12 * fract(f32(j) * 0.618));
          seen.front = mix(vec2f(light, through), prior, taken);
          seen.front_tint = select(tint, prior_tint, taken > 0.5);
          light = 0.0;
          tint = vec2f(0.0);
          through = 1.0;
          // It goes on bent toward the hole's centre, and around the hole
          // as before: past the gas next to the hole, onto what is behind
          // it. The band it is bent in follows the hole's disk: widest over
          // the hole, then under it, thin beside it.
          let q = unwound(off, seen.roll);
          let rise = smoothstep(0.2, 0.9, abs(q.y) / max(far, 1e-4));
          let band = mix(APP_LENS_SIDE, select(APP_LENS_UNDER, APP_LENS_OVER, q.y > 0.0), rise);
          let edge = max(far - SHADOW, 0.0);
          let bend = lens * APP_LENS * exp(-edge / band) * (1.0 - smoothstep(2.0 * band, 4.0 * band, edge));
          let toward = -(off.x * vec3f(1.0, 0.0, 0.0) + off.y * up) / max(far, 1e-4);
          let speed = length(vel);
          vel = normalize(vel + toward * (tan(bend) * speed)) * speed;
          h2 = dot(cross(next, vel), cross(next, vel));
          break;
        }
      }
    }
    if (pos.y * next.y < 0.0) {
      let hit = mix(pos, next, pos.y / (pos.y - next.y));
      var lit = disk(hit, vel, out);
      if (gap.z > 0.0) {
        lit = vec3f(lit.xy * smoothstep(APP_CLEAR * APP_REACH, APP_REACH, distance(hit.xz, gap.xy) * gap.z), lit.z);
      }
      prior = vec2f(light, through);
      prior_tint = tint;
      light += through * lit.x;
      tint = brighter(tint, vec2f(lit.z, through * lit.x));
      through *= 1.0 - lit.y;
    }
    pos = next;
  }
  seen.light = light;
  seen.tint = tint;
  seen.clear = sky * through;
  return seen;
}

fn shade(uv: vec2f) -> vec4f {
  let paper = uniforms.ink[0];
  // The grid is whole pixels, so every dot is as sharp as the next.
  let pixel = uv * nsh.size * nsh.scale;
  let pitch = max(round(uniforms.cell * nsh.scale), 2.0);
  let line = max(round(nsh.scale), 1.0);
  let dot_id = floor(pixel / pitch);
  let within = pixel - dot_id * pitch;
  if (within.x >= pitch - line || within.y >= pitch - line) {
    return paper;
  }
  let at = (dot_id + 0.5) * pitch / nsh.scale;

  // A dot an app's hole may be seen at is followed however far out it is.
  let s = vec2f(at.x - uniforms.center.x, uniforms.center.y - at.y) / max(uniforms.unit, 1.0);
  var near = false;
  for (var i = 0; i < 8; i++) {
    let app = uniforms.apps[i];
    if (app.z > 0.0 && distance(at, app.xy) < app.z * 1.3 * APP_REACH / SHADOW) {
      near = true;
    }
  }
  var got = nothing();
  if (near || !clears(s, uniforms.tilt, R_OUT, BENT)) {
    got = ray(s, uniforms.tilt, R_OUT, true, APP_NUDGE);
  }
  // Through an app's hole, the ray is first one of that hole's.
  var light = got.light;
  var tint = got.tint;
  var clear = got.clear;
  var own = 0.0;
  if (got.hole.z > 0.0) {
    let p = unwound(got.at, got.roll);
    var hole = nothing();
    if (!clears(p, APP_TILT, APP_OUT, APP_BENT)) {
      hole = ray(p, APP_TILT, APP_OUT, false, 0.0);
    }
    // Where the hole's disk is bent over its shadow and under it, that light
    // carries what is behind the hole too, turned over by the hole's full
    // bend.
    let edge = length(p) - SHADOW;
    let arc = smoothstep(0.03, 0.25, hole.light) * smoothstep(0.0, 0.15, edge) * exp(-max(edge, 0.0) / APP_MIRROR_FADE);
    var mirrored = 0.0;
    var mirrored_tint = vec2f(0.0);
    if (arc > 0.01) {
      let turned = ray(s, uniforms.tilt, R_OUT, true, 1.0);
      if (turned.hole.z > 0.0) {
        mirrored = turned.light;
        mirrored_tint = turned.tint;
      }
    }
    let glow = got.front.y * APP_GLOW * (1.0 + APP_LIFT * min(got.hole.w, 1.0));
    own = hole.light * glow;
    light = got.front.x + own + got.front.y * (hole.clear * got.light + arc * APP_MIRROR * mirrored);
    tint = brighter(brighter(got.front_tint, hole.tint * vec2f(1.0, glow)),
                    brighter(got.tint * vec2f(1.0, got.front.y * hole.clear), mirrored_tint * vec2f(1.0, got.front.y * arc * APP_MIRROR)));
    clear = got.front.y * hole.clear * got.clear;
  }
  let sieve = bayer4(dot_id);
  let tone = (1.0 - exp(-light * EXPOSURE)) * 4.0;
  var level = i32(floor(tone));
  if (fract(tone) > sieve) {
    level += 1;
  }
  // The brightest of an open app's light is the accent's.
  if (got.hole.w > 1.5 && level >= 4 && own > light - own) {
    return uniforms.accent;
  }
  // With a flag, the disk is its stripes in rings: the top one at its inner
  // edge, the bottom one where it is last seen, each fading into the next,
  // as bright as its light.
  if (uniforms.stripes > 0.5 && level >= 1) {
    let count = i32(round(uniforms.stripes));
    let along = clamp(tint.x * f32(count) - 0.5, 0.0, f32(count - 1));
    let stripe = i32(floor(along));
    let next = min(stripe + 1, count - 1);
    let fade = smoothstep(0.5 - FLAG_BLEND, 0.5 + FLAG_BLEND, fract(along));
    let color = mix(uniforms.flag[stripe], uniforms.flag[next], fade);
    return mix(paper, color, 0.3 + 0.7 * f32(min(level, 4)) / 4.0);
  }
  if (level <= 0 && clear > 0.5) {
    let star = hash(dot_id + vec2f(3.0, 11.0));
    if (star < STARS) {
      level = select(1, 2, star < STARS * 0.3);
    }
  }
  return uniforms.ink[clamp(level, 0, 4)];
}`;
