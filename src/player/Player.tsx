// The 618player's main window, rebuilt for its page in the hub: the top
// bar, the workspace of tab groups and the playback bar, each a region of
// the window with the regions' gap between them, as the app lays them out
// (its `src/app/view`). It plays no sound and reads no folder: its library
// is made up (`model.ts`), and what the system does for the app (minimizing
// and closing its window, adding a folder) does nothing here; the window it
// is shown in moves and maximizes it (`WindowFrame`).

import { effect, Image, type PanResponderInstance, signal, Text, token, View, type ViewRef, type ViewStyle } from "nsh";
import { DockArea, type DockAreaLayout, type DockAreaRef, type DockNode, Input, Menu, Popover, Slider, type SliderValue } from "nsh/base";
import { Icon } from "../ui";
import {
  clock,
  coverOf,
  currentTrack,
  elapse,
  focus,
  KINDS,
  labelOf,
  next,
  playing,
  playPause,
  position,
  previous,
  query,
  repeat,
  seek,
  setVolume,
  shuffled,
  stepRepeat,
  toggleShuffle,
  volume,
} from "./model";
import { Content } from "./tabs";
import { Caption, ChromeButton, ChromeGlyph, ChromeText, MENU, MenuRow, Notice } from "./ui";

/** Icons in bars and headers. */
const BAR_ICON = 12;
/** An icon cell of a bar: `w-10`. The playback bar's artwork fills its
 * height inside its border. */
const ARTWORK = 38;
/** The app is drawn in the system's own font, not the hub's. */
const SYSTEM_FONT = { fontFamily: "system-ui, sans-serif" } as ViewStyle;
/** The share of the room the left group of the first workspace takes. */
export const LEFT_SHARE = 1 / 3;

/** What the window the preview is shown in gives it: the handlers of the
 * drag that moves it, for its title bar's background, and what its maximize
 * button does. */
export interface WindowFrame {
  handle: PanResponderInstance["panHandlers"];
  maximized: () => boolean;
  maximize: () => void;
}

/** What a walk through the player has of it, in the visitor's place: the
 * workspace's layout, which only it changes (nothing the visitor does there
 * does anything), the room the workspace has across, and the workspace's
 * parts, each named to `mark` as it is drawn: `tab:<kind>` (a tab),
 * `panel:<kind>` (the body that shows it) and `add:<kind>` (the + of the
 * group that shows it). */
export interface PlayerGuide {
  layout: () => DockAreaLayout | null;
  onRoom: (width: number) => void;
  mark: (part: string, view: ViewRef) => void;
}

/** The window's content: the top bar, the workspace and the playback bar.
 * The player keeps time while it plays. A `guide` lays its workspace out in
 * place of the visitor. */
export function Player(props: { frame?: WindowFrame; guide?: PlayerGuide }) {
  effect(() => {
    if (!playing()) return;
    let last = performance.now();
    const tick = setInterval(() => {
      const now = performance.now();
      elapse((now - last) / 1000);
      last = now;
    }, 250);
    return () => clearInterval(tick);
  });
  return (
    <View testID="player" class="min-h-0 flex-1 gap-2 bg-background p-2 text-[11px] text-foreground" style={SYSTEM_FONT}>
      <TopBar frame={props.frame} guided={props.guide !== undefined} />
      <Workspace guide={props.guide} />
      <PlaybackBar />
    </View>
  );
}

// ── The top bar ─────────────────────────────────────────────────────────

/** The window's title bar: quick access on the left, the search centered,
 * the window buttons on the right. Its background drags the window. Leading
 * cells own their right edge, the search both, and trailing cells their
 * left, so every seam is one line. */
function TopBar(props: { frame?: WindowFrame; guided?: boolean }) {
  // The bar's background, wherever a cell leaves it bare.
  const bare = (testID?: string) => <View testID={testID} class="h-full min-w-0 flex-1" {...props.frame?.handle} />;
  return (
    <View class="h-10 shrink-0 flex-row border border-border bg-card">
      {/* As wide as the four buttons on the right, so the search is centered. */}
      <View class="h-full w-[160px] shrink-0 flex-row">
        <Menu offset={1} popupClass={MENU} trigger={<ChromeText label="File" class="border-r border-border" />}>
          <MenuRow label="Add Folder to Library…" onSelect={() => {}} />
        </Menu>
        {bare()}
      </View>
      {bare("player-title-bar")}
      <View class="h-full w-[300px] shrink flex-row items-center gap-1.5 border-x border-border px-2.5 focus-within:bg-popover">
        <Icon name="search" size={BAR_ICON} tint="text-faint" />
        <Input
          value={query()}
          onChange={(e) => query.set(e.value)}
          placeholder="Search tracks, artists, albums"
          accessibilityLabel="Search"
          testID="player-search"
          class="min-w-0 flex-1 text-[11px] text-foreground"
          style={{ placeholderColor: token("text-faint"), caretColor: token("primary") }}
        />
      </View>
      {bare()}
      <ChromeButton
        icon="settings"
        size={BAR_ICON}
        label="Player settings"
        tone="quiet"
        onPress={() => {
          if (!props.guided) void openTab("settings");
        }}
        class="w-10 border-l border-border"
      />
      <ChromeGlyph icon="minimize" size={BAR_ICON} label="Minimize" tone="warning" class="w-10 border-l border-border" />
      <ChromeButton
        icon="maximize"
        size={BAR_ICON}
        label={props.frame?.maximized() ? "Restore" : "Maximize"}
        tone="success"
        onPress={() => props.frame?.maximize()}
        class="w-10 border-l border-border"
      />
      <ChromeGlyph icon="close" size={BAR_ICON} label="Close window" tone="danger" class="w-10 border-l border-border" />
    </View>
  );
}

// ── The workspace ───────────────────────────────────────────────────────

/** The first workspace, its left group `left` wide: the Visualizer alone
 * on the left, and the library's tabs and Now Playing on the right. */
const firstWorkspace = (left: number): DockAreaLayout => ({
  center: {
    type: "split",
    axis: "horizontal",
    children: [
      { type: "tabs", panels: ["visualizer"], activeIndex: 0 },
      { type: "tabs", panels: ["library", "playlists", "albums", "now-playing"], activeIndex: 0 },
    ],
    sizes: [left, null],
  },
});

/** How the tab groups are arranged: none until the workspace is laid out,
 * as the first takes its proportions from the room it gets. */
const layout = signal<DockAreaLayout | null>(null);
/** The room the workspace has, across. */
let room = 0;
let area: DockAreaRef | undefined;

/** The first workspace again, in the room there is now. */
export function resetWorkspace() {
  if (room > 0) layout.set(firstWorkspace(Math.round(room * LEFT_SHARE)));
  focus.set("library");
}

/** The tab groups of `node`, in order. */
function groups(node: DockNode): Extract<DockNode, { type: "tabs" }>[] {
  return node.type === "tabs" ? [node] : node.children.flatMap(groups);
}

/** Opens the tab `kind` in the group `beside` is in, leaving another group
 * it was open in; with none named, shows it where it is, or opens it in the
 * first group. */
async function openTab(kind: string, beside?: string) {
  if (!area) return;
  const group = beside ? await area.groupOf(beside) : null;
  const open = groups(layout()?.center ?? { type: "tabs", panels: [] }).some((tabs) => tabs.panels.includes(kind));
  if (group != null) area.movePanel(kind, { group });
  else if (open) area.selectPanel(kind);
  else area.addPanel(kind);
  focus.set(kind);
}

/** The tab groups: one bordered region each, a header of tabs over the body
 * of the one it shows. A tab dragged out of its header shows where it would
 * land: on a header, at that place in it; on the middle of a body, in that
 * group; on a side of one, in a new group that takes that half. A drag in
 * the gap between two groups moves what each takes. Under a `guide`, they
 * are as it lays them out, and stay so. */
function Workspace(props: { guide?: PlayerGuide }) {
  const arrangement = () => (props.guide ? props.guide.layout() : layout());
  return (
    <View
      class="min-h-0 flex-1"
      onLayout={({ bounds }) => {
        if (props.guide) return props.guide.onRoom(bounds.size.width);
        room = bounds.size.width;
        if (!layout() && room > 0) resetWorkspace();
      }}
    >
      <If when={arrangement()}>
        {(arranged) => (
          <DockArea
            ref={(ref) => {
              if (!props.guide) area = ref;
            }}
            layout={arranged()}
            locked={props.guide !== undefined}
            onLayoutChange={({ layout: next }) => {
              if (props.guide) return;
              layout.set(next);
              // The focus stays on a tab that is open: its group's shown one.
              const open = groups(next.center);
              if (!open.some((tabs) => tabs.panels.includes(focus() ?? ""))) {
                const first = open.find((tabs) => tabs.panels.length > 0);
                focus.set(first ? (first.panels[first.activeIndex ?? 0] ?? first.panels[0]) : null);
              }
            }}
            groupClass="m-1 border border-border bg-background"
            tabBarClass="h-[33px] min-w-0 shrink-0 flex-row overflow-hidden border-b border-border bg-card"
            dropIndicatorClass="border border-primary bg-primary/15"
            handleAccessibilityLabel="Resize tab groups"
            renderTab={(tab) => <Tab kind={tab.panel} shown={tab.active} guide={props.guide} />}
            renderToolbar={(tab) => <AddTabMenu beside={tab.panel} guide={props.guide} />}
            renderDragPreview={(tab) => <DragChip label={labelOf(tab.panel)} />}
            renderPanel={(panel) => (
              <View
                ref={(view) => props.guide?.mark(`panel:${panel.id}`, view)}
                class="min-h-0 min-w-0 flex-1 overflow-hidden"
                onMouseUp={() => focus.set(panel.id)}
              >
                <Content kind={panel.id} />
              </View>
            )}
            renderEmpty={() => (
              <View class="m-1 flex-1 border border-border bg-background">
                <View class="h-[33px] min-w-0 shrink-0 flex-row overflow-hidden border-b border-border bg-card">
                  <AddTabMenu guide={props.guide} />
                </View>
                <Notice>No tabs open. Use + to open one.</Notice>
              </View>
            )}
            // Every group keeps half the gap clear around it: at the outside
            // that half is taken back, so the groups end where the bars do.
            class="-m-1 min-h-0 flex-1"
            testID="workspace"
          />
        )}
      </If>
    </View>
  );
}

/** What follows the pointer while a tab is dragged: its label, on a block
 * lined with the accent. */
export function DragChip(props: { label: string }) {
  return (
    <View class="mt-3.5 ml-3.5 h-8 justify-center border border-primary bg-popover px-3">
      <Text class="line-clamp-1 text-[11px] text-popover-foreground">{props.label}</Text>
    </View>
  );
}

/** What a tab shows; it owns its right edge. The one its group shows takes
 * the body's `background`, the rest stay `card`; the focused one is in the
 * text color, the rest muted. */
function Tab(props: { kind: string; shown: boolean; guide?: PlayerGuide }) {
  return (
    <View
      ref={(view) => props.guide?.mark(`tab:${props.kind}`, view)}
      class={`h-8 w-[160px] shrink-0 flex-row gap-1.5 border-r border-border ${props.shown ? "bg-background" : "bg-card"}`}
      onMouseUp={() => focus.set(props.kind)}
    >
      <View class="h-full min-w-0 flex-1 justify-center overflow-hidden pl-3">
        <Text class={`line-clamp-1 text-[11px] ${focus() === props.kind ? "text-foreground" : "text-muted-foreground"}`}>
          {labelOf(props.kind)}
        </Text>
      </View>
      <ChromeButton
        icon="close"
        size={10}
        label="Close tab"
        tone="danger"
        onPress={() => {
          if (!props.guide) area?.removePanel(props.kind);
        }}
        class="w-6"
      />
    </View>
  );
}

/** The + cell, square with its own right edge, and its menu of the tabs to
 * open, hanging from it. They open in the group `beside` is in. */
function AddTabMenu(props: { beside?: string; guide?: PlayerGuide }) {
  return (
    <Menu
      offset={1}
      popupClass={MENU}
      trigger={
        <ChromeGlyph
          icon="add"
          size={BAR_ICON}
          label="Open tab"
          tone="quiet"
          class="h-8 w-[33px] border-r border-border"
          mark={(view) => {
            if (props.beside) props.guide?.mark(`add:${props.beside}`, view);
          }}
        />
      }
    >
      <Each of={KINDS} key={(kind) => kind[0]}>
        {(kind) => (
          <MenuRow
            label={kind()[1]}
            onSelect={() => {
              if (!props.guide) void openTab(kind()[0], props.beside);
            }}
          />
        )}
      </Each>
    </Menu>
  );
}

// ── The playback bar ────────────────────────────────────────────────────

const single = (value: SliderValue) => (typeof value === "number" ? value : value[0]);

/** The bar under the workspace: artwork, the track's name and artist and
 * the transport on the left, the progress in the middle, shuffle, repeat
 * and the volume on the right. The two sides are as wide as each other, so
 * the progress stays centered. */
function PlaybackBar() {
  const side = "h-full w-[279px] shrink-0 flex-row";
  const leading = "w-10 border-r border-border";
  const trailing = "w-10 border-l border-border";
  return (
    <View class="h-10 shrink-0 flex-row border border-border bg-card">
      <View class={side}>
        <View class="h-full w-[39px] shrink-0 border-r border-border bg-background">
          <If when={coverOf(currentTrack()?.album)}>
            {(src) => <Image src={src()} accessibilityLabel="Album artwork" style={{ width: ARTWORK, height: ARTWORK, objectFit: "cover" }} />}
          </If>
        </View>
        <View class="h-full w-[120px] shrink-0 overflow-hidden border-r border-border px-2.5">
          <View class="min-w-0 w-full flex-1 justify-center">
            <Text class="line-clamp-1 text-[12px] font-semibold text-foreground">{currentTrack()?.title ?? ""}</Text>
          </View>
          <View class="min-w-0 w-full flex-1 justify-center">
            <Text class="line-clamp-1 text-[11px] text-muted-foreground">{currentTrack()?.artist ?? ""}</Text>
          </View>
        </View>
        <ChromeButton icon="previous" size={BAR_ICON} label="Previous" tone="quiet" onPress={previous} class={leading} />
        <ChromeButton
          icon={playing() ? "pause" : "play"}
          size={BAR_ICON}
          label={playing() ? "Pause" : "Play"}
          tone="accent"
          onPress={playPause}
          class={leading}
        />
        <ChromeButton icon="next" size={BAR_ICON} label="Next" tone="quiet" onPress={next} class={leading} />
      </View>
      <View class="h-full min-w-0 flex-1 flex-row px-10">
        <View class="h-full min-w-0 flex-1 flex-row border-x border-border">
          <Progress />
        </View>
      </View>
      <View class={`${side} justify-end`}>
        <ChromeButton
          icon="shuffle"
          size={BAR_ICON}
          label={shuffled() ? "Shuffle, on" : "Shuffle, off"}
          tone={shuffled() ? "accent" : "quiet"}
          onPress={toggleShuffle}
          class={trailing}
        />
        <ChromeButton
          icon={repeat() === "one" ? "repeatOne" : "repeat"}
          size={BAR_ICON}
          label={`Repeat, ${repeat()}`}
          tone={repeat() === "off" ? "quiet" : "accent"}
          onPress={stepRepeat}
          class={trailing}
        />
        <Volume />
      </View>
    </View>
  );
}

/** The current track's position, a line the user drags to move it, and its
 * length. The player moves once, when a drag is let go. */
function Progress() {
  // Where a drag is, until it is let go.
  const dragged = signal<number | null>(null);
  const shown = () => dragged() ?? position();
  return (
    <View class="h-full min-w-0 flex-1 flex-row items-center gap-2.5 px-2.5">
      <Caption class="text-[10px] tabular-nums text-muted-foreground">{clock(shown())}</Caption>
      <Slider
        min={0}
        max={Math.max(1, currentTrack()?.seconds ?? 1)}
        step={1}
        value={shown()}
        disabled={!currentTrack()}
        onChange={(e) => dragged.set(single(e.value))}
        onChangeEnd={(e) => {
          seek(single(e.value));
          dragged.set(null);
        }}
        accessibilityLabel="Position"
        class="min-w-0 flex-1"
        trackClass="h-4 justify-center"
        indicatorClass="h-[3px] bg-border"
        rangeClass="bg-primary"
        thumbClass="h-[11px] w-[2px] bg-primary hover:bg-foreground active:bg-foreground disabled:opacity-0"
      />
      <Caption class="text-[10px] tabular-nums text-muted-foreground">{currentTrack() ? clock(currentTrack()?.seconds ?? 0) : "--:--"}</Caption>
    </View>
  );
}

/** How long the slider a scroll brought up stays after the last one, and
 * what a touchpad scrolls for a step of the volume, in points. */
const LINGER = 1200;
const POINTS_PER_STEP = 16;

/** The volume, as a cell of the bar with its left edge, that opens a
 * vertical slider hanging above it. A scroll over the cell or the slider
 * moves the volume a step a notch, up for louder; it brings the slider up
 * to show it, which goes again a moment after the last scroll unless the
 * pointer is on it or the cell was pressed. */
function Volume() {
  const open = signal(false);
  // The slider stays until it is dismissed: a press opened it, not a scroll.
  let held = false;
  let over = false;
  let carried = 0;
  let wait: number | undefined;
  const close = () => {
    open.set(false);
    held = false;
    over = false;
  };
  const linger = () => {
    clearTimeout(wait);
    wait = setTimeout(() => {
      if (open() && !held && !over) close();
    }, LINGER);
  };
  const scrolled = (e: { delta: { x: number; y: number }; deltaMode: "points" | "lines"; modifiers: { control: boolean } }) => {
    if (e.modifiers.control) return;
    const along = Math.abs(e.delta.y) >= Math.abs(e.delta.x) ? e.delta.y : e.delta.x;
    let by = -Math.sign(along);
    if (e.deltaMode === "points") {
      // What is short of a step is carried to the next scroll.
      const total = carried - along;
      by = Math.trunc(total / POINTS_PER_STEP);
      carried = total - by * POINTS_PER_STEP;
    }
    if (by) setVolume(volume() + by);
    if (!open()) {
      held = false;
      open.set(true);
    }
    if (!held) linger();
  };
  return (
    <Popover
      open={open()}
      onOpenChange={(e) => {
        // A press on the cell while a scroll shows the slider keeps it, as
        // a press that opens it does.
        if (e.open || (open() && !held && e.reason === "triggerPress")) {
          open.set(true);
          held = true;
        } else close();
      }}
      placement="top"
      offset={1}
      popupClass="h-[120px] w-10 border border-border bg-popover"
      trigger={
        <View
          role="button"
          accessibilityLabel="Volume"
          testID="player-volume"
          onWheel={scrolled}
          class="group h-full w-10 shrink-0 items-center justify-center gap-0.5 border-l border-border transition-colors hover:bg-background active:bg-border"
        >
          <Caption class="text-[9px] tracking-[0.8px] text-muted-foreground group-hover:text-foreground">VOL</Caption>
          <Text class="line-clamp-1 text-[12px] font-medium tabular-nums text-muted-foreground group-hover:text-foreground">
            {String(volume())}
          </Text>
        </View>
      }
    >
      <View
        class="w-full flex-1 items-center py-3"
        onWheel={scrolled}
        onMouseEnter={() => (over = true)}
        onMouseLeave={() => {
          over = false;
          if (open() && !held) linger();
        }}
      >
        <Slider
          axis="vertical"
          min={0}
          max={100}
          step={1}
          value={volume()}
          onChange={(e) => {
            setVolume(single(e.value));
            // A drag of the slider a scroll brought up keeps it up.
            if (open() && !held) linger();
          }}
          accessibilityLabel="Volume"
          class="w-4 flex-1"
          trackClass="w-4 flex-1 items-center"
          indicatorClass="w-[3px] flex-1 bg-border"
          rangeClass="bg-primary"
          thumbClass="h-[2px] w-4 bg-primary hover:bg-foreground active:bg-foreground"
        />
      </View>
    </Popover>
  );
}
