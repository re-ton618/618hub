/** The far stars of the field's sky, where the hole and its disk are drawn
 * (`blackhole.ts`), as its dots have them. */
const FAR_STARS = 0.004;

/**
 * The sky behind an app's page: the field without its hole. The same grid
 * of dots as the field's, with only its far stars lit, each where the field
 * has it, so the page stands in the sky the app's star was in.
 */
export const SKY = /* wgsl */ `
struct Uniforms {
  // The inks, from the background to a brighter star's.
  ink: array<vec4f, 3>,
  // A dot and the line after it, in points.
  cell: f32,
}

// An integer hash of the cell p is in: the same on every GPU.
fn hash(p: vec2f) -> f32 {
  let q = bitcast<vec2u>(vec2i(floor(p)));
  var h = (q.x * 1597334677u) ^ (q.y * 3812015801u);
  h = h * 1664525u + 1013904223u;
  h = (h ^ (h >> 16u)) * 2246822519u;
  h = h ^ (h >> 13u);
  return f32(h >> 8u) / 16777216.0;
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
  let far_star = hash(dot_id + vec2f(3.0, 11.0));
  if (far_star < ${FAR_STARS}) {
    return uniforms.ink[select(1, 2, far_star < ${FAR_STARS} * 0.3)];
  }
  return paper;
}`;
