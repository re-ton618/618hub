// The 618player's visualizer programs, as its repo has them
// (src/app/view/visualizer): what every style's program starts with, then
// each style's own `shade`. Copied, not written here: change them there.

/** What every program starts with: the uniforms, how to read them, a band's
 * color, the spectrum's past and a few helpers. */
export const COMMON = /* wgsl */ `
struct Uniforms {
    bands: array<vec4f, 16>,
    peaks: array<vec4f, 16>,
    wave: array<vec4f, 32>,
    // The bass, the mids, the treble and the whole.
    energy: vec4f,
    // The drift; how far toward the next row of the past (0 to 1); the
    // rows kept so far, modulo 8.
    motion: vec4f,
    accent: vec4f,
    ground: vec4f,
    history: array<vec4f, 171>,
    // The sound's sudden rises lately: which way each blows (radians up
    // from the right), how strong it is (0: no gust), a number of its own,
    // and how long ago it landed, in seconds.
    gusts: array<vec4f, 12>,
    // A steady clock, in seconds; how loud it has been lately, and how
    // loud it is this moment.
    air: vec4f,
}

fn band(index: i32) -> f32 {
    let i = clamp(index, 0, i32(BANDS) - 1);
    return uniforms.bands[i / 4][i % 4];
}

fn peak(index: i32) -> f32 {
    let i = clamp(index, 0, i32(BANDS) - 1);
    return uniforms.peaks[i / 4][i % 4];
}

fn wave_at(index: i32) -> f32 {
    let i = clamp(index, 0, WAVE - 1);
    return uniforms.wave[i / 4][i % 4];
}

// A band's color: the accent, drawn toward a slowly turning rainbow along
// the bands, brighter the louder.
fn tint(along: f32, value: f32) -> vec3f {
    let wave = 0.5 + 0.5 * cos(TAU * (vec3f(along * 0.85) + vec3f(0.0, 0.33, 0.67) + nsh.time * 0.04));
    return mix(uniforms.accent.rgb, wave, 0.45) * (0.65 + 0.6 * value);
}

// The color at \`uv\`, dithered by about a step of eight bits either way so
// that faint glows on the ground fade without bands.
fn finish(color: vec3f, uv: vec2f) -> vec4f {
    let q = floor(uv * nsh.size * nsh.scale);
    let dither = (hash(q) + hash(q + vec2f(17.0, 31.0)) - 1.0) / 255.0;
    return vec4f(clamp(color + vec3f(dither), vec3f(0.0), vec3f(1.0)), 1.0);
}

// The spectrum along \`x\`, 0 the lowest band to 1 the highest, smoothly
// between them.
fn spectrum(x: f32) -> f32 {
    let at = clamp(x, 0.0, 1.0) * (BANDS - 1.0);
    let below = floor(at);
    return mix(band(i32(below)), band(i32(below) + 1), at - below);
}

// Column \`column\` of the row of the past kept \`row\` rows ago.
fn kept(row: i32, column: i32) -> f32 {
    let i = clamp(row, 0, ROWS - 1) * COLUMNS + clamp(column, 0, COLUMNS - 1);
    let word = i / 3;
    let three = uniforms.history[word / 4][word % 4];
    let high = floor(three / 65536.0);
    let middle = floor((three - high * 65536.0) / 256.0);
    let low = three - high * 65536.0 - middle * 256.0;
    let slot = i % 3;
    return select(select(low, middle, slot == 1), high, slot == 0) / 255.0;
}

// Column \`column\` of the past now: the louder of its two bands.
fn live(column: i32) -> f32 {
    let c = clamp(column, 0, COLUMNS - 1);
    return max(band(2 * c), band(2 * c + 1));
}

// Column \`column\` \`age\` rows ago, smoothly between the rows; nothing past
// the oldest kept.
fn past(age: f32, column: i32) -> f32 {
    let scroll = uniforms.motion.y;
    if (age <= scroll) {
        return mix(live(column), kept(0, column), age / max(scroll, 1e-3));
    }
    let a = age - scroll;
    let row = i32(floor(a));
    let gone = clamp(a - f32(ROWS - 1), 0.0, 1.0);
    return mix(kept(row, column), kept(row + 1, column), fract(a)) * (1.0 - gone);
}

// The past \`age\` rows ago along \`x\`, 0 the lowest column to 1 the highest,
// smoothly between them.
fn past_along(age: f32, x: f32) -> f32 {
    let at = clamp(x, 0.0, 1.0) * f32(COLUMNS - 1);
    let below = floor(at);
    return mix(past(age, i32(below)), past(age, i32(below) + 1), at - below);
}

// A turn by \`angle\`.
fn turn(angle: f32) -> mat2x2f {
    let c = cos(angle);
    let s = sin(angle);
    return mat2x2f(c, s, -s, c);
}

// How far \`p\` is from the segment from \`a\` to \`b\`.
fn segment(p: vec2f, a: vec2f, b: vec2f) -> f32 {
    let ab = b - a;
    let t = clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
    return length(p - a - ab * t);
}

// A number from 0 to 1 for \`p\`, out of its bits: the same on every GPU and
// each time it is asked. (\`fract(sin(…))\` is as the driver rounds it: on an
// RTX 4090 two cells of the noise disagreed about the corner they share,
// which drew a seam down the cloud.)
fn hash(p: vec2f) -> f32 {
    let bits = bitcast<vec2u>(p);
    var n = (bits.x * 0x9e3779b1u) ^ (bits.y * 0x85ebca6bu);
    n = (n ^ (n >> 16u)) * 0x7feb352du;
    n = (n ^ (n >> 15u)) * 0x846ca68bu;
    n = n ^ (n >> 16u);
    return f32(n >> 8u) / 16777216.0;
}
`;

export const NEBULA = /* wgsl */ `
fn noise(p: vec2f) -> f32 {
    let i = floor(p);
    let f = fract(p);
    let u = f * f * (3.0 - 2.0 * f);
    let a = hash(i);
    let b = hash(i + vec2f(1.0, 0.0));
    let c = hash(i + vec2f(0.0, 1.0));
    let d = hash(i + vec2f(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

fn fbm(p: vec2f) -> f32 {
    var sum = 0.0;
    var amplitude = 0.5;
    var q = p;
    for (var i = 0; i < 5; i = i + 1) {
        sum += amplitude * noise(q);
        q = mat2x2f(1.6, 1.2, -1.2, 1.6) * q + vec2f(1.7, 9.2);
        amplitude *= 0.5;
    }
    return sum;
}

fn shade(uv: vec2f) -> vec4f {
    let size = max(nsh.size, vec2f(1.0));
    let p = (uv - 0.5) * vec2f(size.x / size.y, 1.0) * 2.4;
    let bass = uniforms.energy.x;
    let mids = uniforms.energy.y;
    let whole = uniforms.energy.w;
    let t = uniforms.motion.x * 0.12;
    let accent = uniforms.accent.rgb;
    let ground = uniforms.ground.rgb;

    // The cloud: noise folded into itself, the more the mids.
    let q = vec2f(fbm(p + vec2f(0.0, t)), fbm(p + vec2f(5.2, 1.3) - vec2f(t * 0.7, 0.0)));
    let r = vec2f(
        fbm(p + 3.0 * q + vec2f(1.7, 9.2) + t * 0.5),
        fbm(p + 3.0 * q + vec2f(8.3, 2.8) - t * 0.4),
    );
    let f = fbm(p + (2.0 + 2.5 * mids) * r);

    // Its colors: the accent, turned through a rainbow by the folds.
    let rainbow = 0.5 + 0.5 * cos(TAU * (vec3f(f * 0.8 + length(q) * 0.5 + nsh.time * 0.02) + vec3f(0.0, 0.33, 0.67)));
    let hue = mix(accent, rainbow, 0.55);
    let density = clamp(f * f * (1.1 + 1.6 * whole) + length(r) * 0.15 * bass, 0.0, 1.0);
    var color = mix(ground, hue, density);

    // A heart that beats with the bass.
    color += accent * exp(-length(p) * (2.8 - 1.4 * bass)) * 0.4 * bass * bass;

    return finish(color, uv);
}
`;

export const HALO = /* wgsl */ `
fn shade(uv: vec2f) -> vec4f {
    let size = max(nsh.size, vec2f(1.0));
    let short = min(size.x, size.y);
    let pixel = 1.0 / short;
    let p = (uv - 0.5) * size / short;
    let r = length(p);
    let bass = uniforms.energy.x;
    let whole = uniforms.energy.w;
    let drift = uniforms.motion.x;
    let accent = uniforms.accent.rgb;
    let radius = RADIUS * (1.0 + SWELL * bass);
    let out = r - radius;

    // The ground: a light around the ring as the bass hits, and ripples
    // that leave it as the music goes.
    var color = uniforms.ground.rgb;
    color += accent * exp(-abs(out) * 9.0) * (0.05 + 0.35 * bass * bass);
    let ripple = 0.5 + 0.5 * sin(out * 40.0 - drift * 4.0);
    color += accent * pow(ripple, 6.0) * exp(-max(out, 0.0) * 5.0) * 0.08 * whole * step(0.0, out);

    // Around the ring from the top, the same either side: the bass at the
    // top, the treble at the bottom.
    let angle = atan2(p.x, -p.y);
    let around = abs(angle) / (TAU * 0.5);
    let x = around * BANDS;
    let index = i32(floor(x));
    let across = abs(fract(x) - 0.5);
    // The slot's width here, in points.
    let slot = max(r * short * TAU * 0.5 / BANDS, 1e-3);
    let inside = 1.0 - smoothstep(FILL * 0.5 - 1.0 / slot, FILL * 0.5, across);
    let value = band(index);
    let reach = max(value * REACH, 2.0 * pixel);
    let gap = 3.0 * pixel;
    let hue = tint(around, value);

    // The spoke, brighter outward, and its glow past its end.
    let spoke = inside * smoothstep(gap - pixel, gap, out) * (1.0 - smoothstep(gap + reach - pixel, gap + reach, out));
    let up = clamp((out - gap) / reach, 0.0, 1.0);
    color = mix(color, hue * mix(0.6, 1.2, up), spoke);
    let beyond = max(out - gap - reach, 0.0) / pixel;
    let aside = max(across - FILL * 0.5, 0.0) * slot;
    color += hue * exp(-(beyond + aside * 1.5) / 12.0) * 0.3 * value * step(gap, out);

    // Its peak: a mark past it.
    let held = peak(index);
    if (held > 0.0) {
        let at = gap + held * REACH + 3.0 * pixel;
        let mark = 1.0 - smoothstep(pixel, 2.2 * pixel, abs(out - at));
        color = mix(color, mix(hue, vec3f(1.0), 0.5), mark * inside);
    }

    // The ring's line; inside it a disc lit by the bass, and the waveform
    // circling in it.
    let line = 1.0 - smoothstep(pixel, 2.0 * pixel, abs(out));
    color = mix(color, accent, line * (0.5 + 0.5 * whole));
    if (out < 0.0) {
        let depth = r / radius;
        color = mix(color, accent, (1.0 - depth * depth) * (0.06 + 0.3 * bass));
        let turn = (angle / TAU + 0.5) * f32(WAVE - 1);
        let below = floor(turn);
        let sound = mix(wave_at(i32(below)), wave_at(i32(below) + 1), turn - below);
        let circle = radius * (0.62 + 0.28 * sound);
        let trace = 1.0 - smoothstep(0.8 * pixel, 2.0 * pixel, abs(r - circle));
        color = mix(color, mix(tint(angle / TAU, whole), vec3f(1.0), 0.3), trace * 0.8);
    }
    return finish(color, uv);
}
`;

export const SCOPE = /* wgsl */ `
// The trace's point \`index\`, in points.
fn trace(index: i32, size: vec2f) -> vec2f {
    let along = f32(index) / f32(WAVE - 1);
    return vec2f(along * size.x, (0.5 - wave_at(index) * SWING) * size.y);
}

fn shade(uv: vec2f) -> vec4f {
    let size = max(nsh.size, vec2f(1.0));
    let p = uv * size;
    let bass = uniforms.energy.x;
    let whole = uniforms.energy.w;
    let accent = uniforms.accent.rgb;

    // The screen: a faint grid, ten across and eight down, its middle line
    // brighter.
    var color = uniforms.ground.rgb;
    let cell = size / vec2f(10.0, 8.0);
    let off = abs(fract(p / cell + 0.5) - 0.5) * cell;
    color += accent * (1.0 - smoothstep(0.0, 1.0, min(off.x, off.y))) * 0.06;
    color += accent * (1.0 - smoothstep(0.0, 1.0, abs(p.y - size.y * 0.5))) * 0.08;

    // The nearest of the trace, among the segments around this column.
    let at = uv.x * f32(WAVE - 1);
    let index = i32(floor(at));
    var nearest = 1e6;
    for (var k = -4; k <= 4; k = k + 1) {
        let i = index + k;
        if (i >= 0 && i < WAVE - 1) {
            nearest = min(nearest, segment(p, trace(i, size), trace(i + 1, size)));
        }
    }

    // The beam: a bright core, in a glow that widens with the bass.
    let hue = tint(uv.x, whole);
    let width = 1.0 + 1.5 * whole;
    let core = 1.0 - smoothstep(width * 0.5, width * 0.5 + 1.0, nearest);
    color += hue * exp(-nearest / (5.0 + 9.0 * bass)) * (0.3 + 0.5 * whole);
    color = mix(color, mix(hue, vec3f(1.0), 0.4), core);
    return finish(color, uv);
}
`;

export const BARS = /* wgsl */ `
fn shade(uv: vec2f) -> vec4f {
    let size = max(nsh.size, vec2f(1.0));
    let p = uv * size;
    let bass = uniforms.energy.x;
    let whole = uniforms.energy.w;
    let accent = uniforms.accent.rgb;
    var color = uniforms.ground.rgb;

    let base = size.y * BAR_FLOOR;
    let tall = size.y * BAR_TALL;
    let margin = size.x * 0.05;
    let slot = max((size.x - 2.0 * margin) / f32(COLUMNS), 1.0);
    let x = (p.x - margin) / slot;
    let column = i32(floor(x));
    let across = fract(x);
    let pixel = 1.0 / slot;
    let within = select(0.0, 1.0, x >= 0.0 && column < COLUMNS);
    let inside = within * smoothstep(BAR_GAP - pixel, BAR_GAP, across)
        * (1.0 - smoothstep(1.0 - BAR_GAP, 1.0 - BAR_GAP + pixel, across));
    let value = live(column);
    let held = max(peak(2 * column), peak(2 * column + 1));
    let along = (f32(column) + 0.5) / f32(COLUMNS);
    let hue = tint(along, value);

    // The waveform behind, as the old players drew it.
    let at = uv.x * f32(WAVE - 1);
    let below = i32(floor(at));
    let sound = mix(wave_at(below), wave_at(below + 1), fract(at));
    let traced = base - tall * (0.55 + 0.3 * sound);
    color += accent * exp(-abs(p.y - traced) / 2.5) * (0.1 + 0.3 * whole);

    // The floor, glowing with the bass.
    color += accent * exp(-abs(p.y - base) / 3.0) * (0.15 + 0.4 * bass);

    let up = base - p.y;
    let height = value * tall;
    if (up > 0.0) {
        // Lit cells, hotter toward the top; above them, the unlit, faint.
        let level = up / tall;
        let hot = mix(hue, vec3f(1.0, 0.92, 0.75), level * level * 0.55);
        let lit = 1.0 - smoothstep(height - 0.5, height + 0.5, up);
        let in_cell = up - floor(up / BAR_CELL) * BAR_CELL;
        let led = 1.0 - smoothstep(BAR_CELL - 2.5, BAR_CELL - 1.5, in_cell);
        color = mix(color, hot * (0.55 + 0.6 * level), inside * led * lit);
        color = mix(color, accent, inside * led * (1.0 - lit) * 0.07 * step(up, tall));
        color += hue * inside * (1.0 - lit) * exp(-max(up - height, 0.0) / 10.0) * 0.2 * value;
        // The cap: it holds a moment, then falls.
        if (held > 0.0) {
            let cap = held * tall + 3.0;
            let mark = 1.0 - smoothstep(1.0, 2.0, abs(up - cap));
            color = mix(color, mix(hot, vec3f(1.0), 0.6), inside * mark);
        }
    } else {
        // The reflection on the floor.
        let down = -up;
        let lit = 1.0 - smoothstep(height * 0.45 - 0.5, height * 0.45 + 0.5, down);
        let fade = exp(-down / (tall * 0.12));
        color = mix(color, hue, inside * lit * fade * 0.35);
    }
    return finish(color, uv);
}
`;

export const MESH = /* wgsl */ `
// A point of the mesh: column \`column\` on row \`row\` of the past (-1: now);
// nothing past the columns and rows kept.
fn mesh_cell(row: i32, column: i32) -> f32 {
    if (column >= COLUMNS || row >= ROWS) {
        return 0.0;
    }
    if (row < 0) {
        return live(column);
    }
    return kept(row, column);
}

// The mesh's height, 0 to 1, \`across\` from its middle on row \`row\`.
fn mesh_value(across: f32, row: i32) -> f32 {
    let at = abs(across) / MESH_SPACING;
    let below = floor(at);
    let column = i32(below);
    return mix(mesh_cell(row, column), mesh_cell(row, column + 1), at - below);
}

// Where on the screen, down, the mesh is at \`x\` (points) on row \`row\`,
// \`z\` deep.
fn mesh_y(x: f32, z: f32, row: i32, size: vec2f) -> f32 {
    let focal = size.y * MESH_FOCAL;
    let across = (x - size.x * 0.5) * z / focal;
    let value = mesh_value(across, row);
    return size.y * MESH_HORIZON + (MESH_CAMERA - value * MESH_HEIGHT) * focal / z;
}

// A point's color on the mesh, \`across\` from the middle, \`value\` high.
fn mesh_hue(across: f32, value: f32) -> vec3f {
    return tint(clamp(abs(across) / (MESH_SPACING * f32(COLUMNS)), 0.0, 1.0), value);
}

fn shade(uv: vec2f) -> vec4f {
    let size = max(nsh.size, vec2f(1.0));
    let p = uv * size;
    let focal = size.y * MESH_FOCAL;
    let horizon = size.y * MESH_HORIZON;
    let bass = uniforms.energy.x;
    let accent = uniforms.accent.rgb;
    let ground = uniforms.ground.rgb;
    let scroll = uniforms.motion.y;
    let parity = i32(uniforms.motion.z) % 2;

    // The sky: a glow on the horizon that beats with the bass.
    var color = ground + accent * exp(-abs(p.y - horizon) / (size.y * 0.06)) * (0.08 + 0.3 * bass);
    // The lines over it: the most covering one's color and how much, and
    // their glow.
    var ink = vec3f(0.0);
    var cover = 0.0;
    var glow = vec3f(0.0);

    // The highest of the nearer lines here, on the screen, and the nearest
    // line's place, depth and height.
    var top = 1e9;
    var near_y = 1e9;
    var near_z = MESH_NEAR;
    var near_v = 0.0;
    for (var line = -1; line < MESH_LINES; line = line + 1) {
        var row = -1;
        var age = 0.0;
        if (line >= 0) {
            row = 2 * line + parity;
            age = f32(row) + scroll;
        }
        let z = MESH_NEAR + age * MESH_STEP;
        let across = (p.x - size.x * 0.5) * z / focal;
        let value = mesh_value(across, row);
        let y = horizon + (MESH_CAMERA - value * MESH_HEIGHT) * focal / z;
        let fog = exp(-age * MESH_FOG);

        // The line, where no nearer one hides it.
        if (abs(p.y - y) < 8.0 && y < top + 1.0) {
            let slope = mesh_y(p.x + 1.0, z, row, size) - y;
            let away = abs(p.y - y) / sqrt(1.0 + slope * slope);
            let width = 0.6 + 1.4 * value;
            let shown = (1.0 - smoothstep(top, top + 1.0, y)) * fog;
            let core = (1.0 - smoothstep(width * 0.5, width * 0.5 + 1.0, away)) * shown;
            let hue = mesh_hue(across, value);
            if (core > cover) {
                cover = core;
                ink = mix(hue * (0.5 + 0.9 * value), vec3f(1.0), 0.25 * value);
            }
            glow += hue * exp(-away / 3.0) * 0.3 * value * shown;
        }

        // Below it, over the nearer lines: the face between, and the
        // columns across it.
        if (p.y >= y) {
            var depth = z;
            var height = value;
            if (line < 0) {
                // Before the nearest line: its skirt, then the flat floor.
                let floor_depth = MESH_CAMERA * focal / max(p.y - horizon, 1e-3);
                depth = min(floor_depth, z);
                height = select(0.0, value * 0.5, floor_depth >= z);
            } else {
                let t = clamp((near_y - p.y) / max(near_y - y, 1e-3), 0.0, 1.0);
                depth = mix(near_z, z, t);
                height = mix(near_v, value, t);
            }
            let wide = (p.x - size.x * 0.5) * depth / focal;
            let apart = MESH_SPACING * focal / depth;
            let off = abs(fract(wide / MESH_SPACING + 0.5) - 0.5) * apart;
            let fade = exp(-max(depth - MESH_NEAR, 0.0) / MESH_STEP * MESH_FOG);
            let hue = mesh_hue(wide, height);
            color = ground + hue * (0.03 + 0.22 * height) * fade;
            let column = (1.0 - smoothstep(0.4, 1.4, off)) * smoothstep(2.0, 6.0, apart) * fade * 0.75;
            if (column > cover) {
                cover = column;
                ink = hue * (0.4 + 0.8 * height);
            }
            break;
        }
        top = min(top, y);
        near_y = y;
        near_z = z;
        near_v = value;
    }
    return finish(mix(color, ink, cover) + glow, uv);
}
`;

export const STUDIO = /* wgsl */ `
// A spectrogram's color, 0 to 1: from the ground through the accent to
// a white heat.
fn heat(value: f32) -> vec3f {
    let v = clamp(value, 0.0, 1.0) * 4.0;
    let accent = uniforms.accent.rgb;
    let c0 = uniforms.ground.rgb;
    let c1 = accent * 0.55;
    let c2 = mix(accent, vec3f(0.95, 0.2, 0.55), 0.55);
    let c3 = vec3f(1.0, 0.68, 0.2);
    let c4 = vec3f(1.0, 1.0, 0.92);
    if (v < 1.0) {
        return mix(c0, c1, v);
    }
    if (v < 2.0) {
        return mix(c1, c2, v - 1.0);
    }
    if (v < 3.0) {
        return mix(c2, c3, v - 2.0);
    }
    return mix(c3, c4, v - 3.0);
}

// Whether \`p\` is in the box from \`low\` to \`high\`, its edges smoothed.
fn inside_box(p: vec2f, low: vec2f, high: vec2f) -> f32 {
    let a = smoothstep(low - 0.5, low + 0.5, p);
    let b = 1.0 - smoothstep(high - 0.5, high + 0.5, p);
    return a.x * a.y * b.x * b.y;
}

// How near \`p\` is to the edge of the box from \`low\` to \`high\`, 1 on it.
fn box_edge(p: vec2f, low: vec2f, high: vec2f) -> f32 {
    let off = max(low - p, p - high);
    let away = abs(max(off.x, off.y));
    return 1.0 - smoothstep(0.5, 1.5, away);
}

fn shade(uv: vec2f) -> vec4f {
    let size = max(nsh.size, vec2f(1.0));
    let p = uv * size;
    let accent = uniforms.accent.rgb;
    let scroll = uniforms.motion.y;
    let rows = i32(uniforms.motion.z);
    var color = uniforms.ground.rgb;

    let low = vec2f(STUDIO_INSET);
    let high = size - vec2f(STUDIO_INSET);
    let room = max(high - low, vec2f(1.0));

    // The spectrogram: across, the rows of the past; up, the columns.
    let at = (p - low) / room;
    let age = (1.0 - at.x) * f32(ROWS - 1);
    let value = past_along(age, 1.0 - at.y);
    color = mix(color, heat(pow(value, 0.85)), inside_box(p, low, high));

    // Its grid: an octave or so apart up, eight rows apart across, moving
    // with the past.
    let line = accent * 0.18 * inside_box(p, low, high);
    let up = fract(at.y * 8.0);
    let level = 1.0 - smoothstep(0.0, 1.0, min(up, 1.0 - up) * room.y / 8.0);
    color += line * level;
    let tick = (age - scroll - f32(rows % 8)) / 8.0;
    let near_tick = abs(tick - round(tick)) * 8.0 * room.x / f32(ROWS - 1);
    color += line * (1.0 - smoothstep(0.0, 1.0, near_tick));
    color = mix(color, accent * 0.5, box_edge(p, low, high));
    return finish(color, uv);
}
`;

export const BLOOM = /* wgsl */ `
fn bloom_noise(p: vec2f) -> f32 {
    let i = floor(p);
    let f = fract(p);
    let u = f * f * (3.0 - 2.0 * f);
    let a = hash(i);
    let b = hash(i + vec2f(1.0, 0.0));
    let c = hash(i + vec2f(0.0, 1.0));
    let d = hash(i + vec2f(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

fn bloom_fbm(p: vec2f) -> f32 {
    var sum = 0.0;
    var amplitude = 0.5;
    var q = p;
    for (var i = 0; i < 5; i = i + 1) {
        sum += amplitude * bloom_noise(q);
        q = mat2x2f(1.6, 1.2, -1.2, 1.6) * q + vec2f(1.7, 9.2);
        amplitude *= 0.5;
    }
    return sum;
}

// The rainbow at \`along\`, once round for each 1 of it.
fn bloom_rainbow(along: f32) -> vec3f {
    return 0.5 + 0.5 * cos(TAU * (vec3f(along) + vec3f(0.0, 0.33, 0.67)));
}

fn shade(uv: vec2f) -> vec4f {
    let size = max(nsh.size, vec2f(1.0));
    let aspect = size.x / size.y;
    let p = (uv - 0.5) * vec2f(aspect, 1.0) * 2.4;
    let bass = uniforms.energy.x;
    let mids = uniforms.energy.y;
    let whole = uniforms.energy.w;
    let air = uniforms.air.y;
    let t = uniforms.motion.x * 0.12;
    let accent = uniforms.accent.rgb;
    let ground = uniforms.ground.rgb;

    // The cloud, as Nebula's: noise folded into itself, the more the mids.
    let q = vec2f(bloom_fbm(p + vec2f(0.0, t)), bloom_fbm(p + vec2f(5.2, 1.3) - vec2f(t * 0.7, 0.0)));
    let r = vec2f(
        bloom_fbm(p + 3.0 * q + vec2f(1.7, 9.2) + t * 0.5),
        bloom_fbm(p + 3.0 * q + vec2f(8.3, 2.8) - t * 0.4),
    );
    let f = bloom_fbm(p + (2.0 + 2.5 * mids) * r);

    // Here it is smoke: thin, and the accent's alone until it has been
    // loud a while. Its color is the sound's to bring.
    let turned = bloom_rainbow(f * 0.8 + length(q) * 0.5 + nsh.time * 0.02);
    let density = clamp(f * f * (0.8 + 1.3 * whole) + length(r) * 0.15 * bass, 0.0, 1.0);
    var color = mix(ground, mix(accent, turned, 0.1 + 0.35 * air), BLOOM_SMOKE * density);

    // The blooms. Each sudden rise in the sound is one, in a color of its
    // own, somewhere in the cloud: there at once, it unfurls along the
    // folds (wider the stronger), through wisps of the smoke that are its
    // own, bright strands running down the folds in it and a pale heart
    // while it is new; and it is gone by the time its gust is.
    let folds = (r - 0.5) * 1.1 + (q - 0.5) * 0.5;
    for (var i = 0; i < GUSTS; i = i + 1) {
        let gust = uniforms.gusts[i];
        if (gust.y <= 0.0) {
            continue;
        }
        let own = gust.z;
        let middle = (vec2f(hash(vec2f(own, 0.5)), hash(vec2f(0.5, own))) - 0.5)
            * vec2f(aspect * 2.4 * BLOOM_ACROSS, 2.4 * BLOOM_DOWN);
        let off = p + folds - middle;
        let reach = BLOOM_REACH * (0.4 + 0.6 * gust.y) * (0.25 + 0.75 * (1.0 - exp(-gust.w / BLOOM_GROW)));
        let near = dot(off, off) / (reach * reach);
        let body = exp(-near * 2.2);
        let lit = (1.0 - exp(-(gust.w + 0.012) / 0.03)) * pow(max(1.0 - gust.w / GUST_SECONDS, 0.0), 1.6);
        let its = hash(vec2f(own, 2.5));
        let wisp = smoothstep(0.25, 0.7, mix(f, r.x, its));
        let cover = clamp((0.35 + 0.65 * gust.y) * lit * body * (0.3 + 0.7 * wisp) * 1.9, 0.0, 1.0);

        let hue = clamp(
            (bloom_rainbow(fract(own * BLOOM_HUES) + 0.18 * (f - 0.5)) - 0.16) / 0.84,
            vec3f(0.0),
            vec3f(1.0),
        );
        let strand = pow(1.0 - abs(sin(TAU * (2.5 * f + 1.5 * mix(r.x, r.y, its)))), 5.0);
        var paint = hue * (0.82 + 0.5 * strand);
        paint = mix(paint, vec3f(1.0), 0.3 * exp(-near * 9.0) * lit + 0.25 * strand * body);
        color = mix(color, clamp(paint, vec3f(0.0), vec3f(1.0)), cover);
    }

    return finish(color, uv);
}
`;
