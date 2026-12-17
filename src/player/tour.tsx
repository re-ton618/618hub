// The 618player's walk through its workspace, for the "How it works" tab of
// its page: the preview's window, run by a script in the visitor's place.
// Each step is a cut of a few moves, played once: a pointer goes to a part of
// the window and acts on it, and the workspace changes under it as the app's
// would. The visitor watches: the window takes no presses.

import { computed, effect, reduceMotion, signal, Text, untracked, View, type ViewRef } from "nsh";
import type { DockAreaLayout } from "nsh/base";
import type { Tour } from "../AppPage";
import { Icon } from "../ui";
import { currentTrack, DEFAULT_TRACK, KINDS, labelOf, library, playFrom } from "./model";
import { DragChip, LEFT_SHARE, Player } from "./Player";
import { MENU, MENU_ROW } from "./ui";

interface Point {
  x: number;
  y: number;
}

interface Rect extends Point {
  width: number;
  height: number;
}

/** The workspace as a step has it: its tab groups side by side, left to
 * right, each its tabs and the one of them it shows, and what each but the
 * last takes across, in points; the last takes the rest. */
interface Scene {
  groups: { panels: string[]; shown?: number }[];
  sizes: number[];
}

const laid = (scene: Scene): DockAreaLayout => ({
  center: {
    type: "split",
    axis: "horizontal",
    children: scene.groups.map((group) => ({ type: "tabs", panels: group.panels, activeIndex: group.shown ?? 0 })),
    sizes: [...scene.sizes, null],
  },
});

/** What the Visualizer's group takes of the workspace's `room`: as in the
 * preview's first workspace, and half of it once it splits off. */
const left = (room: number) => Math.round(room * LEFT_SHARE);
const half = (room: number) => Math.round(room / 2);

/** The workspaces the steps start from, in the room there is. */
const SCENES = {
  /** One group: the library, then the Visualizer. */
  first: (_room: number): Scene => ({
    groups: [{ panels: ["library", "visualizer"] }],
    sizes: [],
  }),
  /** The Visualizer split off into the left half. */
  split: (room: number): Scene => ({
    groups: [{ panels: ["visualizer"] }, { panels: ["library"] }],
    sizes: [half(room)],
  }),
  /** Song Information opened in the library's group. */
  added: (room: number): Scene => ({
    groups: [{ panels: ["visualizer"] }, { panels: ["library", "song-information"], shown: 1 }],
    sizes: [half(room)],
  }),
};

type SceneName = keyof typeof SCENES;

/** The steps, in order: what the page names each and says of it, and the
 * workspace it starts from, which the step before leaves. */
const STEPS: readonly { label: string; text: string; from: SceneName }[] = [
  {
    label: "Split the view",
    text: "Move a tab out of a workspace to create one ones with what you want",
    from: "first",
  },
  {
    label: "Add tabs",
    text: "Spawn tabs for your most used settings or things that you want to see at a glance",
    from: "split",
  },
  {
    label: "Resize and close",
    text: "Resize panels to your liking, or close them when you're done with them",
    from: "added",
  },
];

/** The pointer's size, and its tip in it: the glyph's, at 4, 2 of 24. */
const POINTER = 20;
const TIP: Point = { x: (POINTER * 4) / 24, y: (POINTER * 2) / 24 };
/** How long a cut fades the workspace out and in again, and the time the
 * workspace takes to be drawn again once it changes. */
const FADE = 300;
const SETTLE = 160;
/** A menu's rows: 30 tall, under its line and its inset of 4. The least it
 * is wide. */
const ROW = 30;
const ROWS_TOP = 5;
const MENU_WIDE = 180;

/** A step cut short: its script stops where it is. */
const CUT = Symbol("cut");

/** One playing of a step: whether it still plays, and a wait that ends it
 * once it does not. */
interface Run {
  live: () => boolean;
  wait: (ms: number) => Promise<void>;
}

const middle = (rect: Rect): Point => ({ x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 });
const box = (rect: Rect) => ({ left: rect.x, top: rect.y, width: rect.width, height: rect.height });

/** The 618player's tour, for its page. */
export const PLAYER_TOUR: Tour = {
  steps: STEPS,
  window: (props) => <PlayerTour step={props.step} onDone={props.onDone} />,
};

/** The preview's window, playing step `step()` once from the workspace it
 * starts from, cut to it first when it is another, then telling `onDone`.
 * Another step cuts it short. Over the window, what the script shows: the
 * pointer, where a dragged tab lands and the + menu. A track plays, for the
 * playback bar and Song Information to show, unless one was chosen. */
function PlayerTour(props: { step: () => number; onDone: () => void }) {
  if (!currentTrack()) playFrom(library(), DEFAULT_TRACK.id);
  const room = signal(0);
  const ready = computed(() => room() > 0);
  const scene = signal<Scene | null>(null);
  const layout = computed(() => {
    const now = scene();
    return now ? laid(now) : null;
  });
  // The scene in place, while it is one a step starts from.
  let current: SceneName | null = null;
  const parts = new Map<string, ViewRef>();
  let overlay: ViewRef | undefined;
  // The window's room across, which the menu stays in.
  const wide = signal(0);
  const faded = signal(false);

  const pointer = signal({ at: { x: 0, y: 0 } as Point, ms: 0, shown: false, held: false });
  const drop = signal<Rect | null>(null);
  const chip = signal<string | null>(null);
  const menu = signal<{ at: Point; pick: string | null } | null>(null);

  const quiet = () => {
    pointer.set({ ...pointer(), shown: false, held: false });
    drop.set(null);
    chip.set(null);
    menu.set(null);
  };

  /** Where `part` of the workspace is in the window. */
  const at = async (run: Run, part: string): Promise<Rect> => {
    const [it, from] = await Promise.all([parts.get(part)?.measure(), overlay?.measure()]);
    if (!run.live()) throw CUT;
    if (!it || !from) throw new Error(`The tour found no ${part}.`);
    return {
      x: it.pagePosition.x - from.pagePosition.x,
      y: it.pagePosition.y - from.pagePosition.y,
      width: it.bounds.size.width,
      height: it.bounds.size.height,
    };
  };
  const point = (to: Point, ms: number) => pointer.set({ ...pointer(), at: to, ms: reduceMotion() ? 0 : ms });
  const move = (run: Run, to: Point, ms: number) => {
    point(to, ms);
    return run.wait(ms);
  };
  const enter = (run: Run, to: Point) => {
    pointer.set({ at: to, ms: 0, shown: true, held: false });
    return run.wait(400);
  };
  const leave = (run: Run) => {
    pointer.set({ ...pointer(), shown: false });
    return run.wait(400);
  };
  const hold = (held: boolean) => pointer.set({ ...pointer(), held });
  const click = async (run: Run) => {
    hold(true);
    await run.wait(160);
    hold(false);
  };
  const lay = (run: Run, next: Scene, name: SceneName | null = null) => {
    scene.set(next);
    current = name;
    return run.wait(SETTLE);
  };
  /** The groups take `sizes` across, over `ms`; `follow` is told how far
   * along they are, from 0 to 1, as they go. */
  const resize = (run: Run, sizes: number[], ms: number, follow: (along: number) => void) =>
    new Promise<void>((done, cut) => {
      const from = scene()?.sizes ?? sizes;
      const start = performance.now();
      const frame = () => {
        if (!run.live()) return cut(CUT);
        const t = reduceMotion() ? 1 : Math.min(1, (performance.now() - start) / ms);
        const along = t * t * (3 - 2 * t);
        const now = scene();
        if (now) scene.set({ ...now, sizes: from.map((size, i) => Math.round(size + ((sizes[i] ?? size) - size) * along)) });
        follow(along);
        if (t < 1) requestAnimationFrame(frame);
        else done();
      };
      requestAnimationFrame(frame);
    });

  /** The Visualizer's tab is dragged onto the left half of its group's body,
   * and splits off into a group of its own there. */
  const splitting = async (run: Run) => {
    const body = await at(run, "panel:library");
    const tab = await at(run, "tab:visualizer");
    await enter(run, middle(body));
    await move(run, middle(tab), 900);
    await run.wait(500);
    hold(true);
    chip.set(labelOf("visualizer"));
    await run.wait(250);
    const side = { ...body, width: body.width / 2 };
    await Promise.all([move(run, middle(side), 1100), run.wait(650).then(() => drop.set(side))]);
    await run.wait(600);
    hold(false);
    chip.set(null);
    drop.set(null);
    await lay(run, SCENES.split(room()), "split");
    await run.wait(2400);
    await leave(run);
  };

  /** The + of the library's group opens its menu, and Song Information
   * opens from it, in that group. */
  const adding = async (run: Run) => {
    const body = await at(run, "panel:library");
    const plus = await at(run, "add:library");
    await enter(run, middle(body));
    await move(run, middle(plus), 900);
    await run.wait(450);
    await click(run);
    const corner = { x: Math.min(plus.x, wide() - MENU_WIDE - 4), y: plus.y + plus.height + 1 };
    menu.set({ at: corner, pick: null });
    await run.wait(600);
    const row = KINDS.findIndex(([kind]) => kind === "song-information");
    await move(run, { x: corner.x + MENU_WIDE / 2, y: corner.y + ROWS_TOP + row * ROW + ROW / 2 }, 1000);
    menu.set({ at: corner, pick: "song-information" });
    await run.wait(600);
    await click(run);
    menu.set(null);
    await lay(run, SCENES.added(room()), "added");
    await run.wait(2600);
    await leave(run);
  };

  /** The handle between the Visualizer's group and the library's is
   * dragged to give the Visualizer back the room it takes at first; then
   * Song Information's tab is closed. */
  const rearranging = async (run: Run) => {
    const visual = await at(run, "panel:visualizer");
    const info = await at(run, "panel:song-information");
    const x = (visual.x + visual.width + info.x) / 2;
    const y = visual.y + visual.height / 2;
    await enter(run, middle(info));
    await move(run, { x, y }, 900);
    await run.wait(450);
    hold(true);
    const to = left(room());
    const shift = (scene()?.sizes[0] ?? to) - to;
    await resize(run, [to], 1100, (along) => point({ x: x - shift * along, y }, 0));
    hold(false);
    await run.wait(700);
    const tab = await at(run, "tab:song-information");
    await move(run, { x: tab.x + tab.width - 12, y: tab.y + tab.height / 2 }, 1000);
    await run.wait(450);
    await click(run);
    const now = scene();
    if (now) await lay(run, { groups: [{ panels: ["visualizer"] }, { panels: ["library"] }], sizes: now.sizes });
    await run.wait(2400);
    await leave(run);
  };

  const CUTS = [splitting, adding, rearranging];

  let runs = 0;
  /** Plays step `index` as run `id`, until a later run starts. */
  const play = async (index: number, id: number) => {
    const live = () => runs === id;
    const run: Run = {
      live,
      wait: (ms) => new Promise((done, cut) => setTimeout(() => (live() ? done() : cut(CUT)), ms)),
    };
    try {
      quiet();
      const from = STEPS[index].from;
      if (current !== from) {
        if (scene()) {
          faded.set(true);
          await run.wait(FADE);
        }
        await lay(run, SCENES[from](room()), from);
        faded.set(false);
      }
      await run.wait(500);
      await CUTS[index](run);
      if (live()) props.onDone();
    } catch (error) {
      if (error === CUT || !live()) return;
      // A part the script looks for is not drawn: the step ends, after the
      // time its words take to read.
      quiet();
      setTimeout(() => {
        if (live()) props.onDone();
      }, 4000);
    }
  };
  effect(() => {
    const index = props.step();
    if (!ready()) return;
    const id = ++runs;
    untracked(() => void play(index, id));
    return () => {
      runs++;
    };
  });

  return (
    <View class="min-h-0 flex-1" onLayout={({ bounds }) => wide.set(bounds.size.width)}>
      <View class="min-h-0 flex-1" style={{ opacity: faded() ? 0 : 1, transitionProperty: "opacity", transitionDuration: FADE }}>
        <Player guide={{ layout, onRoom: (width) => room.set(width), mark: (part, view) => parts.set(part, view) }} />
      </View>
      <View ref={(view) => (overlay = view)} testID="tour-overlay" class="absolute inset-0" style={{ pointerEvents: "none" }}>
        <If when={drop()}>{(rect) => <View class="absolute border border-primary bg-primary/15" style={box(rect())} />}</If>
        <If when={menu()}>
          {(open) => (
            <View class={`absolute ${MENU}`} style={{ left: open().at.x, top: open().at.y }}>
              <Each of={KINDS} key={(kind) => kind[0]}>
                {(kind) => (
                  <View class={`${MENU_ROW} ${open().pick === kind()[0] ? "bg-card" : ""}`}>
                    <Text class="line-clamp-1 text-[11px] text-popover-foreground">{kind()[1]}</Text>
                  </View>
                )}
              </Each>
            </View>
          )}
        </If>
        <View
          testID="tour-pointer"
          class="absolute top-0 left-0"
          style={{
            transform: `translate(${pointer().at.x}px, ${pointer().at.y}px)`,
            transitionProperty: "transform",
            transitionDuration: pointer().ms,
            transitionTimingFunction: "ease-in-out",
          }}
        >
          <View style={{ opacity: pointer().shown ? 1 : 0, transitionProperty: "opacity", transitionDuration: 250 }}>
            <If when={chip()}>
              {(label) => (
                <View class="absolute top-0 left-0">
                  <DragChip label={label()} />
                </View>
              )}
            </If>
            <View
              class="absolute"
              style={{
                left: -TIP.x,
                top: -TIP.y,
                width: POINTER,
                height: POINTER,
                transform: pointer().held ? "scale(0.85)" : "none",
                transformOrigin: [TIP.x, TIP.y],
                transitionProperty: "transform",
                transitionDuration: 120,
              }}
            >
              <View class="absolute top-0 left-0">
                <Icon name="pointerBody" size={POINTER} tint="background" />
              </View>
              <View class="absolute top-0 left-0">
                <Icon name="pointer" size={POINTER} tint="foreground" />
              </View>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}
