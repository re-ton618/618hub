// The 618wow's window, rebuilt for its page in the hub: the Everything Bar
// over the addons of the install open and the detail of the one selected,
// each a region of the window with the regions' gap between them, as the
// app lays them out (its `src/shell`). It reads no install and asks no
// site: its installs are made up (`installs.ts`), and what the system does
// for the app (minimizing and closing its window, opening a folder or a web
// page) does nothing here; the window it is shown in moves and maximizes it
// (`WindowFrame`). The preview leaves out what takes a real install to be
// worth showing: installing from a link or a zip, exporting, backups and
// Settings.

import { type JSX, Scroll, signal, Text, token, View } from "nsh";
import { Button, Input, Menu, MenuItem } from "nsh/base";
import type { WindowFrame } from "../player/Player";
import { ChromeButton, ChromeGlyph, MENU, MENU_ROW, MenuDivider, MenuRow } from "../player/ui";
import { Icon, Strip } from "../ui";
import { type Addon, CHANNELED, CHANNELS, type Channel, DEFAULT_CHANNEL, folderOf, INSTALLS, keyOf, labelOf, SOURCE_NAMES } from "./installs";
import {
  answerRemove,
  askRemove,
  type Check,
  check,
  checkOf,
  checking,
  install,
  installed,
  madeFor,
  openInstall,
  query,
  removing,
  said,
  select,
  selected,
  setChannel,
  show,
  shownAddon,
  type SortBy,
  sort,
  sortBy,
  type Tab,
  tab,
  updatable,
  update,
  updateAll,
  updates,
  updating,
} from "./model";

/** Icons in bars and headers. */
const BAR_ICON = 12;
/** At this width or narrower the bar goes compact. */
const COMPACT_AT = 960;
/** Below this window width the installed version and the source go. */
const NARROW_BELOW = 1100;
/** A cell of a bar or a header: `background` on hover, `border` while
 * pressed. */
const BAR_CELL =
  "group h-full shrink-0 flex-row items-center transition-colors hover:bg-background active:bg-border focus-visible:outline focus-visible:-outline-offset-1 focus-visible:outline-ring";
/** A flat cell on the `background`: `card` on hover, `border` while
 * pressed, faded while it cannot be pressed. */
const FLAT_CELL =
  "group transition-colors hover:bg-card active:bg-border focus-visible:outline focus-visible:-outline-offset-1 focus-visible:outline-ring disabled:opacity-50";
/** A small, spaced tag: a column's title, or a site's. */
const TAG = "line-clamp-1 font-semibold tracking-[0.8px]";

/** The window's content: the Everything Bar, then the addons beside the
 * detail of the one selected. */
export function Wow(props: { frame?: WindowFrame }) {
  const width = signal(0);
  return (
    <View
      testID="wow"
      class="min-h-0 flex-1 gap-2 bg-background p-2 text-[11px] text-foreground"
      onLayout={({ bounds }) => {
        if (bounds.size.width !== width()) width.set(bounds.size.width);
      }}
    >
      <EverythingBar frame={props.frame} compact={width() <= COMPACT_AT} />
      <View class="min-h-0 flex-1 flex-row gap-2">
        <Addons narrow={width() < NARROW_BELOW} />
        <Detail />
      </View>
    </View>
  );
}

// ── The Everything Bar ──────────────────────────────────────────────────

/** The window's title bar: the wordmark, the install, Export and Add, each
 * owning its right edge; the search in the middle; then checking for
 * updates, Settings and the window's buttons, each owning its left edge.
 * The room either side of the search drags the window. */
function EverythingBar(props: { frame?: WindowFrame; compact: boolean }) {
  const cell = () => `${props.compact ? "w-9" : "w-10"} border-l border-border`;
  return (
    <View testID="wow-bar" class="h-10 shrink-0 flex-row border border-border bg-card">
      <View class="h-full min-w-0 flex-1 flex-row overflow-hidden">
        <View class={`h-full shrink-0 justify-center border-r border-border ${props.compact ? "px-3" : "px-4"}`} {...props.frame?.handle}>
          <Text class={`font-bold text-foreground ${props.compact ? "text-[12px]" : "text-[14px]"}`}>618WOW</Text>
        </View>
        <Installs />
        <ExportMenu />
        <View tooltip={<Hint>Install an addon from a link, or the addons of a list</Hint>} class="h-full shrink-0">
          <LabelCell says="Add" label="Install an addon from a link, or the addons of a list" open={false} testID="wow-add" />
        </View>
        <View testID="wow-title-bar" class="h-full min-w-0 flex-1" {...props.frame?.handle} />
      </View>
      <Search compact={props.compact} />
      <View class="h-full min-w-0 flex-1 flex-row">
        <View class="h-full min-w-0 flex-1" {...props.frame?.handle} />
        <View tooltip={<Hint>Check for updates (F5)</Hint>} class="h-full shrink-0">
          <ChromeButton
            icon="refresh"
            size={BAR_ICON}
            label="Check for updates"
            tone={checking() ? "accent" : "quiet"}
            onPress={check}
            testID="wow-check"
            class={cell()}
          />
        </View>
        <ChromeGlyph icon="settings" size={BAR_ICON} label="Settings" tone="quiet" class={cell()} />
        <ChromeGlyph icon="minimize" size={BAR_ICON} label="Minimize window" tone="warning" class={cell()} />
        <ChromeButton
          icon="maximize"
          size={BAR_ICON}
          label={props.frame?.maximized() ? "Restore window" : "Maximize window"}
          tone="success"
          onPress={() => props.frame?.maximize()}
          class={cell()}
        />
        <ChromeGlyph icon="close" size={BAR_ICON} label="Close window" tone="danger" class={cell()} />
      </View>
    </View>
  );
}

/** A fitted cell of the bar that says `says`, and `▾` after it when it opens
 * a `menu`: in the text color at rest, the accent while `open`. It owns its
 * right edge. */
function LabelCell(props: { says: string; label: string; open: boolean; menu?: boolean; testID: string }) {
  return (
    <View
      role="button"
      accessibilityLabel={props.label}
      accessibilityState={{ expanded: props.open, hasPopup: props.menu }}
      testID={props.testID}
      class={`${BAR_CELL} gap-2 border-r border-border px-3`}
    >
      <Text class={`line-clamp-1 text-[12px] ${props.open ? "text-primary" : "text-foreground"}`}>{props.says}</Text>
      <If when={props.menu}>
        <Text class={`text-[12px] ${props.open ? "text-primary" : "text-text-faint"}`}>▾</Text>
      </If>
    </View>
  );
}

/** The install's cell and its menu: every install found, the one open in
 * the accent, each of which opens as it was left; then adding a folder,
 * which takes a folder there is none of here. */
function Installs() {
  const open = signal(false);
  const flavor = () => install().flavor;
  return (
    <Menu
      offset={1}
      popupClass={MENU}
      onOpenChange={(e) => open.set(e.open)}
      trigger={
        <View tooltip={<Hint>{folderOf(install())}</Hint>} class="h-full shrink-0">
          <LabelCell says={flavor()} label={`Install, ${flavor()}`} open={open()} menu testID="wow-install" />
        </View>
      }
    >
      <Each of={INSTALLS} key={keyOf}>
        {(each) => (
          <MenuItem onSelect={() => openInstall(keyOf(each()))} testID={`wow-open-${slugOf(each().flavor)}`} class={MENU_ROW}>
            <Text class={`line-clamp-1 text-[11px] ${each() === install() ? "text-primary" : "text-popover-foreground"}`}>{labelOf(each())}</Text>
          </MenuItem>
        )}
      </Each>
      <MenuDivider />
      <MenuRow label="Add WoW folder…" onSelect={() => {}} />
    </Menu>
  );
}

/** A flavor as a test id has it. */
const slugOf = (flavor: string) => flavor.toLowerCase().replace(/ /g, "-");

/** Export and its menu: the addon list onto the clipboard or into a file,
 * the addons themselves as a zip, a few of them, and the settings backups.
 * Each takes a file or a panel there is none of here. */
function ExportMenu() {
  const open = signal(false);
  return (
    <Menu
      offset={1}
      popupClass={MENU}
      onOpenChange={(e) => open.set(e.open)}
      trigger={<LabelCell says="Export" label="Export the addon list" open={open()} menu testID="wow-export" />}
    >
      <MenuRow label="Copy addon list" onSelect={() => {}} />
      <MenuRow label="Save addon list…" onSelect={() => {}} />
      <MenuRow label="Save addons as zip…" onSelect={() => {}} />
      <MenuRow label="Choose addons…" onSelect={() => {}} />
      <MenuDivider />
      <MenuRow label="Settings backups…" onSelect={() => {}} />
    </Menu>
  );
}

/** The search: its glass, then the field, which filters both lists as it is
 * typed in. Lighter while it has the focus. */
function Search(props: { compact: boolean }) {
  return (
    <View class={`h-full shrink-0 flex-row border-x border-border focus-within:bg-popover ${props.compact ? "w-[280px]" : "w-[360px]"}`}>
      <View class="h-full w-8 shrink-0 items-center justify-center">
        <Icon name="search" size={BAR_ICON} tint="text-faint" />
      </View>
      <Input
        value={query()}
        onChange={(e) => query.set(e.value)}
        placeholder="Search addons"
        accessibilityLabel="Search addons"
        testID="wow-search"
        class="h-full min-w-0 flex-1 pr-3 text-[12px] text-foreground"
        style={{ placeholderColor: token("text-faint"), caretColor: token("primary") }}
      />
    </View>
  );
}

// ── The addons ──────────────────────────────────────────────────────────

/** The addon region: the tabs and Update all, what the app has to say, the
 * titles of the list's columns, and the list of the tab shown. A `narrow`
 * one leaves out the installed version and the source. */
function Addons(props: { narrow: boolean }) {
  const rows = () => (tab() === "installed" ? installed() : updates());
  const empty = () => (query().trim() !== "" ? "Nothing matches." : tab() === "installed" ? "No addons installed." : "No updates.");
  return (
    <View testID="wow-addons" class="h-full min-w-0 flex-1 border border-border bg-background">
      <View role="tablist" class="h-[33px] w-full shrink-0 flex-row border-b border-border bg-card">
        <AddonTab tab="installed" name="Installed" count={installed().length} />
        <AddonTab tab="updates" name="Updates" count={updates().length} />
        <View class="h-full min-w-0 flex-1" />
        <Button
          onPress={updateAll}
          disabled={!updatable()}
          accessibilityLabel="Update every addon"
          testID="wow-update-all"
          class={`${FLAT_CELL} h-full shrink-0 flex-row items-center border-l border-border px-2.5`}
        >
          <Text class="text-[11px] text-primary">Update all</Text>
        </Button>
      </View>
      <If when={checking()}>
        <View class="w-full shrink-0 flex-row border-b border-border">
          <Voiced voice="waiting">Checking for updates…</Voiced>
        </View>
      </If>
      <If when={said()}>
        {(now) => (
          <View testID="wow-said" class="w-full shrink-0 flex-row border-b border-border">
            <Voiced voice={now().voice}>{now().text}</Voiced>
            <Button
              onPress={() => said.set(null)}
              accessibilityLabel="Dismiss"
              testID="wow-said-dismiss"
              class={`${FLAT_CELL} w-7 shrink-0 items-center justify-center border-l border-border`}
            >
              <Text class="text-[11px] text-muted-foreground group-hover:text-destructive">×</Text>
            </Button>
          </View>
        )}
      </If>
      <Titles narrow={props.narrow} />
      <Scroll testID={`wow-${tab()}-list`} class="min-h-0 flex-1">
        <If when={rows().length > 0} else={<Strip>{empty()}</Strip>}>
          <Each of={rows()} key={(addon) => addon.id}>
            {(addon) => <AddonRow addon={addon()} narrow={props.narrow} />}
          </Each>
        </If>
      </Scroll>
    </View>
  );
}

/** A tab of the header, with its right edge: the shown one joins the body
 * on the `background` in the text color, the other stays on `card`, muted.
 * After its name, how many addons it lists, when it lists any. */
function AddonTab(props: { tab: Tab; name: string; count: number }) {
  const shown = () => tab() === props.tab;
  return (
    <Button
      role="tab"
      selected={shown()}
      onPress={() => show(props.tab)}
      accessibilityLabel={props.name}
      testID={`wow-tab-${props.tab}`}
      class={`${BAR_CELL} gap-1.5 border-r border-border px-3 ${shown() ? "bg-background" : ""}`}
    >
      <Text class={`text-[11px] ${shown() ? "text-foreground" : "text-muted-foreground group-hover:text-foreground"}`}>{props.name}</Text>
      <If when={props.count > 0}>
        <Text class="text-[11px] tabular-nums text-text-faint">{String(props.count)}</Text>
      </If>
    </Button>
  );
}

/** The colors of what a strip says: something waited for, something done,
 * something that failed. */
const VOICES = {
  waiting: { text: "text-warning", tint: "bg-warning/10", edge: "bg-warning" },
  passed: { text: "text-success", tint: "bg-success/10", edge: "bg-success" },
  failed: { text: "text-destructive", tint: "bg-destructive/10", edge: "bg-destructive" },
} as const;

/** A strip that says something that matters: a 3pt edge in its color, a
 * tint of it, and its text in it. */
function Voiced(props: { voice: keyof typeof VOICES; children: string }) {
  const colors = () => VOICES[props.voice];
  return (
    <View class={`min-w-0 flex-1 flex-row ${colors().tint}`}>
      <View class={`w-[3px] shrink-0 ${colors().edge}`} />
      <Text class={`min-w-0 flex-1 px-2.5 py-[5px] text-[11px] leading-[1.5] ${colors().text}`}>{props.children}</Text>
    </View>
  );
}

/** The columns after the name: each version's, the source's and the
 * action's. */
const VERSION = "w-[150px]";
const SOURCE = "w-20";
const ACTION = "w-[60px]";

/** The titles of the list's columns, which sort it: the sorted one in the
 * accent, with its way. */
function Titles(props: { narrow: boolean }) {
  return (
    <View class="h-[29px] w-full shrink-0 flex-row border-b border-border bg-card">
      <Title says="NAME" by="name" label="Sort by name" class="min-w-0 flex-1" />
      <If when={!props.narrow}>
        <Title says="INSTALLED" by="installed" label="Sort by the installed version" class={`${VERSION} border-l border-border`} />
      </If>
      <Title says="LATEST" by="latest" label="Sort by what the site has" class={`${VERSION} border-l border-border`} />
      <If when={!props.narrow}>
        <Title says="SOURCE" by="source" label="Sort by site" class={`${SOURCE} border-l border-border`} />
      </If>
      <View class={`h-full shrink-0 border-l border-border ${ACTION}`} />
    </View>
  );
}

function Title(props: { says: string; by: SortBy; label: string; class: string }) {
  const sorted = () => sort().by === props.by;
  return (
    <Button
      onPress={() => sortBy(props.by)}
      accessibilityLabel={props.label}
      testID={`wow-sort-${props.by}`}
      class={`${BAR_CELL} gap-1 overflow-hidden px-2.5 ${props.class}`}
    >
      <Text class={`${TAG} text-[10px] ${sorted() ? "text-primary" : "text-muted-foreground"}`}>{props.says}</Text>
      <If when={sorted()}>
        <Text class="text-[10px] text-primary">{sort().descending ? "▾" : "▴"}</Text>
      </If>
    </Button>
  );
}

/** How an addon's latest version reads: its text, its color and the reason
 * behind it, said while the pointer is over it. */
function latestOf(check: Check): { says: string; color: string; hint: string } {
  switch (check.kind) {
    case "update":
      return { says: check.version, color: "text-warning", hint: check.version };
    case "current":
      return { says: "Up to date", color: "text-text-faint", hint: check.version };
    case "ignored":
      return { says: "Ignored", color: "text-text-faint", hint: "Ignored: not checked for updates." };
    case "unavailable":
      return { says: "—", color: "text-text-faint", hint: NO_SOURCE };
  }
}

/** Why an addon whose TOC files name no site is not checked. */
const NO_SOURCE = "No known source.";

/** Why the game would not load `addon` in the open install's client: none
 * of its interfaces is the client's. */
const noTocOf = (addon: Addon) => (madeFor(addon) ? null : `No TOC for ${install().flavor}: made for interface ${addon.interfaces.join(", ") || "none"}.`);

/** An addon's row, with its bottom edge: its name, the version installed,
 * the latest, the source, and its update. A press shows its detail; the
 * one shown is on `card`, its name in the accent. */
function AddonRow(props: { addon: Addon; narrow: boolean }) {
  const chosen = () => selected() === props.addon.id;
  const latest = () => latestOf(checkOf(props.addon));
  const noToc = () => noTocOf(props.addon);
  const waiting = () => updating().includes(props.addon.id);
  return (
    <View class={`h-[29px] w-full flex-row border-b border-border ${chosen() ? "bg-card" : ""}`}>
      <Button
        onPress={() => select(props.addon.id)}
        selected={chosen()}
        accessibilityLabel={props.addon.name}
        class={`${FLAT_CELL} h-full min-w-0 flex-1 flex-row`}
      >
        <View
          tooltip={<Hint>{noToc() ? `${props.addon.name}\n${noToc()}` : props.addon.name}</Hint>}
          class="h-full min-w-0 flex-1 flex-row items-center gap-1.5 overflow-hidden px-2.5"
        >
          <Text class={`line-clamp-1 min-w-0 flex-1 text-[11px] ${chosen() ? "text-primary" : "text-foreground"}`}>{props.addon.name}</Text>
          <If when={noToc()}>
            <Text class={`${TAG} shrink-0 text-[9px] text-warning`}>NO TOC</Text>
          </If>
        </View>
        <If when={!props.narrow}>
          <View tooltip={<Hint>{props.addon.version}</Hint>} class={`h-full shrink-0 justify-center overflow-hidden border-l border-border px-2.5 ${VERSION}`}>
            <Text class="line-clamp-1 text-[11px] tabular-nums text-muted-foreground">{props.addon.version}</Text>
          </View>
        </If>
        <View tooltip={<Hint>{latest().hint}</Hint>} class={`h-full shrink-0 justify-center overflow-hidden border-l border-border px-2.5 ${VERSION}`}>
          <Text class={`line-clamp-1 text-[11px] tabular-nums ${latest().color}`}>{latest().says}</Text>
        </View>
        <If when={!props.narrow}>
          <View class={`h-full shrink-0 justify-center overflow-hidden border-l border-border px-2.5 ${SOURCE}`}>
            <Text class={`${TAG} text-[9px] text-muted-foreground`}>{props.addon.source ?? "—"}</Text>
          </View>
        </If>
      </Button>
      <View class={`h-full shrink-0 border-l border-border ${ACTION}`}>
        <If when={waiting() || checkOf(props.addon).kind === "update"}>
          <Button
            onPress={() => update(props.addon.id)}
            disabled={waiting()}
            accessibilityLabel={`Update ${props.addon.name}`}
            testID={`wow-update-${props.addon.id}`}
            class={`${FLAT_CELL} size-full items-center justify-center px-2.5`}
          >
            <Text class={`text-[11px] ${waiting() ? "text-foreground" : "text-primary"}`}>{waiting() ? "…" : "Update"}</Text>
          </Button>
        </If>
      </View>
    </View>
  );
}

// ── The detail ──────────────────────────────────────────────────────────

/** The detail region, 340 wide: the addon selected, what its TOC files and
 * its site say of it, and what can be done with it. */
function Detail() {
  return (
    <View testID="wow-detail" class="h-full w-[340px] shrink-0 border border-border bg-background">
      <View class="h-[33px] w-full shrink-0 justify-center border-b border-border bg-card px-3">
        <Text class="line-clamp-1 text-[11px] text-muted-foreground">{shownAddon()?.name ?? "Details"}</Text>
      </View>
      <If when={shownAddon()} else={<Strip>Select an addon.</Strip>}>
        {(addon) => <About addon={addon()} />}
      </If>
    </View>
  );
}

/** What the region shows of `addon`: its rows of what is known, what its
 * TOC files say of it, why it is not checked, and its newest build's
 * changelog; under them, what can be done with it. */
function About(props: { addon: Addon }) {
  const check = () => checkOf(props.addon);
  const latest = () => latestOf(check());
  const interfaces = () => props.addon.interfaces.join(", ") || "—";
  const changelog = () => {
    const now = check();
    if (!props.addon.changelog || (now.kind !== "update" && now.kind !== "current")) return null;
    // Its first line is the version, which the row above it names.
    const lines = props.addon.changelog.split("\n");
    return { version: now.version, text: (lines[0] === now.version ? lines.slice(1) : lines).join("\n") };
  };
  return (
    <View class="min-h-0 flex-1">
      <View class="min-h-0 flex-1 overflow-hidden">
        <Info name="Version" value={props.addon.version || "—"} first />
        <Info name="Latest" value={latest().says} color={latest().color} hint={latest().hint} />
        <Info name="Source" value={props.addon.source ? SOURCE_NAMES[props.addon.source] : "None"} color="text-muted-foreground" />
        <If when={props.addon.source && CHANNELED.includes(props.addon.source)}>
          <ChannelRow addon={props.addon} />
        </If>
        <Info name="Author" value={props.addon.author || "—"} />
        <Info
          name="Interface"
          value={interfaces()}
          color={madeFor(props.addon) ? "text-muted-foreground" : "text-warning"}
          hint={madeFor(props.addon) ? interfaces() : `${interfaces()}: made for another version of the game.`}
        />
        <Info name="Folders" value={String(props.addon.folders.length)} color="text-muted-foreground" hint={props.addon.folders.join("\n")} />
        <If when={props.addon.notes}>{(notes) => <Strip class="border-t border-border">{notes()}</Strip>}</If>
        <If when={check().kind === "unavailable"}>
          <Strip class="border-t border-border">{NO_SOURCE}</Strip>
        </If>
        <If when={changelog()}>
          {(log) => (
            <View testID="wow-changelog" class="min-h-0 flex-1 border-t border-border">
              <Info name="Changelog" value={log().version} color="text-muted-foreground" first />
              <Scroll class="min-h-0 flex-1 border-t border-border">
                <Strip>{log().text}</Strip>
              </Scroll>
            </View>
          )}
        </If>
      </View>
      <If when={updating().includes(props.addon.id) || check().kind === "update"}>
        <ActionRow>
          <Act
            says={updating().includes(props.addon.id) ? "…" : `Update to ${check().kind === "update" ? (check() as { version: string }).version : ""}`}
            tone="accent"
            disabled={updating().includes(props.addon.id)}
            testID="wow-update"
            onPress={() => update(props.addon.id)}
          />
        </ActionRow>
      </If>
      <If when={props.addon.source}>
        <ActionRow>
          <Act says="Open web page ›" testID="wow-open-page" onPress={() => {}} />
        </ActionRow>
      </If>
      <ActionRow>
        <Act says="Open folder ›" testID="wow-open-folder" onPress={() => {}} />
      </ActionRow>
      <If
        when={removing() === props.addon.id}
        else={
          <ActionRow>
            <Act says="Remove" tone="quiet" label={`Remove ${props.addon.name}`} testID="wow-remove" onPress={() => askRemove(props.addon.id)} />
          </ActionRow>
        }
      >
        <ActionRow testID="wow-confirm-remove">
          <Act says="Cancel" testID="wow-remove-cancel" onPress={() => answerRemove(false)} />
          <View tooltip={<Hint>{`Deletes ${props.addon.name}'s folders. Its settings stay.`}</Hint>} class="h-full min-w-0 flex-1 border-l border-border">
            <Act says={`Remove ${props.addon.name}`} tone="danger" testID="wow-remove-confirm" onPress={() => answerRemove(true)} />
          </View>
        </ActionRow>
      </If>
    </View>
  );
}

/** A row of what is known: `name` in a column of its own, muted, then
 * `value` cut to fit in `color`, the whole of it (`hint`) said while the
 * pointer is over it; or the cell the caller gives it, `children`. A row
 * after the `first` has the line above it. */
function Info(props: { name: string; value?: string; color?: string; hint?: string; first?: boolean; children?: JSX.Element }) {
  const value = () => props.value ?? "";
  return (
    <View class={`w-full shrink-0 flex-row ${props.first ? "h-9" : "h-[37px] border-t border-border"}`}>
      <View class="h-full w-[88px] shrink-0 justify-center px-2.5">
        <Text class="line-clamp-1 text-[11px] text-muted-foreground">{props.name}</Text>
      </View>
      {props.children ?? (
        <View tooltip={<Hint>{props.hint ?? value()}</Hint>} class="h-full min-w-0 flex-1 justify-center border-l border-border px-2.5">
          <Text class={`line-clamp-1 text-[11px] ${props.color ?? "text-foreground"}`}>{value()}</Text>
        </View>
      )}
    </View>
  );
}

/** The addon's channel, for a site that tells betas from releases: the
 * default (named), or one of its own, picked from its menu. */
function ChannelRow(props: { addon: Addon }) {
  const named = (channel: Channel | undefined) => (channel ? CHANNELS[channel] : `Default (${CHANNELS[DEFAULT_CHANNEL]})`);
  const choices: (Channel | undefined)[] = [undefined, ...(Object.keys(CHANNELS) as Channel[])];
  return (
    <Info name="Channel">
      <Menu
        offset={1}
        popupClass={MENU}
        class="h-full min-w-0 flex-1 border-l border-border"
        trigger={
          <View role="button" accessibilityLabel="Channel" testID="wow-channel" class={`${FLAT_CELL} size-full flex-row items-center gap-1.5 px-2.5`}>
            <Text class="line-clamp-1 min-w-0 flex-1 text-[11px] text-foreground">{named(props.addon.channel)}</Text>
            <Text class="text-[11px] text-text-faint">▾</Text>
          </View>
        }
      >
        <Each of={choices}>
          {(channel) => (
            <MenuItem onSelect={() => setChannel(props.addon.id, channel())} testID={`wow-channel-${channel() ?? "default"}`} class={MENU_ROW}>
              <Text class={`line-clamp-1 text-[11px] ${channel() === props.addon.channel ? "text-primary" : "text-popover-foreground"}`}>{named(channel())}</Text>
            </MenuItem>
          )}
        </Each>
      </Menu>
    </Info>
  );
}

/** A full-width row pinned under the rest, with the line above it. */
function ActionRow(props: { testID?: string; children: JSX.Element }) {
  return (
    <View testID={props.testID} class="h-[37px] w-full shrink-0 flex-row border-t border-border">
      {props.children}
    </View>
  );
}

/** The colors of an action's text: an ordinary one, the main one, a remove
 * that turns red on hover, and confirming it. */
const TONES = {
  normal: "text-foreground",
  accent: "text-primary",
  quiet: "text-muted-foreground group-hover:text-destructive",
  danger: "text-destructive",
} as const;

/** An action of the detail: a flat cell that fills its share of its row,
 * its text centered. */
function Act(props: { says: string; tone?: keyof typeof TONES; label?: string; disabled?: boolean; testID: string; onPress: () => void }) {
  return (
    <Button
      onPress={props.onPress}
      disabled={props.disabled}
      accessibilityLabel={props.label ?? props.says}
      testID={props.testID}
      class={`${FLAT_CELL} h-full min-w-0 flex-1 items-center justify-center px-2.5`}
    >
      <Text class={`line-clamp-1 text-[11px] ${TONES[props.tone ?? "normal"]}`}>{props.says}</Text>
    </Button>
  );
}

/** A tooltip's box: what it says in small text on a panel. */
function Hint(props: { children: string }) {
  return (
    <View class="max-w-[420px] border border-border bg-popover px-1.5 py-1">
      <Text class="text-[10px] text-foreground">{props.children}</Text>
    </View>
  );
}
