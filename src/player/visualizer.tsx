// The 618player's Visualizer tab: what plays, drawn as it sounds, by the
// app's own programs (`shaders.ts`). The preview plays no sound, so what
// the programs are fed is made up here in the shape the app's analyzer
// gives it: a spectrum that beats while the player keeps time, and silence
// once it stops. A scroll over the picture steps through the styles.

import { effect, reduceMotion, Shader, shadersAvailable, signal, Text, token, View } from "nsh";
import { currentTrack, playing } from "./model";
import { BARS, BLOOM, COMMON, HALO, MESH, NEBULA, SCOPE, STUDIO } from "./shaders";

/** What the programs read of the picture, as the app's analyzer has them. */
const BANDS = 64;
const WAVE = 128;
const COLUMNS = BANDS / 2;
const ROWS = 64;
const GUSTS = 12;
const GUST_SECONDS = 1.2;
/** The spectrum's past goes to a program three values to a number. */
const QUADS = Math.ceil(Math.ceil((COLUMNS * ROWS) / 3) / 4);

/** How fast a band rises to what sounds and falls from it, how long its
 * cap holds and how fast it falls then, and how often the past keeps a row:
 * the analyzer's. */
const ATTACK = 0.025;
const RELEASE = 0.16;
const PEAK_HOLD = 0.45;
const PEAK_FALL = 0.8;
const ROW_SECONDS = 0.03;
/** What is left of a sound below this is silence. */
const REST = 0.002;
/** The clocks' pace with nothing playing. */
const REST_PACE = 0.4;
/** The picture is fed anew this often at most, in seconds. */
const FRAME = 1 / 31;

interface Style {
  label: string;
  program: string;
  floats?: Record<string, number>;
  integers?: Record<string, number>;
  /** With nothing playing it still moves, barely. */
  idles?: boolean;
}

/** The styles, in the app's order. Its Meadow, which it starts with, draws
 * through a photograph and tables the app works out: not in the preview. */
const STYLES: Style[] = [
  { label: "Nebula", program: NEBULA, idles: true },
  { label: "Halo", program: HALO, floats: { RADIUS: 0.2, SWELL: 0.18, REACH: 0.26, FILL: 0.6 } },
  { label: "Scope", program: SCOPE, floats: { SWING: 0.36 } },
  { label: "Bars", program: BARS, floats: { BAR_FLOOR: 0.8, BAR_TALL: 0.66, BAR_GAP: 0.12, BAR_CELL: 6 } },
  {
    label: "Mesh",
    program: MESH,
    floats: {
      MESH_NEAR: 1,
      MESH_STEP: 0.28,
      MESH_CAMERA: 0.9,
      MESH_HEIGHT: 1.1,
      MESH_SPACING: 0.045,
      MESH_HORIZON: 0.34,
      MESH_FOCAL: 1.1,
      MESH_FOG: 0.03,
    },
    integers: { MESH_LINES: 46 },
  },
  { label: "Studio", program: STUDIO, floats: { STUDIO_INSET: 10 } },
  {
    label: "Bloom",
    program: BLOOM,
    floats: { BLOOM_SMOKE: 0.55, BLOOM_REACH: 0.85, BLOOM_GROW: 0.28, BLOOM_ACROSS: 0.84, BLOOM_DOWN: 0.8, BLOOM_HUES: 0.618034 },
    idles: true,
  },
];

const float = (value: number) => (Number.isInteger(value) ? `${value}.0` : String(value));

/** The program of `style`: its constants, what every program starts with,
 * then its own. */
function sourceOf(style: Style) {
  const floats = { BANDS, TAU: 6.2831855, GUST_SECONDS, ...style.floats };
  const integers = { WAVE, COLUMNS, ROWS, GUSTS, ...style.integers };
  return [
    ...Object.entries(floats).map(([name, value]) => `const ${name}: f32 = ${float(value)};`),
    ...Object.entries(integers).map(([name, value]) => `const ${name}: i32 = ${value};`),
    COMMON,
    style.program,
  ].join("\n");
}

const SOURCES = STYLES.map(sourceOf);

/** The style shown: the preview's, kept while the tab is closed. */
const chosen = signal(0);

// ── The picture ─────────────────────────────────────────────────────────

/** A number from 0 to 1 of `n`'s own. */
const own = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** What the programs are fed: what plays as the analyzer would hear it. */
class Picture {
  bands = new Float32Array(BANDS);
  peaks = new Float32Array(BANDS);
  private held = new Float32Array(BANDS);
  wave = new Float32Array(WAVE);
  energy = [0, 0, 0, 0];
  history = new Float32Array(COLUMNS * ROWS);
  gusts: number[][] = Array.from({ length: GUSTS }, () => [0, 0, 0, 0]);
  drift = 0;
  clock = 0;
  scroll = 0;
  rows = 0;
  air = 0;
  loud = 0;
  /** The seconds of sound so far, the beat it was on, and the rows kept
   * since one had anything in it. */
  private heard = 0;
  private beat = -1;
  private silent = ROWS;

  /** Nothing of the sound is left in it: only its clocks go on. */
  get atRest() {
    return this.loud === 0 && this.silent >= ROWS && this.gusts.every((gust) => gust[1] === 0);
  }

  /** `seconds` later, with a track of `tempo` beats a minute sounding, or
   * none. */
  step(seconds: number, tempo: number | null) {
    const sounding = tempo !== null;
    if (sounding) this.heard += seconds;
    const t = this.heard;
    const beats = t * ((tempo ?? 0) / 60);
    const kick = sounding ? Math.exp(-5 * (beats % 1)) : 0;
    const hat = sounding ? Math.exp(-8 * ((beats * 2 + 0.5) % 1)) : 0;
    const lead = 0.35 + 0.2 * Math.sin(t * 0.7);

    let [bass, mids, treble] = [0, 0, 0];
    for (let i = 0; i < BANDS; i++) {
      const x = i / (BANDS - 1);
      let to = 0;
      if (sounding) {
        const wobble = 0.5 + 0.5 * Math.sin(t * (1.3 + 2.1 * own(i)) + 40 * own(i + 64));
        const melody = Math.exp(-(((x - lead) / 0.08) ** 2)) * (0.5 + 0.5 * Math.sin(t * 3.1));
        const low = x < 0.22 ? kick * (1 - x / 0.22) : 0;
        const high = x > 0.7 ? (hat * (x - 0.7)) / 0.3 : 0;
        to = Math.min(1, (0.9 - 0.5 * x) * (0.08 + 0.34 * wobble) + 0.5 * low + 0.3 * melody + 0.3 * high);
      }
      const was = this.bands[i];
      let now = was + (to - was) * (1 - Math.exp(-seconds / (to > was ? ATTACK : RELEASE)));
      if (now < REST) now = 0;
      this.bands[i] = now;
      if (now >= this.peaks[i]) {
        this.peaks[i] = now;
        this.held[i] = PEAK_HOLD;
      } else if ((this.held[i] -= seconds) <= 0) {
        this.peaks[i] = Math.max(now, this.peaks[i] - PEAK_FALL * seconds);
      }
      if (x < 0.25) bass += now / 16;
      else if (x < 0.6) mids += now / 22;
      else treble += now / 26;
    }
    const whole = (bass + mids + treble) / 3;
    this.energy = [bass, mids, treble, whole];
    this.loud = whole < REST ? 0 : whole;
    this.air += (this.loud - this.air) * (1 - Math.exp(-seconds / 1.5));
    if (this.air < REST) this.air = 0;

    for (let i = 0; i < WAVE; i++) {
      const x = i / (WAVE - 1);
      this.wave[i] =
        (0.6 * bass * Math.sin(6.283 * (2 * x + t * 1.5)) +
          0.3 * mids * Math.sin(6.283 * (7 * x - t * 3.3)) +
          0.15 * treble * Math.sin(6.283 * (23 * x + t * 9))) *
        1.4;
    }

    // The past: a row kept each time one is due, the newest first.
    this.scroll += seconds / ROW_SECONDS;
    while (this.scroll >= 1) {
      this.scroll -= 1;
      this.history.copyWithin(COLUMNS, 0, COLUMNS * (ROWS - 1));
      let any = false;
      for (let c = 0; c < COLUMNS; c++) {
        const value = Math.max(this.bands[2 * c], this.bands[2 * c + 1]);
        this.history[c] = value;
        any ||= value > 0;
      }
      this.silent = any ? 0 : Math.min(ROWS, this.silent + 1);
      this.rows = (this.rows + 1) % 8;
    }

    // A gust for each beat, which ages and is gone.
    for (const gust of this.gusts) {
      if (gust[1] > 0 && (gust[3] += seconds) > GUST_SECONDS) gust[1] = 0;
    }
    const beat = Math.floor(beats);
    if (sounding && beat !== this.beat) {
      this.beat = beat;
      const upward = own(beat) < 0.3;
      const slot = this.gusts.find((gust) => gust[1] === 0) ?? this.gusts[beat % GUSTS];
      slot[0] = upward ? 0.7 + 0.6 * (own(beat + 7) - 0.5) : Math.PI + 0.7 * (own(beat + 7) - 0.5);
      slot[1] = 0.45 + 0.55 * own(beat + 13);
      slot[2] = own(beat + 29);
      slot[3] = 0;
    }

    const pace = sounding ? 1 : REST_PACE;
    this.clock += seconds * pace;
    this.drift += seconds * (sounding ? 0.25 + 1.25 * whole : 0.25 * REST_PACE);
  }

  /** The picture as the programs' uniforms. */
  uniforms() {
    const quads = (values: ArrayLike<number>, count: number) =>
      Array.from({ length: count }, (_, at) => [values[4 * at] ?? 0, values[4 * at + 1] ?? 0, values[4 * at + 2] ?? 0, values[4 * at + 3] ?? 0]);
    const byte = (at: number) => Math.round(Math.min(1, Math.max(0, this.history[at] ?? 0)) * 255);
    const words = Array.from({ length: QUADS * 4 }, (_, word) => (byte(3 * word) * 256 + byte(3 * word + 1)) * 256 + byte(3 * word + 2));
    return {
      bands: quads(this.bands, BANDS / 4),
      peaks: quads(this.peaks, BANDS / 4),
      wave: quads(this.wave, WAVE / 4),
      energy: this.energy,
      motion: [this.drift, this.scroll, this.rows, 0],
      history: quads(words, QUADS),
      gusts: this.gusts.map((gust) => [...gust]),
      air: [this.clock, this.air, this.loud, 0],
    };
  }
}

// ── The tab ─────────────────────────────────────────────────────────────

/** How far a touchpad scrolls to step a style, in points, and how long it
 * then waits before another scroll steps again. */
const SWIPE = 40;
const SWIPE_PAUSE = 250;
/** How long a style's name shows after it is chosen. */
const NAMED = 1400;

export function Visualizer() {
  const picture = new Picture();
  const fed = signal(picture.uniforms());
  const resting = signal(true);
  const named = signal(true);

  // The picture follows the player frame by frame while anything of the
  // sound is left in it, and a style that idles keeps its clocks after.
  effect(() => {
    if (reduceMotion()) return;
    let last: number | undefined;
    let due = 0;
    let frame = requestAnimationFrame(function step(now: number) {
      const seconds = Math.min((now - (last ?? now)) / 1000, 0.1);
      last = now;
      const track = playing() ? currentTrack() : undefined;
      if (track || !picture.atRest || STYLES[chosen()].idles) {
        picture.step(seconds, track ? 96 + ((track.id * 7) % 40) : null);
        due += seconds;
        if (due >= FRAME) {
          due = 0;
          fed.set(picture.uniforms());
        }
      }
      if (resting() !== picture.atRest) resting.set(picture.atRest);
      frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  });

  // A style's name goes a moment after it is chosen.
  effect(() => {
    chosen();
    named.set(true);
    const gone = setTimeout(() => named.set(false), NAMED);
    return () => clearTimeout(gone);
  });

  let travel = 0;
  let stepped = 0;
  const step = (by: number) => chosen.set((((chosen() + by) % STYLES.length) + STYLES.length) % STYLES.length);
  return (
    <View
      testID="visualizer"
      class="min-h-0 flex-1 overflow-hidden bg-background"
      onWheel={(e) => {
        // Control + wheel is a zoom or a pinch, not this.
        if (e.modifiers.control) return;
        const along = Math.abs(e.delta.y) >= Math.abs(e.delta.x) ? e.delta.y : e.delta.x;
        if (!along) return;
        if (e.deltaMode === "lines") return step(Math.sign(along));
        // A swipe steps once, however far it glides.
        const now = performance.now();
        if (now - stepped < SWIPE_PAUSE) return void (stepped = now);
        travel += along;
        if (Math.abs(travel) < SWIPE) return;
        step(Math.sign(travel));
        travel = 0;
        stepped = now;
      }}
    >
      <If when={shadersAvailable()}>
        <Shader
          source={SOURCES[chosen()]}
          paused={reduceMotion() || (resting() && !STYLES[chosen()].idles)}
          uniforms={{ ...fed(), accent: token("primary"), ground: token("background") }}
          class="min-h-0 flex-1"
        />
      </If>
      <View class="absolute top-3 right-0 left-0 items-center" style={{ pointerEvents: "none" }}>
        <View
          class="items-center gap-1 border border-border bg-popover px-3 py-1.5 transition-opacity duration-[400ms] ease-out"
          style={{ opacity: named() ? 1 : 0 }}
        >
          <View class="flex-row gap-1">
            <Each of={STYLES} key={(style) => style.label}>
              {(_, index) => <View class={`size-1 rounded-full ${index() === chosen() ? "bg-primary" : "bg-border"}`} />}
            </Each>
          </View>
          <Text class="text-[12px] font-semibold text-popover-foreground">{STYLES[chosen()].label}</Text>
        </View>
      </View>
    </View>
  );
}
