// The 618git's window, rebuilt for its page in the hub: the app bar over
// the sidebar and the content, each a region of the window with the
// regions' gap between them, as the app lays them out (its `src/shell`). It
// runs no Git and opens no folder: its repositories are made up
// (`repos.ts`), and what the system does for the app (minimizing and closing
// its window, opening a folder) does nothing here; the window it is shown in
// moves and maximizes it (`WindowFrame`). The preview leaves out what takes
// a repository to be worth showing: blame, stashes, conflicts, and staging
// a hunk or a line apart from its file.

import { type JSX, Scroll, signal, Text, token, View } from "nsh";
import { Button, Input, Menu, MenuItem, Popover } from "nsh/base";
import type { WindowFrame } from "../player/Player";
import { ChromeButton, ChromeGlyph, MENU, MENU_ROW, MenuDivider, MenuRow } from "../player/ui";
import { type Glyph, Icon, Strip, type Tint } from "../ui";
import {
  age,
  ago,
  branch,
  branches,
  busy,
  canCommit,
  canCreate,
  type Change,
  changes,
  commit,
  counted,
  createBranch,
  dated,
  description,
  graph,
  type GraphRow,
  lanesWide,
  last,
  listed,
  openCommit,
  opened,
  openedCommit,
  openedFile,
  openFile,
  openRepository,
  refsOf,
  repository,
  runSync,
  said,
  select,
  selected,
  show,
  sought,
  stagedCount,
  summary,
  switchTo,
  sync,
  type Tab,
  tab,
  toggleAllStaged,
  toggleStaged,
} from "./model";
import { AUTHOR, type Commit, type FileChange, type Kind, type Line, REMOTE } from "./repo";
import { REPOSITORIES } from "./repos";

/** Icons in bars and headers. */
const BAR_ICON = 12;
/** A cell of the app bar: `background` on hover, `border` while pressed. */
const BAR_CELL =
  "group h-full shrink-0 flex-row items-center transition-colors hover:bg-background active:bg-border focus-visible:outline focus-visible:-outline-offset-1 focus-visible:outline-ring";
/** A line of a list, on the `background`: `card` on hover and while it is
 * the one shown, `border` while pressed. */
const LINE_CELL =
  "group transition-colors hover:bg-card active:bg-border focus-visible:outline focus-visible:-outline-offset-1 focus-visible:outline-ring";
/** A field: the cell of its row, with no border of its own. */
const FIELD = "min-w-0 flex-1 px-2.5 text-[11px] text-foreground";
const fieldStyle = () => ({ placeholderColor: token("text-faint"), caretColor: token("primary") });
/** In a window narrower than this a commit's files go above its diff
 * instead of beside it. */
const NARROW_BELOW = 1000;

/** The window's content: the app bar, then the sidebar beside the content. */
export function Git(props: { frame?: WindowFrame }) {
  const width = signal(0);
  return (
    <View
      testID="git"
      class="min-h-0 flex-1 gap-2 bg-background p-2 text-[11px] text-foreground"
      onLayout={({ bounds }) => {
        if (bounds.size.width !== width()) width.set(bounds.size.width);
      }}
    >
      <AppBar frame={props.frame} />
      <View class="min-h-0 flex-1 flex-row gap-2">
        <Sidebar />
        <View testID="git-content" class="h-full min-w-0 flex-1 border border-border bg-background">
          <If when={tab() === "changes"} else={<Opened narrow={width() < NARROW_BELOW} />}>
            <Working />
          </If>
        </View>
      </View>
    </View>
  );
}

// ── The app bar ─────────────────────────────────────────────────────────

/** The window's title bar: the wordmark, the repository, the branch and the
 * sync cell, then what is left of the bar, which drags the window, and the
 * window's buttons. Leading cells own their left edge, and so do trailing
 * ones, so every seam is one line. */
function AppBar(props: { frame?: WindowFrame }) {
  return (
    <View class="h-10 shrink-0 flex-row border border-border bg-card">
      <View class="h-full shrink-0 justify-center px-4" {...props.frame?.handle}>
        <Text class="text-[14px] font-bold text-foreground">618GIT</Text>
      </View>
      <Repository />
      <Branches />
      <SyncCell />
      <View testID="git-title-bar" class="h-full min-w-0 flex-1 border-l border-border" {...props.frame?.handle} />
      <ChromeGlyph icon="settings" size={BAR_ICON} label="Settings" tone="quiet" class="w-10 border-l border-border" />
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

/** A fitted cell that names a thing and opens what lists the others: its
 * icon, the name and `▾`. Muted at rest with the name in the text color,
 * all of it in the accent while `open`. */
function LabelCell(props: { icon: Glyph; name: string; label: string; open: boolean; testID: string }) {
  const rest = (role: string) => (props.open ? "text-primary" : role);
  return (
    <View
      role="button"
      accessibilityLabel={props.label}
      accessibilityState={{ expanded: props.open, hasPopup: true }}
      testID={props.testID}
      class={`${BAR_CELL} gap-2 border-l border-border px-3`}
    >
      <Icon name={props.icon} size={BAR_ICON} tint={props.open ? "primary" : "muted-foreground"} />
      <Text class={`line-clamp-1 max-w-[200px] text-[12px] ${rest("text-foreground")}`}>{props.name}</Text>
      <Text class={`text-[12px] ${rest("text-text-faint")}`}>▾</Text>
    </View>
  );
}

/** The repository's cell and its menu: the repositories opened before, the
 * open one in the accent, each of which opens as it was left; then opening
 * another, which takes a folder there is none of here. */
function Repository() {
  const open = signal(false);
  const name = () => repository().name;
  return (
    <Menu
      offset={1}
      popupClass={MENU}
      onOpenChange={(e) => open.set(e.open)}
      trigger={<LabelCell icon="repository" name={name()} label={`Repository, ${name()}`} open={open()} testID="git-repository" />}
    >
      <Each of={REPOSITORIES} key={(each) => each.name}>
        {(each) => (
          <MenuItem onSelect={() => openRepository(each().name)} testID={`git-open-${each().name}`} class={MENU_ROW}>
            <Text class={`line-clamp-1 text-[11px] ${each().name === name() ? "text-primary" : "text-popover-foreground"}`}>{each().name}</Text>
          </MenuItem>
        )}
      </Each>
      <MenuDivider />
      <MenuRow label="Open repository…" onSelect={() => {}} />
      <MenuRow label="Clone repository…" onSelect={() => {}} />
    </Menu>
  );
}

/** The branch's cell and its panel: the branches to switch between, the one
 * checked out on `card` in the accent, each with when it last moved, over
 * the row that filters them and makes a new one. */
function Branches() {
  const open = signal(false);
  const named = signal("");
  const shown = () => branches().filter((each) => each.name.includes(named().trim()));
  const create = () => {
    if (!canCreate(named().trim())) return;
    createBranch(named().trim());
    named.set("");
    open.set(false);
  };
  return (
    <Popover
      open={open()}
      onOpenChange={(e) => open.set(e.open)}
      placement="bottom"
      align="start"
      offset={1}
      margin={8}
      class="h-full"
      popupClass="w-[340px] border border-border bg-popover"
      trigger={<LabelCell icon="branch" name={branch()} label={`Branch, ${branch()}`} open={open()} testID="git-branch" />}
    >
      <View testID="git-branches">
        <If when={shown().length > 0} else={<Strip>No branch matches.</Strip>}>
          <Each of={shown()} key={(each) => each.name}>
            {(each, index) => (
              <Button
                onPress={() => {
                  switchTo(each().name);
                  open.set(false);
                }}
                selected={each().name === branch()}
                testID={`git-branch-${each().name}`}
                class={`${LINE_CELL} h-[29px] w-full flex-row items-center gap-2 px-2.5 ${index() > 0 ? "border-t border-border" : ""} ${
                  each().name === branch() ? "bg-card" : ""
                }`}
              >
                <Text class={`line-clamp-1 min-w-0 flex-1 text-[11px] ${each().name === branch() ? "text-primary" : "text-foreground"}`}>
                  {each().name}
                </Text>
                <Text class="shrink-0 text-[10px] tabular-nums text-text-faint">{ago(each().moved)}</Text>
              </Button>
            )}
          </Each>
        </If>
        <View class="h-[37px] w-full flex-row border-t border-border bg-background">
          <Input
            value={named()}
            onChange={(e) => named.set(e.value)}
            onSubmit={create}
            placeholder="Filter, or name a new branch"
            accessibilityLabel="Branch name"
            testID="git-branch-name"
            class={`h-full ${FIELD}`}
            style={fieldStyle()}
          />
          <Button
            onPress={create}
            disabled={!canCreate(named().trim())}
            testID="git-branch-create"
            class={`${LINE_CELL} h-full w-[60px] shrink-0 items-center justify-center border-l border-border disabled:opacity-50`}
          >
            <Text class="text-[11px] text-primary">Create</Text>
          </Button>
        </View>
      </View>
    </Popover>
  );
}

/** The sync cell: the one step that brings the branch and its remote
 * closer, with how many commits it moves. A step that has something to move
 * reads in the accent; while it runs, the cell says so and waits. */
function SyncCell() {
  const step = () => sync().step;
  const lit = () => step() !== "fetch";
  const says = () => busy() ?? (step() === "publish" ? "Publish branch" : `${step() === "push" ? "Push" : "Fetch"} ${REMOTE}`);
  const tint = (): Tint => (lit() ? "primary" : "muted-foreground");
  return (
    <Button
      onPress={runSync}
      disabled={busy() !== null}
      testID="git-sync"
      class={`${BAR_CELL} gap-2 border-l border-border px-3 disabled:opacity-50`}
    >
      <Icon name={lit() ? "up" : "refresh"} size={BAR_ICON} tint={tint()} />
      <Text class={`line-clamp-1 text-[12px] ${lit() ? "text-primary" : "text-foreground"}`}>{says()}</Text>
      <If when={sync().count > 0}>
        <Text class="text-[12px] tabular-nums text-primary">{String(sync().count)}</Text>
      </If>
    </Button>
  );
}

// ── The sidebar ─────────────────────────────────────────────────────────

/** The sidebar: three tiles with the window's background between them, the
 * tabs, the list of the one shown, and on the Changes tab the commit form.
 * Atop the list it says what is running and how the last thing done went. */
function Sidebar() {
  return (
    <View testID="git-sidebar" class="h-full w-[340px] shrink-0 gap-2">
      <View role="tablist" class="h-[34px] shrink-0 flex-row border border-border bg-card">
        <SideTab tab="changes" name="Changes" count={changes().length} />
        <SideTab tab="history" name="History" count={0} />
        <SideTab tab="stashes" name="Stashes" count={0} />
        <View class="h-full min-w-0 flex-1" />
        <ChromeGlyph icon="refresh" size={BAR_ICON} label="Read the repository again" tone="quiet" class="w-8 border-l border-border" />
      </View>
      <View class="min-h-0 flex-1 border border-border bg-background">
        <If when={busy()}>{(doing) => <Said tone="warning">{doing()}</Said>}</If>
        <If when={said()}>{(done) => <Said tone="success">{done()}</Said>}</If>
        <If
          when={tab() === "changes"}
          else={
            <If when={tab() === "history"} else={<Strip>No stashes.</Strip>}>
              <History />
            </If>
          }
        >
          <Changes />
        </If>
      </View>
      <If when={tab() === "changes"}>
        <CommitForm />
      </If>
    </View>
  );
}

/** A tab of the sidebar's header, with its right edge: the shown one is on
 * the `background` in the text color, the others stay on `card`, muted.
 * After its name, how many it holds, when it holds any. */
function SideTab(props: { tab: Tab; name: string; count: number }) {
  const shown = () => tab() === props.tab;
  return (
    <Button
      role="tab"
      selected={shown()}
      onPress={() => show(props.tab)}
      accessibilityLabel={props.name}
      testID={`git-tab-${props.tab}`}
      class={`${BAR_CELL} gap-1.5 border-r border-border px-3 ${shown() ? "bg-background" : ""}`}
    >
      <Text class={`text-[11px] ${shown() ? "text-foreground" : "text-muted-foreground group-hover:text-foreground"}`}>{props.name}</Text>
      <If when={props.count > 0}>
        <Text class="text-[11px] tabular-nums text-text-faint">{String(props.count)}</Text>
      </If>
    </Button>
  );
}

/** A strip that says something that matters, on a tint of its color, with
 * the line under it. */
function Said(props: { tone: "warning" | "success"; children: string }) {
  return (
    <View class={`w-full shrink-0 border-b border-border px-2.5 py-[5px] ${props.tone === "warning" ? "bg-warning/10" : "bg-success/10"}`}>
      <Text class={`text-[11px] leading-[1.5] ${props.tone === "warning" ? "text-warning" : "text-success"}`}>{props.children}</Text>
    </View>
  );
}

// ── Changes ─────────────────────────────────────────────────────────────

/** The Changes tab: how many files changed and the cell that stages them
 * all, over the files that differ from the last commit. */
function Changes() {
  const title = () => {
    const changed = counted(changes().length, "changed file");
    return stagedCount() === 0 ? changed : `${changed}, ${stagedCount()} staged`;
  };
  return (
    <View testID="git-changes" class="min-h-0 flex-1">
      <View class="h-[29px] w-full shrink-0 flex-row border-b border-border bg-card">
        <View class="h-full min-w-0 flex-1 justify-center px-2.5">
          <Text class="line-clamp-1 text-[11px] text-muted-foreground">{title()}</Text>
        </View>
        <MarkCell
          checked={changes().length > 0 && stagedCount() === changes().length}
          label="Stage all changes"
          testID="git-stage-all"
          disabled={changes().length === 0}
          onPress={toggleAllStaged}
        />
      </View>
      <Scroll class="min-h-0 flex-1">
        <If when={changes().length > 0} else={<Strip>No local changes.</Strip>}>
          <Each of={changes()} key={(change) => change.path}>
            {(change) => <ChangeLine change={change()} />}
          </Each>
        </If>
      </Scroll>
    </View>
  );
}

/** A changed file's line, with its bottom edge: the file's name and folder,
 * the tag of how it changed, and the mark that stages it. A press shows its
 * diff. */
function ChangeLine(props: { change: Change }) {
  const chosen = () => selected() === props.change.path;
  return (
    <View class={`h-[29px] w-full flex-row border-b border-border ${chosen() ? "bg-card" : ""}`}>
      <Button
        onPress={() => select(props.change.path)}
        selected={chosen()}
        accessibilityLabel={`${props.change.path}, ${props.change.kind}`}
        class={`${LINE_CELL} h-full min-w-0 flex-1 flex-row`}
      >
        <PathCell path={props.change.path} chosen={chosen()} />
        <KindCell kind={props.change.kind} />
      </Button>
      <MarkCell checked={props.change.staged} label={`Stage ${props.change.path}`} onPress={() => toggleStaged(props.change.path)} />
    </View>
  );
}

/** The flexible cell of a file's line: its name, then the folders it is in
 * as a muted note that is cut first. `chosen` puts the name in the accent. */
function PathCell(props: { path: string; chosen: boolean }) {
  const cut = () => props.path.lastIndexOf("/");
  return (
    <View class="h-full min-w-0 flex-1 flex-row items-center gap-2 overflow-hidden px-2.5">
      <Text class={`shrink-0 text-[11px] ${props.chosen ? "text-primary" : "text-foreground"}`}>{props.path.slice(cut() + 1)}</Text>
      <Text class="line-clamp-1 min-w-0 flex-1 text-[10px] text-muted-foreground">{cut() < 0 ? "" : props.path.slice(0, cut())}</Text>
    </View>
  );
}

/** The letter of how a file changed, and the color that says it. */
const KINDS: Record<Kind, { letter: string; color: string }> = {
  added: { letter: "A", color: "text-success" },
  modified: { letter: "M", color: "text-warning" },
  deleted: { letter: "D", color: "text-destructive" },
  renamed: { letter: "R", color: "text-warning" },
};

/** What a file's diff is headed with: its path, after where it was when it
 * was renamed. */
const titleOf = (file: FileChange) => (file.from ? `${file.from} → ${file.path}` : file.path);

/** The tag cell of a file's line: a square cell with its left edge, the
 * letter of how the file changed in the color of it. */
function KindCell(props: { kind: Kind }) {
  return (
    <View class="h-full w-7 shrink-0 items-center justify-center border-l border-border">
      <Text class={`text-[9px] font-semibold tracking-[0.8px] ${KINDS[props.kind].color}`}>{KINDS[props.kind].letter}</Text>
    </View>
  );
}

/** A square trailing cell holding a check mark, with its left edge: the
 * whole cell takes the press. The mark is a box with the faint line around
 * it, filled with the accent under a `✓` when checked. */
function MarkCell(props: { checked: boolean; label: string; testID?: string; disabled?: boolean; onPress: () => void }) {
  return (
    <Button
      role="checkbox"
      accessibilityLabel={props.label}
      accessibilityState={{ checked: props.checked }}
      disabled={props.disabled}
      testID={props.testID}
      onPress={props.onPress}
      class="h-full w-7 shrink-0 items-center justify-center border-l border-border transition-colors hover:bg-popover active:bg-border focus-visible:outline focus-visible:-outline-offset-1 focus-visible:outline-ring disabled:opacity-50"
    >
      <View class={`size-3 items-center justify-center border ${props.checked ? "border-primary bg-primary" : "border-text-faint bg-background"}`}>
        <If when={props.checked}>
          <Text class="text-[9px] leading-[10px] font-bold text-background">✓</Text>
        </If>
      </View>
    </Button>
  );
}

/** The commit form, a tile of its own under the list: the commit the next
 * goes on, the summary, the description, and the row that commits what is
 * staged to the branch. Return in the summary commits too. Each row draws
 * the line above it; the first and the last are `card`, as every bar is. */
function CommitForm() {
  const says = () => {
    if (stagedCount() === 0) return "Stage changes to commit";
    return `Commit ${counted(stagedCount(), "file")} to ${branch()}`;
  };
  return (
    <View testID="git-commit-form" class="w-full shrink-0 border-x border-b border-border bg-background">
      <View testID="git-last-commit" class="h-[29px] w-full flex-row items-center gap-2 border-t border-border bg-card px-2.5">
        <Text class="line-clamp-1 min-w-0 flex-1 text-[11px] text-muted-foreground">{last()?.summary ?? "No commits yet"}</Text>
        <If when={last()}>{(commit) => <Text class="shrink-0 text-[10px] tabular-nums text-text-faint">{ago(commit().time)}</Text>}</If>
      </View>
      <View class="h-[37px] w-full flex-row border-t border-border">
        <Input
          value={summary()}
          onChange={(e) => summary.set(e.value)}
          onSubmit={commit}
          placeholder="Summary (required)"
          accessibilityLabel="Commit summary"
          testID="git-summary"
          class={`h-full ${FIELD}`}
          style={fieldStyle()}
        />
      </View>
      <View class="w-full flex-row border-t border-border">
        <Input
          multiline
          value={description()}
          onChange={(e) => description.set(e.value)}
          placeholder="Description (optional)"
          accessibilityLabel="Commit description"
          testID="git-description"
          class={`max-h-40 min-h-16 py-2 leading-[1.5] ${FIELD}`}
          style={fieldStyle()}
        />
      </View>
      <View class="h-[37px] w-full flex-row border-t border-border bg-card">
        <Button
          onPress={commit}
          disabled={!canCommit()}
          testID="git-commit"
          class="h-full min-w-0 flex-1 items-center justify-center px-2.5 transition-colors hover:bg-popover active:bg-border focus-visible:outline focus-visible:-outline-offset-1 focus-visible:outline-ring disabled:opacity-50"
        >
          <Text class="line-clamp-1 text-[11px] text-primary">{says()}</Text>
        </Button>
      </View>
    </View>
  );
}

// ── History ─────────────────────────────────────────────────────────────

/** A commit's line, the graph's lanes in it and the node on them. */
const COMMIT_LINE = 41;
const LANE = 12;
const LANE_INSET = 5;
const NODE_REACH = 3;
const MIDDLE = (COMMIT_LINE - 1) / 2;
/** The colors of the lanes, the first lane's first, over again past the
 * last. */
const LANE_TINTS: Tint[] = ["primary", "success", "warning", "destructive", "muted-foreground"];

/** The History tab: the commits behind what is checked out, the newest
 * first, a line each beside their graph, under the field that searches
 * them. */
function History() {
  const rows = () => listed().map((each, at) => ({ commit: each, row: graph()[at] }));
  return (
    <View testID="git-history" class="min-h-0 flex-1">
      <View class="h-[37px] w-full shrink-0 flex-row border-b border-border">
        <Input
          value={sought()}
          onChange={(e) => sought.set(e.value)}
          placeholder="Search: text author: after: before: path: branch:"
          accessibilityLabel="Search the history"
          testID="git-history-search"
          class={`h-full ${FIELD}`}
          style={fieldStyle()}
        />
      </View>
      <Scroll class="min-h-0 flex-1">
        <If when={rows().length > 0} else={<Strip>No commit matches.</Strip>}>
          <Each of={rows()} key={(each) => each.commit.id}>
            {(each) => <CommitLine commit={each().commit} row={each().row} />}
          </Each>
        </If>
      </Scroll>
    </View>
  );
}

/** A commit's line: the graph's lanes, then its summary and id over who
 * made it, when, and the branches and tags on it. The opened one is on
 * `card` with its summary in the accent. The line under the text starts
 * after the lanes, which run unbroken from one line to the next. */
function CommitLine(props: { commit: Commit; row?: GraphRow }) {
  const open = () => opened() === props.commit.id;
  return (
    <Button
      onPress={() => openCommit(props.commit.id)}
      selected={open()}
      accessibilityLabel={`Commit ${props.commit.summary}`}
      class={`${LINE_CELL} w-full flex-row ${open() ? "bg-card" : ""}`}
      style={{ height: COMMIT_LINE }}
    >
      <If when={props.row}>{(row) => <Lanes row={row()} />}</If>
      <View class="h-full min-w-0 flex-1 justify-center gap-0.5 border-b border-border px-2.5">
        <View class="w-full flex-row items-center gap-2">
          <Text class={`line-clamp-1 min-w-0 flex-1 text-[12px] font-medium ${open() ? "text-primary" : "text-foreground"}`}>
            {props.commit.summary}
          </Text>
          <Text class="shrink-0 text-[10px] tabular-nums text-text-faint">{props.commit.id}</Text>
        </View>
        <View class="w-full flex-row items-center gap-2">
          <Text class="line-clamp-1 min-w-0 flex-1 text-[10px] text-muted-foreground">{`${AUTHOR.name} · ${ago(props.commit.time)}`}</Text>
          <Text class="line-clamp-1 max-w-[150px] shrink-0 text-[10px] text-text-faint">{refsOf(props.commit).join(", ")}</Text>
        </View>
      </View>
    </Button>
  );
}

/** The lanes of a line of the graph: square nodes on lines of one point,
 * which fork and join at right angles, each lane in its own color. */
function Lanes(props: { row: GraphRow }) {
  const x = (lane: number) => lane * LANE + LANE_INSET;
  const color = (lane: number) => token(LANE_TINTS[lane % LANE_TINTS.length]);
  const node = () => x(props.row.lane);
  return (
    <View class="h-full shrink-0" style={{ width: lanesWide() * LANE }}>
      <Each of={props.row.above}>
        {(lane) => <View class="absolute" style={{ left: x(lane()), top: 0, width: 1, height: MIDDLE + 1, backgroundColor: color(lane()) }} />}
      </Each>
      <Each of={props.row.below}>
        {(lane) => (
          <View class="absolute" style={{ left: x(lane()), top: MIDDLE, width: 1, height: COMMIT_LINE - MIDDLE, backgroundColor: color(lane()) }} />
        )}
      </Each>
      <Each of={props.row.joins}>
        {(lane) => (
          <View
            class="absolute"
            style={{
              left: Math.min(x(lane()), node()),
              top: MIDDLE,
              width: Math.abs(x(lane()) - node()) + 1,
              height: 1,
              backgroundColor: color(lane()),
            }}
          />
        )}
      </Each>
      <View
        class="absolute"
        style={{
          left: node() - NODE_REACH,
          top: MIDDLE - NODE_REACH,
          width: 2 * NODE_REACH + 1,
          height: 2 * NODE_REACH + 1,
          backgroundColor: color(props.row.lane),
        }}
      />
    </View>
  );
}

// ── The content ─────────────────────────────────────────────────────────

/** A region's header: a 32pt row of cells on `card`, and its bottom line.
 * Its title takes the room its trailing cells leave: the lines `lines`
 * adds and takes out, each a figure in its color with its left edge. */
function Header(props: { title: string; lines?: readonly Line[] }) {
  const count = (kind: Line["kind"]) => (props.lines ?? []).filter((line) => line.kind === kind).length;
  return (
    <View class="h-[33px] w-full shrink-0 flex-row border-b border-border bg-card">
      <View class="h-full min-w-0 flex-1 justify-center px-3">
        <Text class="line-clamp-1 text-[11px] text-muted-foreground">{props.title}</Text>
      </View>
      <If when={props.lines}>
        <Figure class="text-success">{`+${count("added")}`}</Figure>
        <Figure class="text-destructive">{`−${count("removed")}`}</Figure>
      </If>
    </View>
  );
}

function Figure(props: { class: string; children: string }) {
  return (
    <View class="h-full shrink-0 justify-center border-l border-border px-2.5">
      <Text class={`text-[11px] tabular-nums ${props.class}`}>{props.children}</Text>
    </View>
  );
}

/** The Changes tab's content: the selected file's path over its diff. */
function Working() {
  const file = () => changes().find((change) => change.path === selected());
  const title = () => {
    const shown = file();
    return shown ? titleOf(shown) : "Changes";
  };
  return (
    <View class="min-h-0 flex-1">
      <Header title={title()} lines={file()?.lines} />
      <If
        when={file()}
        else={
          <Strip>
            {changes().length > 0 ? "Select a changed file to see what changed in it." : `Nothing in ${repository().name} differs from its last commit.`}
          </Strip>
        }
      >
        {(shown) => <Diff lines={shown().lines} />}
      </If>
    </View>
  );
}

/** The History tab's content, and the Stashes tab's: the opened commit,
 * what it says, the files it changed, and the diff of the one picked among
 * them. In a `narrow` window the files go above the diff. */
function Opened(props: { narrow: boolean }) {
  const shown = () => (tab() === "history" ? openedCommit() : undefined);
  const file = () => shown()?.files.find((each) => each.path === openedFile());
  const title = () => {
    const picked = file();
    return picked ? titleOf(picked) : shown() ? "Commit" : tab() === "history" ? "History" : "Stashes";
  };
  return (
    <View class="min-h-0 flex-1">
      <Header title={title()} lines={file()?.lines} />
      <If
        when={shown()}
        else={<Strip>{tab() === "history" ? "Select a commit to see what it changed." : "Select a stash to see what it holds."}</Strip>}
      >
        {(commit) => (
          <>
            <CommitHeader commit={commit()} narrow={props.narrow} />
            <If when={commit().body}>{(body) => <Strip class="border-b border-border">{body()}</Strip>}</If>
            <View class={`min-h-0 flex-1 ${props.narrow ? "" : "flex-row"}`}>
              <Scroll class={props.narrow ? "h-[146px] w-full shrink-0 border-b border-border" : "h-full w-[260px] shrink-0 border-r border-border"}>
                <Each of={commit().files} key={(each) => each.path}>
                  {(each) => <CommitFile file={each()} />}
                </Each>
              </Scroll>
              <View class="min-h-0 min-w-0 flex-1">
                <If when={file()} else={<Strip>This commit changed no files.</Strip>}>
                  {(picked) => <Diff lines={picked().lines} />}
                </If>
              </View>
            </View>
          </>
        )}
      </If>
    </View>
  );
}

/** A small, spaced tag over a figure, or naming what a header is of. */
function Tag(props: { children: string }) {
  return <Text class="line-clamp-1 text-[9px] font-semibold tracking-[0.8px] text-muted-foreground">{props.children}</Text>;
}

/** What a commit is: a tag naming it, its summary, who made it, and its
 * figures, each a tag over its value. A `narrow` one keeps the figures that
 * fit. */
function CommitHeader(props: { commit: Commit; narrow: boolean }) {
  const refs = () => refsOf(props.commit);
  return (
    <View testID="git-commit-header" class="h-[133px] w-full shrink-0 justify-between border-b border-border bg-card px-4 py-3.5">
      <Tag>{props.commit.parents.length > 1 ? "MERGE COMMIT" : "COMMIT"}</Tag>
      <Text class="line-clamp-1 text-[20px] font-semibold text-foreground">{props.commit.summary}</Text>
      <Text class="line-clamp-1 text-[12px] text-muted-foreground">{`${AUTHOR.name} <${AUTHOR.email}>`}</Text>
      <View class="w-full flex-row gap-7 overflow-hidden">
        <Stat name="FILES">{String(props.commit.files.length)}</Stat>
        <Stat name="DATE">{dated(props.commit.time)}</Stat>
        <Stat name="ID">{props.commit.id}</Stat>
        <If when={!props.narrow}>
          <Stat name="AGE">{age(props.commit.time)}</Stat>
          <If when={refs().length > 0}>
            <Stat name="ON">{refs().join(", ")}</Stat>
          </If>
        </If>
      </View>
    </View>
  );
}

function Stat(props: { name: string; children: string }) {
  return (
    <View class="shrink-0 gap-0.5">
      <Tag>{props.name}</Tag>
      <Text class="line-clamp-1 text-[12px] font-medium tabular-nums text-foreground">{props.children}</Text>
    </View>
  );
}

/** A file of the opened commit, a line with its bottom edge: the one whose
 * diff shows is on `card` in the accent. */
function CommitFile(props: { file: FileChange }) {
  const chosen = () => openedFile() === props.file.path;
  return (
    <Button
      onPress={() => openFile(props.file.path)}
      selected={chosen()}
      accessibilityLabel={`${props.file.path}, ${props.file.kind}`}
      class={`${LINE_CELL} h-[29px] w-full flex-row border-b border-border ${chosen() ? "bg-card" : ""}`}
    >
      <PathCell path={props.file.path} chosen={chosen()} />
      <KindCell kind={props.file.kind} />
    </Button>
  );
}

// ── The diff ────────────────────────────────────────────────────────────

/** A row of a diff, and a column of its line numbers, whose width its diff
 * gives it. */
const DIFF_ROW = "h-5 w-full flex-row";
const NUMBER = "h-full shrink-0 border-r border-border px-1.5 text-right text-[10px] leading-5 tabular-nums text-text-faint";
/** A digit of a line number, a little to spare, and the column's inset and
 * line; the fewest digits a column has room for. */
const DIGIT = 6.2;
const NUMBER_INSET = 13;
const LEAST_DIGITS = 3;

/** A diff, as the two sides of a unified diff: every line with its number
 * before the change and after it, added lines on a tint of their color and
 * removed ones on theirs. A hunk's header is a strip across the list. A
 * line is never wrapped. */
function Diff(props: { lines: readonly Line[] }) {
  // A number column is as wide as the diff's largest number needs.
  const numbers = () => {
    const most = Math.max(0, ...props.lines.map((line) => Math.max(line.before ?? 0, line.after ?? 0)));
    return Math.ceil(Math.max(LEAST_DIGITS, String(most).length) * DIGIT) + NUMBER_INSET;
  };
  return (
    <Scroll testID="git-diff" class="min-h-0 flex-1">
      <If when={props.lines.length > 0} else={<Strip>No lines changed.</Strip>}>
        <Each of={props.lines}>{(line, index) => <DiffRow line={line()} first={index() === 0} numbers={numbers()} />}</Each>
      </If>
    </Scroll>
  );
}

function DiffRow(props: { line: Line; first: boolean; numbers: number }): JSX.Element {
  const kind = () => props.line.kind;
  return (
    <If
      when={kind() !== "hunk"}
      else={
        <View class={`${DIFF_ROW} items-center border-b border-border bg-card px-2.5 ${props.first ? "" : "border-t"}`}>
          <Text class="line-clamp-1 text-[10px] text-muted-foreground">{props.line.text}</Text>
        </View>
      }
    >
      <View class={`${DIFF_ROW} ${kind() === "added" ? "bg-success/10" : kind() === "removed" ? "bg-destructive/10" : ""}`}>
        <Text class={NUMBER} style={{ width: props.numbers }}>
          {String(props.line.before ?? "")}
        </Text>
        <Text class={NUMBER} style={{ width: props.numbers }}>
          {String(props.line.after ?? "")}
        </Text>
        <Text class={`h-full w-[18px] shrink-0 text-center text-[11px] leading-5 ${kind() === "removed" ? "text-destructive" : "text-success"}`}>
          {kind() === "added" ? "+" : kind() === "removed" ? "−" : ""}
        </Text>
        <Text class="line-clamp-1 min-w-0 flex-1 pr-2.5 text-[11px] leading-5 text-foreground">{props.line.text}</Text>
      </View>
    </If>
  );
}
