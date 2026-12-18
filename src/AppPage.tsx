// An app's page in the hub: what the main panel shows at the app's path in
// place of the field, as a tab group whose tabs close and open again from
// its + menu, as the apps' own do. Its first tab is the page itself: the
// app's name, what it is and where to get it, over the app to try, a live
// preview in a window of its own that can be moved about and resized. The
// other tabs are the rest of what there is to say of it: "How it works" is
// a tour of the app, its window playing the steps of using it in turn;
// "Comparison", "Download info" and "FAQ" are floating boxes on the sky: a
// table of the app beside the ones it is used in place of, a box whose row
// of systems folds open each one's builds under the whole box, and one that
// folds open each answer. An app has the tabs there is something to show
// in: no tour, no "How it works".

import { effect, type JSX, PanResponder, type PanResponderInstance, platform, Scroll, Shader, type Signal, signal, type Size, token, View } from "nsh";
import { Head } from "nsh/web";
import { type AppPage as Page, type Comparison, type HubApp, type Mark, SYSTEMS, type System } from "./apps";
import { SKY } from "./backdrop";
import { Git } from "./git/Git";
import { resetRepository } from "./git/model";
import { Player, resetWorkspace, type WindowFrame } from "./player/Player";
import { PLAYER_TOUR } from "./player/tour";
import { resetInstalls } from "./wow/model";
import { Wow } from "./wow/Wow";
import {
  BoxAction,
  BoxActions,
  BoxLine,
  BoxMenu,
  BoxNote,
  BoxTitle,
  Choice,
  ChoicePanel,
  ChoiceRow,
  Float,
  Fold,
  FoldLink,
  FoldText,
  HeadBox,
  PageTabs,
  SHADOW,
  Strip,
  TableRow,
} from "./ui";

/** An app with a page. */
export type PagedApp = HubApp & { page: Page };

/** A tour of an app, its page's "How it works": its steps, each what the
 * page names it and what it says of it, and the app's window that plays
 * them, one at a time. */
export interface Tour {
  steps: readonly { label: string; text: string }[];
  /** The app's window, playing step `step()` through once, then telling
   * `onDone`. Another step cuts it short. */
  window: (props: { step: () => number; onDone: () => void }) => JSX.Element;
}

/** The preview of each app that has one, by slug: the app's own window,
 * rebuilt to run in the hub, what puts it back as it started, and its tour. */
const PREVIEWS: Record<string, { window: (frame: WindowFrame) => JSX.Element; reset: () => void; tour?: Tour }> = {
  player: { window: (frame) => <Player frame={frame} />, reset: resetWorkspace, tour: PLAYER_TOUR },
  git: { window: (frame) => <Git frame={frame} />, reset: resetRepository },
  wow: { window: (frame) => <Wow frame={frame} />, reset: resetInstalls },
};

/** The tabs a page can have: the page itself, its tour, how it stands
 * against the others, where to get it and what is asked of it. */
const TABS = [
  { id: "main", label: "Main Page" },
  { id: "how", label: "How it works" },
  { id: "compare", label: "Comparison" },
  { id: "download", label: "Download info" },
  { id: "faq", label: "FAQ" },
] as const;

type TabId = (typeof TABS)[number]["id"];

/** The tabs `app`'s page has: "How it works" for an app with a tour, and
 * "Comparison" for one that is compared. */
const tabsOf = (app: PagedApp) =>
  TABS.filter((tab) => (tab.id !== "how" || PREVIEWS[app.slug]?.tour !== undefined) && (tab.id !== "compare" || app.page.compare !== undefined));

/** What the group says with every tab closed. */
const NO_TABS = "No tabs open. Use + to open one.";

export function AppPage(props: { app: PagedApp }) {
  // The tabs open, in their order, and the one of them shown: all of them
  // at first, on the page itself.
  const tabs = tabsOf(props.app);
  const open = signal<TabId[]>(tabs.map((tab) => tab.id));
  const shown = signal<TabId | null>("main");
  /** Shows the tab `id`, opening it after the others when it is closed. */
  const show = (id: TabId) => {
    if (!open().includes(id)) open.set([...open(), id]);
    shown.set(id);
  };
  /** Closes the tab `id`; the one after it shows in its place, or the last. */
  const close = (id: TabId) => {
    const at = open().indexOf(id);
    const left = open().filter((one) => one !== id);
    open.set(left);
    if (shown() === id) shown.set(left[Math.min(at, left.length - 1)] ?? null);
  };
  const width = signal(0);
  // Each visit to the first tab starts a stage of its own, and so does
  // putting the preview back.
  const staged = signal(0);
  const reset = () => {
    PREVIEWS[props.app.slug]?.reset();
    staged.set(staged() + 1);
  };
  return (
    <View
      testID={`page-${props.app.slug}`}
      class="flex-1 bg-background"
      onLayout={({ bounds }) => {
        if (bounds.size.width !== width()) width.set(bounds.size.width);
      }}
    >
      <Head title={`${props.app.name} · The 618App`} description={props.app.summary} canonical={props.app.page.path} />
      <PageTabs
        tabs={tabs}
        open={open()}
        shown={shown()}
        onShow={(id) => show(id as TabId)}
        onClose={(id) => close(id as TabId)}
        // The room for it is the tabs' first.
        action={shown() === "main" && width() >= 640 ? { label: "Reset preview", testID: "page-reset", onPress: reset } : undefined}
      />
      <If
        when={shown() === "how" ? PREVIEWS[props.app.slug]?.tour : undefined}
        else={
          <If when={shown() === "main"} else={<Each of={[shown()]}>{(id) => <Aside app={props.app} id={id()} />}</Each>}>
            <Each of={[staged()]}>{() => <Stage app={props.app} onTour={PREVIEWS[props.app.slug]?.tour ? () => show("how") : undefined} />}</Each>
          </If>
        }
      >
        {(tour) => <Walkthrough tour={tour()} />}
      </If>
    </View>
  );
}

// ── Download info and the FAQ ───────────────────────────────────────────

/** A tab of an app's page other than the first and its tour: its
 * comparison, its download info or its FAQ; with every tab closed, a line
 * that says so. */
function Aside(props: { app: PagedApp; id: TabId | null }) {
  if (props.id === "compare" && props.app.page.compare) return <Compare name={props.app.name} compare={props.app.page.compare} />;
  if (props.id === "download") return <Downloads app={props.app} />;
  if (props.id === "faq") return <Faq app={props.app} />;
  return <Strip class="border-b border-border">{NO_TABS}</Strip>;
}

/** Floating boxes on the field's sky, in a column down its middle: the
 * tabs that are only something to read. A column taller than the sky
 * scrolls over it. A `wide` one has room for a table; `stage` follows the
 * sky's size for a caller that lays itself out by it. */
function Floats(props: { testID: string; wide?: boolean; stage?: Signal<Size>; children: JSX.Element }) {
  const stage = props.stage ?? signal<Size>({ width: 0, height: 0 });
  return (
    <Sky stage={stage} testID={props.testID}>
      <Scroll class="size-full" contentClass="w-full items-center px-4 pt-9 pb-6">
        <View class={`w-full gap-3 ${props.wide ? "max-w-[640px]" : "max-w-[520px]"}`}>{props.children}</View>
      </Scroll>
    </Sky>
  );
}

/** "Comparison": one box, its title over a table: a row for each thing the
 * app and the others are compared in, a column for each of them, the app's
 * own first and named in the accent, then a note of when it was so. */
function Compare(props: { name: string; compare: Comparison }) {
  const stage = signal<Size>({ width: 0, height: 0 });
  const narrow = () => stage().width < 640;
  return (
    <Floats testID="compare" wide stage={stage}>
      <Float>
        <BoxTitle>Feature comparison</BoxTitle>
        <TableRow head label="" narrow={narrow()} cells={[{ says: props.name, lit: true }, ...props.compare.others.map((name) => ({ says: name }))]} />
        <Each of={props.compare.rows} key={(row) => row.of}>
          {(row, index) => <TableRow label={row().of} narrow={narrow()} cells={row().verdicts} testID={`compare-${index()}`} />}
        </Each>
        <BoxNote>{props.compare.note}</BoxNote>
      </Float>
    </Floats>
  );
}

/** "Download info": one box, its title over a row of the systems side by
 * side; the one pressed folds open its builds across the whole box, under
 * the row, one system at a time. */
function Downloads(props: { app: PagedApp }) {
  const open = signal<System | null>(null);
  const systems = (Object.keys(SYSTEMS) as System[]).filter((system) => props.app.page.installs.some((each) => each.system === system));
  return (
    <Floats testID="downloads">
      <Float>
        <BoxTitle>Download options</BoxTitle>
        <ChoiceRow>
          <Each of={systems}>
            {(system, index) => (
              <Choice
                label={SYSTEMS[system()].name}
                mark={SYSTEMS[system()].mark}
                open={open() === system()}
                first={index() === 0}
                testID={`download-${system()}`}
                onToggle={() => open.set(open() === system() ? null : system())}
              />
            )}
          </Each>
        </ChoiceRow>
        <If when={open()}>
          {(system) => (
            <ChoicePanel testID={`downloads-${system()}`}>
              <Each of={props.app.page.installs.filter((each) => each.system === system())} key={(each) => each.name}>
                {(each) => (
                  <FoldLink
                    name={each().name}
                    note={each().note}
                    href={each().href}
                    mark={each().mark ?? SYSTEMS[each().system].mark}
                    testID={`download-${each().name}`}
                  />
                )}
              </Each>
            </ChoicePanel>
          )}
        </If>
      </Float>
    </Floats>
  );
}

/** "FAQ": one box, its title over its questions, each of which folds open
 * its answer under it and stays open until it is pressed again. */
function Faq(props: { app: PagedApp }) {
  const open = signal<readonly number[]>([]);
  const toggle = (at: number) => open.set(open().includes(at) ? open().filter((one) => one !== at) : [...open(), at]);
  return (
    <Floats testID="faq">
      <Float>
        <BoxTitle>Frequently asked questions</BoxTitle>
        <Each of={props.app.page.faq}>
          {(each, index) => (
            <Fold
              label={each().question}
              open={open().includes(index())}
              testID={`faq-${index()}`}
              onToggle={() => toggle(index())}
            >
              <FoldText>{each().answer}</FoldText>
            </Fold>
          )}
        </Each>
      </Float>
    </Floats>
  );
}

// ── The stage ───────────────────────────────────────────────────────────

/** A dot of the sky and the line after it, in points: the field's. */
const DOT = 4;
/** The room kept around the preview's window where it starts out. */
const MARGIN = 16;
/** The least and the most the window is where it starts out, and the least
 * it is resized to: what the app's own window needs to lay itself out. */
const LEAST: Size = { width: 760, height: 400 };
const MOST: Size = { width: 1240, height: 780 };
/** How much of the window stays on the stage however far it is moved, across
 * and down: enough of its title bar to take it back by. */
const KEPT = { across: 96, down: 48 };
/** The room the tour's window is laid out in on a stage too narrow for the
 * app's window, before it is scaled down to fit: a desktop's, so the
 * workspace it splits keeps its proportions. */
const FITTED: Size = { width: 1120, height: 700 };
/** A stage with less `room` than this under its head, in points, is short:
 * it shows the window at `scale`, or smaller when even that would leave it
 * shorter than `height` laid out, down to `least`. A 1920 by 1080 screen
 * has the room; a 2880 by 1800 one at its default zoom does not. */
const SHORT = { room: 640, scale: 0.75, height: 600, least: 0.5 };

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

type Sides = { top?: boolean; bottom?: boolean; left?: boolean; right?: boolean };

/** The parts of the window's edge that resize it: which sides each moves,
 * where it is on the edge and the pointer over it. */
const EDGES: (Sides & { id: string; class: string; cursor: "ns-resize" | "ew-resize" | "nwse-resize" | "nesw-resize" })[] = [
  { id: "top", top: true, class: "top-0 right-3 left-3 h-1.5", cursor: "ns-resize" },
  { id: "bottom", bottom: true, class: "right-3 bottom-0 left-3 h-1.5", cursor: "ns-resize" },
  { id: "left", left: true, class: "top-3 bottom-3 left-0 w-1.5", cursor: "ew-resize" },
  { id: "right", right: true, class: "top-3 right-0 bottom-3 w-1.5", cursor: "ew-resize" },
  { id: "top-left", top: true, left: true, class: "top-0 left-0 size-3", cursor: "nwse-resize" },
  { id: "top-right", top: true, right: true, class: "top-0 right-0 size-3", cursor: "nesw-resize" },
  { id: "bottom-left", bottom: true, left: true, class: "bottom-0 left-0 size-3", cursor: "nesw-resize" },
  { id: "bottom-right", bottom: true, right: true, class: "right-0 bottom-0 size-3", cursor: "nwse-resize" },
];

/** The first tab of an app's page: its head in the middle of the field's
 * sky, and under it the app's preview in a window that floats over both.
 * The window starts out centered under the head, as large as the room there
 * lets it be; its title bar moves it, its edges resize it and its maximize
 * button has it fill the stage. A stage too narrow for it, a phone's, shows
 * it scaled down to fit across, as the tour does; one too short shows what
 * fits, the rest reached by moving it. */
// ── The visitor's download ──────────────────────────────────────────────

type Install = Page["installs"][number];

/** What the browser says of the system under it: its client hint, then its
 * user agent. Nothing off the web, where `navigator` is not. */
function told(): string {
  const said = (globalThis as { navigator?: { userAgent?: string; userAgentData?: { platform?: string } } }).navigator;
  return `${said?.userAgentData?.platform ?? ""} ${said?.userAgent ?? ""}`;
}

/** The system the visitor is on, of those with builds, and on Linux the mark
 * of the packages their distribution takes when the browser names it
 * (Firefox on Ubuntu or Fedora does; Chrome does not): a native host's own
 * OS, a browser's as it tells it. Android before Linux, whose name its user
 * agent carries too. */
function visitorOn(): { system: System; mark?: Mark } | null {
  const said = told();
  const os = platform.os === "web" ? said : platform.os;
  if (/android/i.test(os)) return { system: "android" };
  if (/iphone|ipad|ipod|\bios\b|mac/i.test(os)) return null;
  if (/windows/i.test(os)) return { system: "windows" };
  if (!/linux|x11|cros/i.test(os)) return null;
  if (/ubuntu|debian|mint|pop!_os|elementary|zorin|kali/i.test(said)) return { system: "linux", mark: "debian" };
  if (/fedora|suse|red hat|rhel|centos|rocky|alma/i.test(said)) return { system: "linux", mark: "fedora" };
  return { system: "linux" };
}

/** The build `installs` has for the visitor: their system's most usual one
 * (Windows' installer, Android's package), on Linux their distribution's
 * package, else the archive that runs on any. None for a system without
 * builds. */
function installFor(installs: readonly Install[]): Install | undefined {
  const on = visitorOn();
  if (!on) return undefined;
  const theirs = installs.filter((each) => each.system === on.system);
  return theirs.find((each) => each.mark === on.mark) ?? theirs.find((each) => !each.mark) ?? theirs[0];
}

function Stage(props: { app: PagedApp; onTour?: () => void }) {
  const stage = signal<Size>({ width: 0, height: 0 });
  const head = signal(0);
  // Where the visitor put the window, once they moved or resized it.
  const placed = signal<Rect | null>(null);
  const maximized = signal(false);

  // A stage too narrow or too short for the app's window shows it scaled
  // down, as the tour's: the rects here are the stage's, what is drawn the
  // window's own.
  const scale = () => fittedOf(stage(), head()).scale;
  const home = (): Rect => {
    const fitted = fittedOf(stage(), head());
    return { x: fitted.x, y: fitted.y, width: fitted.width * fitted.scale, height: fitted.height * fitted.scale };
  };
  /** `rect` with enough of its title bar on the stage. */
  const kept = (rect: Rect): Rect => ({
    ...rect,
    x: Math.max(KEPT.across - rect.width, Math.min(rect.x, stage().width - KEPT.across)),
    y: Math.max(0, Math.min(rect.y, stage().height - KEPT.down)),
  });
  const rect = (): Rect => (maximized() ? { x: 0, y: 0, ...stage() } : kept(placed() ?? home()));

  /** The handlers of a drag that moves the window, or the `sides` of it.
   * Made once for each handle: a drag is one responder's from its start. */
  const drag = (sides?: Sides): PanResponderInstance["panHandlers"] => {
    // Where the window was when the drag began.
    let from: Rect = { x: 0, y: 0, width: 0, height: 0 };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => !maximized(),
      onPanResponderGrant: () => {
        from = rect();
      },
        onPanResponderMove: (_, { dx, dy }) => {
          if (!sides) return placed.set(kept({ ...from, x: from.x + dx, y: from.y + dy }));
          const least = { width: LEAST.width * scale(), height: LEAST.height * scale() };
          const next = { ...from };
          if (sides.right) next.width = Math.max(least.width, from.width + dx);
          if (sides.bottom) next.height = Math.max(least.height, from.height + dy);
          if (sides.left) {
            next.width = Math.max(least.width, from.width - dx);
          next.x = from.x + from.width - next.width;
        }
        if (sides.top) {
          // Its title bar stays under the stage's top.
          next.height = Math.max(least.height, Math.min(from.height - dy, from.y + from.height));
          next.y = from.y + from.height - next.height;
        }
        placed.set(next);
      },
    }).panHandlers;
  };
  const edges = EDGES.map((edge) => ({ ...edge, handle: drag(edge) }));
  const frame: WindowFrame = {
    handle: drag(),
    maximized: () => maximized(),
    maximize: () => maximized.set(!maximized()),
  };
  const preview = () => PREVIEWS[props.app.slug];

  return (
    <Sky stage={stage} testID="stage">
      <HeadBox
        title={props.app.name}
        tagline={stage().width < 640 ? (props.app.page.phoneTagline ?? props.app.page.tagline) : props.app.page.tagline}
        narrow={stage().width < 640}
        fitted
        testID="page-head"
        onLayout={(height) => head.set(height)}
      >
        <BoxActions>
          <If when={props.app.app}>
            {(href) => (
              <>
                <If when={installFor(props.app.page.installs)} else={<BoxAction main first label="Download now" href={href()} testID="page-get" />}>
                  {(install) => (
                    <BoxAction
                      main
                      first
                      label="Download for"
                      after={install().mark ?? SYSTEMS[install().system].mark}
                      accessibilityLabel={`Download for ${SYSTEMS[install().system].name}`}
                      href={install().href}
                      testID="page-get"
                    />
                  )}
                </If>
                <BoxMenu
                  label="Other downloads"
                  testID="page-installs"
                  items={props.app.page.installs.map((each) => ({ ...each, mark: each.mark ?? SYSTEMS[each.system].mark }))}
                />
              </>
            )}
          </If>
          <If when={props.app.github}>
            {(href) => (
              <BoxAction
                mark="github"
                // A small phone's row has room for the name alone.
                label={stage().width < 400 ? "GitHub" : "View on GitHub"}
                href={href()}
                testID="page-github"
                first={!props.app.app}
              />
            )}
          </If>
          {/* A phone's row keeps to getting the app. */}
          <If when={stage().width >= 640 ? props.onTour : undefined}>
            {(tour) => <BoxAction mark="play" label="View how it works" onPress={() => tour()()} testID="page-tour" />}
          </If>
        </BoxActions>
      </HeadBox>
      <If when={preview() && stage().width > 0 && head() > 0}>
        <View
          testID="window"
          class="absolute border border-border bg-background"
          style={{
            left: rect().x,
            top: rect().y,
            width: rect().width / scale(),
            height: rect().height / scale(),
            boxShadow: maximized() ? "none" : SHADOW,
            transform: scale() === 1 ? "none" : `scale(${scale()})`,
            transformOrigin: "top left",
          }}
        >
          {preview().window(frame)}
          <If when={!maximized()}>
            <Each of={edges} key={(edge) => edge.id}>
              {(edge) => (
                <View testID={`window-${edge().id}`} class={`absolute ${edge().class}`} style={{ cursor: edge().cursor }} {...edge().handle} />
              )}
            </Each>
          </If>
        </View>
      </If>
    </Sky>
  );
}

/** Where the preview's window starts out on a stage `stage` large, under a
 * head `head` tall: centered under the head, as large as the room there lets
 * it be. */
function homeOf(stage: Size, head: number): Rect {
  const wide = Math.max(LEAST.width, Math.min(stage.width - 2 * MARGIN, MOST.width));
  return {
    x: Math.max(MARGIN, (stage.width - wide) / 2),
    y: head,
    width: wide,
    height: Math.max(LEAST.height, Math.min(stage.height - head - MARGIN, MOST.height)),
  };
}

/** Where the window is on a stage `stage` large, under a head `head` tall,
 * and the scale it is drawn at: where the first tab's starts out, at its
 * size, on a stage with room for it. On a stage too narrow for the app's
 * window (a phone's) it is laid out in a desktop's room and scaled down to
 * fit across; on one too short (`SHORT`) it is drawn a quarter smaller. Its
 * parts are measured unscaled, so the tour's script goes where it would. */
function fittedOf(stage: Size, head: number): Rect & { scale: number } {
  const across = stage.width - 2 * MARGIN;
  const room = stage.height - head - MARGIN;
  if (across < LEAST.width) {
    const scale = Math.max(0.1, across / FITTED.width);
    return {
      x: MARGIN,
      y: head,
      width: FITTED.width,
      height: Math.max(LEAST.height, Math.min(room / scale, FITTED.height)),
      scale,
    };
  }
  if (room >= SHORT.room) return { ...homeOf(stage, head), scale: 1 };
  // A short stage (a laptop's screen at its default zoom) shows the window
  // a quarter smaller, laid out in the room that leaves it: as tall as a
  // desktop's, and narrower for it.
  const scale = Math.max(SHORT.least, Math.min(SHORT.scale, room / SHORT.height));
  const width = Math.max(LEAST.width, Math.min(across / scale, MOST.width));
  return {
    x: (stage.width - width * scale) / 2,
    y: head,
    width,
    height: Math.max(LEAST.height, Math.min(room / scale, MOST.height)),
    scale,
  };
}

/** The field's sky, the ground of the tabs of an app's page that show the
 * app: what is on it lays itself over it, and `stage` follows its size. */
function Sky(props: { stage: Signal<Size>; testID: string; children: JSX.Element }) {
  return (
    <Shader
      source={SKY}
      paused
      uniforms={{ ink: [token("background"), token("border"), token("text-faint")], cell: DOT }}
      onLayout={({ bounds }) => {
        const now = props.stage();
        if (bounds.size.width !== now.width || bounds.size.height !== now.height) props.stage.set(bounds.size);
      }}
      testID={props.testID}
      class="min-h-0 flex-1 overflow-hidden bg-background"
    >
      {props.children}
    </Shader>
  );
}

// ── The tour ────────────────────────────────────────────────────────────

/** How long the head's line takes to fade out, before it says the next step. */
const HUSH = 300;

/** "How it works", for an app with a tour: a head like the first tab's,
 * asking what the tour answers, over a line that says what the step on
 * shows; under it the app's window, where the first tab's starts out,
 * playing the steps in turn and then the first again. The visitor watches
 * it: it takes no presses and stays put. */
function Walkthrough(props: { tour: Tour }) {
  const stage = signal<Size>({ width: 0, height: 0 });
  const head = signal(0);
  // The step the window plays, and the one the head says: the head changes
  // while its line is faded out.
  const step = signal(0);
  const said = signal(0);
  const hushed = signal(false);
  let telling: number | undefined;
  const show = (index: number) => {
    step.set(index);
    hushed.set(true);
    clearTimeout(telling);
    telling = setTimeout(() => {
      said.set(index);
      hushed.set(false);
    }, HUSH);
  };
  effect(() => () => clearTimeout(telling));
  const rect = () => fittedOf(stage(), head());
  const narrow = () => stage().width < 640;
  return (
    <Sky stage={stage} testID="tour">
      <HeadBox title="How do I use this thing?" narrow={narrow()} testID="tour-head" onLayout={(height) => head.set(height)}>
        <BoxLine lines={props.tour.steps.map((each) => each.text)} shown={said()} hushed={hushed()} narrow={narrow()} testID="tour-line" />
      </HeadBox>
      <If when={stage().width > 0 && head() > 0}>
        <View
          testID="tour-window"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          class="absolute border border-border bg-background"
          style={{
            left: rect().x,
            top: rect().y,
            width: rect().width,
            height: rect().height,
            boxShadow: SHADOW,
            pointerEvents: "none",
            transform: rect().scale === 1 ? "none" : `scale(${rect().scale})`,
            transformOrigin: "top left",
          }}
        >
          {props.tour.window({ step: () => step(), onDone: () => show((step() + 1) % props.tour.steps.length) })}
        </View>
      </If>
    </Sky>
  );
}
