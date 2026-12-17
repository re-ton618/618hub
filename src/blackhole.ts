/** How many apps the shader draws a star for (`apps` in its uniforms). */
export const APP_SLOTS = 8;

/** How an app's star is lit (the `w` of its uniform): as it is, brighter,
 * or brighter with its brightest light in the accent. */
export const REST = 0;
export const HOVERED = 1;
export const OPEN = 2;

/** The most stripes a theme's `flag` has (`flag` in the shader's uniforms). */
export const FLAG_STRIPES = 7;

/**
 * The field: a black hole and its disk, seen from far away and a little
 * above the disk, with a star per app, drawn as a grid of dots in the
 * theme's inks.
 *
 * Each dot is one ray. It starts parallel to the camera's axis and is bent
 * toward the hole as light is (a pull of 1.5 h² / r⁵ along the way, in
 * Schwarzschild radii, `h` the ray's angular momentum), which is what shows
 * the far side of the disk over and under the hole. Where it crosses the
 * disk it takes the disk's light, brighter on the side that turns toward
 * the camera. What it gathers is then dithered to one of five inks.
 *
 * An app's star is a sphere standing in the field's disk: brightest in the
 * middle of its face and dimmer toward its limb, its granules and spots
 * turning with it, and a variable star of its own, with its own day and its
 * own beat to brighten and swell by. Around it is its corona, and now and
 * then a flare leaves its limb. The hole's pull shows in both: the corona
 * reaches farther on the hole's side, and a flare, wherever it sets out
 * from, is bent toward the hole and the way the disk turns. The star has
 * blown the gas next to it away. It is met by the field's rays, bent as they
 * are, so a star behind the hole is seen over it, as the disk behind it is,
 * and drawn out a little along the hole's edge.
 */
export const BLACK_HOLE = /* wgsl */ `
struct Uniforms {
  // The inks, from the background to the brightest.
  ink: array<vec4f, 5>,
  // The apps' stars: the x and y in the box it is seen at (points), its
  // radius (points), and how it is lit (0 at rest, 1 hovered, 2 open). A
  // radius of 0 is no star.
  apps: array<vec4f, 8>,
  // Where each app's star is in the disk's plane, in Schwarzschild radii: x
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

const TAU = 6.2831853;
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
// One dot of the sky in this many is a far star.
const FAR_STARS = 0.004;

// An app's star, measured in its own radii. No light of it is farther from
// its centre than its reach.
const STAR_REACH = 4.0;
// The light of its limb, what its face adds to that by the middle and how
// round the rise there makes it look (the power of the cosine of the angle
// between the surface and the camera), and what the very middle adds.
const STAR_LIMB = 0.33;
const STAR_FACE = 0.9;
const STAR_ROUND = 1.7;
const STAR_CORE = 0.8;
// How much brighter it is while hovered or open.
const STAR_LIFT = 0.6;
// Each star beats at a pace of its own between these (seconds a beat),
// brightening by this share and swelling by this share of its radius.
const BEAT_FAST = 5.0;
const BEAT_SLOW = 13.0;
const BEAT_GLOW = 0.16;
const BEAT_SWELL = 0.03;
// It turns once in a day of its own between these, in seconds, about an
// axis leaning up to this far either way, in radians.
const DAY_SHORT = 35.0;
const DAY_LONG = 80.0;
const AXIS_LEAN = 0.6;
// Its granules and its spots: how many fit a radian of its surface, and how
// much of its light they take.
const GRANULES = 1.9;
const GRANULE_DEPTH = 0.4;
const SPOTS = 1.3;
const SPOT_DEPTH = 0.45;
// Its corona: its light at the limb, how far out it falls to 1/e of that,
// and how much farther it reaches on the side of the hole.
const CORONA = 0.16;
const CORONA_FALL = 0.2;
const CORONA_LEAN = 0.9;
// The hole draws what is behind it out into an arc, which no one takes for
// a sphere: a star shows this share of that, so one beyond the hole is a
// little wider than it is tall, and no more.
const STAR_LENSED = 0.25;
// The star has blown the gas next to it away: none this near, all of it
// back from this far out. Only gas the ray crossed within this many radii
// of the star is the star's to blow away.
const STAR_CLEAR_IN = 1.15;
const STAR_CLEAR_OUT = 2.0;
const STAR_NEAR = 12.0;
// Flares: one may leave the limb every so many seconds (this share of the
// times), up to this many radians either side of the way to the hole. It
// sets out at this speed, is pulled toward the hole and swept the way the
// disk turns (radii over its life, and radii over its life squared), is
// this wide where it leaves, and this bright.
const FLARE_EVERY = 12.0;
const FLARE_ODDS = 0.45;
const FLARE_SPREAD = 1.9;
const FLARE_SPEED = 1.1;
const FLARE_PULL = 3.4;
const FLARE_SWEEP = 1.4;
const FLARE_WIDTH = 0.13;
const FLARE = 1.1;
const FLARE_PARTS = 8;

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

// The disk where a ray going along dir crosses it at hit: its light, how
// much of what is behind it it hides, and how far out it is (0 at its inner
// edge, 1 where a flag ends).
fn disk(hit: vec3f, dir: vec3f) -> vec3f {
  let r = length(hit.xz);
  if (r <= R_IN || r >= R_OUT) {
    return vec3f(0.0);
  }
  let body = smoothstep(R_IN, R_IN + 0.6, r) * (1.0 - smoothstep(R_OUT * R_THIN, R_OUT, r));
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
  let share = clamp((r - R_IN) / (R_OUT * FLAG_REACH - R_IN), 0.0, 1.0);
  return vec3f(heat * body * (0.25 + grain) * rings * beam, body * 0.92, share);
}

// Star j where a ray passes it: its light, and how much of what is behind
// it it hides (all of it: the ray met the sphere). The ray passes off radii
// from the star's centre, as the camera sees it (x right, y up). pull is
// the way to the hole and sweep the way the disk turns there, as the camera
// sees them too (shorter the more they point along its axis). A flare is no
// thinner than a dot, which is grain radii, and the star is lit by lift
// more (0 to 1).
fn star(j: i32, off: vec2f, pull: vec2f, sweep: vec2f, grain: f32, lift: f32) -> vec2f {
  let seed = fract(f32(j) * 0.618034 + 0.17);
  let other = fract(f32(j) * 0.414214 + 0.59);
  let beat = sin(nsh.time * TAU / mix(BEAT_FAST, BEAT_SLOW, seed) + other * TAU);
  let glow = (1.0 + BEAT_GLOW * beat) * (1.0 + STAR_LIFT * lift);
  let reach = length(off);
  let far = reach / (1.0 + BEAT_SWELL * beat);
  if (far < 1.0) {
    // The sphere: where on it the ray lands, by the star's own axis, which
    // it turns about.
    let depth = sqrt(1.0 - far * far);
    let ce = cos(uniforms.tilt);
    let se = sin(uniforms.tilt);
    let camera = vec3f(0.0, se, -ce);
    let across = off * (far / max(reach, 1e-5));
    let normal = vec3f(across.x, across.y * ce, across.y * se) + camera * depth;
    let lean = (seed * 2.0 - 1.0) * AXIS_LEAN;
    let axis = normalize(vec3f(sin(lean), ce * cos(lean), se * cos(lean)) + camera * 0.35);
    let front = normalize(camera - axis * dot(camera, axis));
    let east = cross(axis, front);
    let lat = asin(clamp(dot(normal, axis), -1.0, 1.0));
    let lon = atan2(dot(normal, east), dot(normal, front)) + nsh.time * TAU / mix(DAY_SHORT, DAY_LONG, other);
    let place = vec2f(lon, lat * 1.3) + vec2f(seed, other) * 40.0;
    let granules = noise(place * GRANULES);
    let spots = smoothstep(0.72, 0.84, noise(place * SPOTS + vec2f(11.0, 5.0)));
    let face = STAR_LIMB + STAR_FACE * pow(depth, STAR_ROUND) + STAR_CORE * pow(depth, 8.0);
    return vec2f(face * (1.0 + GRANULE_DEPTH * (granules - 0.5)) * (1.0 - SPOT_DEPTH * spots) * glow, 1.0);
  }
  // The corona: streamers that drift, longer on the side of the hole.
  let dir = off / reach;
  let streamers = noise(dir * 2.3 + vec2f(seed * 50.0 + nsh.time * 0.07, other * 50.0));
  let drawn = max(dot(dir, pull), 0.0);
  var light = CORONA * exp(-(far - 1.0) / (CORONA_FALL * (0.5 + streamers) * (1.0 + CORONA_LEAN * drawn)));
  // The flares: each leaves the limb, runs out along its path and then
  // lets go of the star, thinning as it goes.
  let bend = pull * FLARE_PULL + sweep * FLARE_SWEEP;
  let toward_hole = atan2(pull.y, pull.x + 1e-5);
  for (var k = 0; k < 2; k++) {
    let id = f32(j * 2 + k);
    let clock = nsh.time / (FLARE_EVERY * (1.0 + 0.7 * f32(k)) * (0.8 + 0.5 * seed)) + other * 7.0 + 0.37 * f32(k);
    let turn = floor(clock);
    let age = fract(clock);
    if (hash(vec2f(turn, id)) > FLARE_ODDS) {
      continue;
    }
    let aim = toward_hole + (hash(vec2f(turn + 91.0, id)) * 2.0 - 1.0) * FLARE_SPREAD;
    let way = vec2f(cos(aim), sin(aim));
    let head = min(age / 0.5, 1.0);
    let tail = max((age - 0.45) / 0.55, 0.0);
    var a = way * 0.95;
    var best = 0.0;
    for (var i = 1; i <= FLARE_PARTS; i++) {
      let end = f32(i) / f32(FLARE_PARTS);
      let b = way * (0.95 + FLARE_SPEED * end) + bend * (0.5 * end * end);
      let ab = b - a;
      let t = clamp(dot(off - a, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
      let d = distance(off, a + ab * t);
      let along = (f32(i) - 1.0 + t) / f32(FLARE_PARTS);
      let width = max(FLARE_WIDTH * (1.0 - 0.5 * along), 0.9 * grain);
      let shown = smoothstep(tail - 0.08, tail + 0.02, along) * (1.0 - smoothstep(head - 0.06, head + 0.02, along));
      let knots = 0.55 + 0.9 * noise(vec2f(along * 5.0 - age * 3.0, id * 7.0 + turn));
      best = max(best, exp(-d * d / (width * width)) * shown * knots * pow(1.0 - along, 0.6));
      a = b;
    }
    light += FLARE * best * (1.0 - smoothstep(0.7, 1.0, age));
  }
  return vec2f(light * glow * (1.0 - smoothstep(0.75 * STAR_REACH, STAR_REACH, reach)), 0.0);
}

// Of two pieces of light (how far out on the disk, how bright), the brighter.
fn brighter(a: vec2f, b: vec2f) -> vec2f {
  return select(a, b, b.y > a.y);
}

// What a ray gathered.
struct Seen {
  // Its light, and how much of the sky behind it shows.
  light: f32,
  clear: f32,
  // How far out on the disk its brightest light came from, and how bright.
  tint: vec2f,
  // How much of its light is the apps' stars', and how the star that gave
  // the most of that is lit (the w of its item of apps).
  own: f32,
  lit: f32,
}

fn nothing() -> Seen {
  return Seen(0.0, 1.0, vec2f(0.0), 0.0, 0.0);
}

// Whether the ray of the dot at s passes clear of the disk: farther out
// than any ray is bent onto it and, unbent, crossing its plane beyond it.
fn clears(s: vec2f) -> bool {
  let across = s.y / sin(uniforms.tilt);
  return dot(s, s) > BENT * BENT && s.x * s.x + across * across > R_OUT * R_OUT;
}

// The ray of the dot at s, in units from the hole's centre (x right, y up).
// It also meets the apps' stars, each where it passes nearest the star's
// spot in the disk, which for a ray bent around the hole is not where the
// camera sees the star: a star is drawn mostly around where its centre is
// seen, the sphere it is, and a little by where the ray passes it, drawn
// out as the hole draws it. A star has blown away the gas next to it: what
// the ray crossed last before it, and what it crosses next.
fn ray(s: vec2f) -> Seen {
  var seen = nothing();
  let b2 = dot(s, s);
  if (b2 >= BOUND * BOUND) {
    return seen;
  }
  let ce = cos(uniforms.tilt);
  let se = sin(uniforms.tilt);
  let forward = vec3f(0.0, -se, ce);
  let up = vec3f(0.0, ce, se);
  let unit = max(uniforms.unit, 1.0);
  var pos = vec3f(s.x, 0.0, 0.0) + up * s.y - forward * sqrt(BOUND * BOUND - b2);
  var vel = forward;
  let h2 = dot(cross(pos, vel), cross(pos, vel));
  var light = 0.0;
  var tint = vec2f(0.0);
  var through = 1.0;
  var sky = 1.0;
  var own = 0.0;
  var most = 0.0;
  var lit = 0.0;
  // What was gathered before the last crossing of the disk, and where that
  // was; then the star the ray passed last: its spot, its radii a unit and
  // how much of the gas next to it is gone.
  var prior = vec2f(0.0, 1.0);
  var prior_tint = vec2f(0.0);
  var crossed = vec2f(1e4);
  var blown = vec4f(0.0);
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
    let before = dot(pos, forward);
    let after = dot(next, forward);
    for (var j = 0; j < 8; j++) {
      let app = uniforms.apps[j];
      let spot = uniforms.spots[j].xy;
      let level = spot.y * ce;
      if (app.z <= 0.0 || before >= level || after < level) {
        continue;
      }
      let radii = unit / app.z;
      let orbit = max(length(spot), 1e-3);
      let heading = normalize(next - pos);
      let past = mix(pos, next, (level - before) / (after - before)) - vec3f(spot.x, 0.0, spot.y);
      let miss = (past - heading * dot(past, heading)) * radii;
      let flat = vec2f(miss.x, dot(miss, up));
      let bent = flat * (length(miss) / max(length(flat), 1e-4));
      let round = (s - (app.xy - uniforms.center) * vec2f(1.0, -1.0) / unit) * radii;
      let off = mix(round, bent, STAR_LENSED);
      let far = length(off);
      if (far >= STAR_REACH) {
        continue;
      }
      let gone = 1.0 - smoothstep(STAR_CLEAR_IN, STAR_CLEAR_OUT, far);
      let taken = gone * (1.0 - smoothstep(0.7 * STAR_NEAR, STAR_NEAR, distance(crossed, spot) * radii));
      light = mix(light, prior.x, taken);
      through = mix(through, prior.y, taken);
      if (taken > 0.5) {
        tint = prior_tint;
      }
      blown = vec4f(spot, radii, gone);
      let pull = -vec2f(spot.x, spot.y * se) / orbit;
      let sweep = vec2f(-spot.y, spot.x * se) / orbit;
      let sun = star(j, off, pull, sweep, uniforms.cell / app.z, min(app.w, 1.0));
      let gain = through * sun.x;
      light += gain;
      own += gain;
      if (gain > most) {
        most = gain;
        lit = app.w;
      }
      through *= 1.0 - sun.y;
      prior = vec2f(light, through);
      prior_tint = tint;
    }
    if (through < 0.001) {
      break;
    }
    if (pos.y * next.y < 0.0) {
      let hit = mix(pos, next, pos.y / (pos.y - next.y));
      var gathered = disk(hit, vel);
      if (blown.w > 0.0) {
        let taken = blown.w * (1.0 - smoothstep(0.7 * STAR_NEAR, STAR_NEAR, distance(hit.xz, blown.xy) * blown.z));
        gathered = vec3f(gathered.xy * (1.0 - taken), gathered.z);
        blown = vec4f(0.0);
      }
      prior = vec2f(light, through);
      prior_tint = tint;
      crossed = hit.xz;
      light += through * gathered.x;
      tint = brighter(tint, vec2f(gathered.z, through * gathered.x));
      through *= 1.0 - gathered.y;
    }
    pos = next;
  }
  seen.light = light;
  seen.tint = tint;
  seen.clear = sky * through;
  seen.own = own;
  seen.lit = lit;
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

  // A dot an app's star may be seen at is followed however far out it is.
  let s = vec2f(at.x - uniforms.center.x, uniforms.center.y - at.y) / max(uniforms.unit, 1.0);
  var near = false;
  for (var i = 0; i < 8; i++) {
    let app = uniforms.apps[i];
    if (app.z > 0.0 && distance(at, app.xy) < app.z * 1.3 * STAR_REACH) {
      near = true;
    }
  }
  var got = nothing();
  if (near || !clears(s)) {
    got = ray(s);
  }
  let starry = got.own > got.light - got.own;
  let sieve = bayer4(dot_id);
  let tone = (1.0 - exp(-got.light * EXPOSURE)) * 4.0;
  var level = i32(floor(tone));
  if (fract(tone) > sieve) {
    level += 1;
  }
  // The brightest of an open app's light is the accent's.
  if (got.lit > 1.5 && level >= 4 && starry) {
    return uniforms.accent;
  }
  // With a flag, the disk is its stripes in rings: the top one at its inner
  // edge, the bottom one where it is last seen, each fading into the next,
  // as bright as its light. The stars keep the inks.
  if (uniforms.stripes > 0.5 && level >= 1 && !starry) {
    let count = i32(round(uniforms.stripes));
    let along = clamp(got.tint.x * f32(count) - 0.5, 0.0, f32(count - 1));
    let stripe = i32(floor(along));
    let next = min(stripe + 1, count - 1);
    let fade = smoothstep(0.5 - FLAG_BLEND, 0.5 + FLAG_BLEND, fract(along));
    let color = mix(uniforms.flag[stripe], uniforms.flag[next], fade);
    return mix(paper, color, 0.3 + 0.7 * f32(min(level, 4)) / 4.0);
  }
  if (level <= 0 && got.clear > 0.5) {
    let far_star = hash(dot_id + vec2f(3.0, 11.0));
    if (far_star < FAR_STARS) {
      level = select(1, 2, far_star < FAR_STARS * 0.3);
    }
  }
  return uniforms.ink[clamp(level, 0, 4)];
}`;
