// What the 618wow's preview knows and does: the addons of the install it
// has open (`installs.ts`), updated one by one or all at once, removed,
// checked again and sorted; and the other installs, each kept as it was
// left. It stands in for the app's own store, so the preview's controls
// have something to act on; no site is asked and nothing is saved.

import { batch, computed, signal } from "nsh";
import { type Addon, type Channel, INSTALLS, type Install, keyOf } from "./installs";

/** The addon region's tabs. */
export type Tab = "installed" | "updates";

/** The columns the list sorts by. */
export type SortBy = "name" | "installed" | "latest" | "source";

/** How the list is sorted: by a column, and which way. */
export interface Sort {
  by: SortBy;
  descending: boolean;
}

/** What the app has to say, and how: something done, or something that
 * failed. */
export interface Said {
  text: string;
  voice: "passed" | "failed";
}

/** How an addon stands against its site, as its row's LATEST reads. */
export type Check = { kind: "update"; version: string } | { kind: "current"; version: string } | { kind: "ignored" } | { kind: "unavailable" };

/** What is an install's own of what the window shows: its addons as they
 * are now, the one selected, the tab shown, how the list is sorted, and
 * the addon asked about being removed. */
interface Desk {
  addons: Addon[];
  selected: string | null;
  tab: Tab;
  sort: Sort;
  removing: string | null;
}

/** `install` as it is at first: its first addon with an update selected. */
const fresh = (install: Install): Desk => ({
  addons: install.addons,
  selected: install.addons.find((addon) => checkOf(addon).kind === "update")?.id ?? install.addons[0]?.id ?? null,
  tab: "installed",
  sort: { by: "name", descending: false },
  removing: null,
});

/** How `addon` stands against its site. */
export function checkOf(addon: Addon): Check {
  if (addon.ignored) return { kind: "ignored" };
  if (!addon.source) return { kind: "unavailable" };
  if (addon.latest && addon.latest !== addon.version) return { kind: "update", version: addon.latest };
  return { kind: "current", version: addon.latest ?? addon.version };
}

const FIRST = fresh(INSTALLS[0]);

// ── What the window shows ───────────────────────────────────────────────

/** The install open. */
export const install = signal(INSTALLS[0]);
export const addons = signal(FIRST.addons);
export const selected = signal(FIRST.selected);
export const tab = signal(FIRST.tab);
export const sort = signal(FIRST.sort);
export const removing = signal(FIRST.removing);
/** What the bar's search holds: it filters both lists. */
export const query = signal("");
/** The addons being updated, by id; whether a check is running; and how
 * the last thing done went. */
export const updating = signal<readonly string[]>([]);
export const checking = signal(false);
export const said = signal<Said | null>(null);

/** The installs not open, each as it was left, by key. */
const left = new Map<string, Desk>();

function lay(desk: Desk) {
  addons.set(desk.addons);
  selected.set(desk.selected);
  tab.set(desk.tab);
  sort.set(desk.sort);
  removing.set(desk.removing);
}

/** Whether the game loads `addon` in the open install's client without
 * asking: one of its interfaces is the client's. */
export const madeFor = (addon: Addon) => addon.interfaces.some((at) => at >= install().interfaces[0] && at <= install().interfaces[1]);

const byName = (a: Addon, b: Addon) => a.name.localeCompare(b.name);

/** What a column sorts an addon by. */
const KEYS: Record<SortBy, (addon: Addon) => string> = {
  name: (addon) => addon.name.toLowerCase(),
  installed: (addon) => addon.version,
  latest: (addon) => {
    const check = checkOf(addon);
    return check.kind === "update" || check.kind === "current" ? `${check.kind === "update" ? 0 : 1}${check.version}` : `2${check.kind}`;
  },
  source: (addon) => addon.source ?? "~",
};

/** The addons the search finds, sorted: those equal by the column keep
 * their names' order. */
const found = computed(() => {
  const sought = query().trim().toLowerCase();
  const { by, descending } = sort();
  const way = descending ? -1 : 1;
  return addons()
    .filter((addon) => addon.name.toLowerCase().includes(sought))
    .sort((a, b) => way * KEYS[by](a).localeCompare(KEYS[by](b), undefined, { numeric: true }) || byName(a, b));
});

/** What each tab lists: every addon found, or those of them with an
 * update. */
export const installed = found;
export const updates = computed(() => found().filter((addon) => checkOf(addon).kind === "update"));

/** The addon selected. */
export const shownAddon = computed(() => addons().find((addon) => addon.id === selected()) ?? null);

/** Whether any addon has an update not already running. */
export const updatable = computed(() => addons().some((addon) => checkOf(addon).kind === "update" && !updating().includes(addon.id)));

export const show = (to: Tab) => tab.set(to);

export function select(id: string) {
  if (selected() !== id) removing.set(null);
  selected.set(id);
}

/** Sorts by `by`; again, the other way. */
export function sortBy(by: SortBy) {
  sort.set(sort().by === by ? { by, descending: !sort().descending } : { by, descending: false });
}

// ── Doing things ────────────────────────────────────────────────────────

/** How long a download takes, one after another's, how long a check takes,
 * and how long what went well stays said. */
const DOWNLOAD_TAKES = 700;
const NEXT_TAKES = 260;
const CHECK_TAKES = 900;
const SAID_FOR = 4000;
const timers = new Set<ReturnType<typeof setTimeout>>();

function later(ms: number, run: () => void) {
  const timer = setTimeout(() => {
    timers.delete(timer);
    run();
  }, ms);
  timers.add(timer);
}

function stop() {
  for (const timer of timers) clearTimeout(timer);
  timers.clear();
}

/** Says `text`; what went well goes by itself. */
function say(text: string, voice: Said["voice"] = "passed") {
  const now = { text, voice };
  said.set(now);
  if (voice === "passed") later(SAID_FOR, () => said() === now && said.set(null));
}

/** How many have been updated since the last run of updates began. */
let tally = 0;

/** Updates the addons `ids` that have an update, one after another, and
 * says how many were once the last is done. */
function run(ids: string[]) {
  const due = ids.filter((id) => {
    const addon = addons().find((each) => each.id === id);
    return addon && checkOf(addon).kind === "update" && !updating().includes(id);
  });
  if (due.length === 0) return;
  if (updating().length === 0) tally = 0;
  said.set(null);
  updating.set([...updating(), ...due]);
  due.forEach((id, at) =>
    later(DOWNLOAD_TAKES + at * NEXT_TAKES, () =>
      batch(() => {
        addons.set(addons().map((addon) => (addon.id === id && addon.latest ? { ...addon, version: addon.latest } : addon)));
        updating.set(updating().filter((one) => one !== id));
        tally += 1;
        if (updating().length === 0) say(`Updated ${counted(tally, "addon")}.`);
      }),
    ),
  );
}

export const update = (id: string) => run([id]);
export const updateAll = () => run(addons().map((addon) => addon.id));

/** Checks every addon again: there is no site, so it only takes a while,
 * then says so when nothing is left to update. */
export function check() {
  if (checking()) return;
  said.set(null);
  checking.set(true);
  later(CHECK_TAKES, () =>
    batch(() => {
      checking.set(false);
      if (!addons().some((addon) => checkOf(addon).kind === "update")) say("Everything is up to date.");
    }),
  );
}

/** Has the addon `id` follow `channel`, or the default with none. */
export function setChannel(id: string, channel: Channel | undefined) {
  addons.set(addons().map((addon) => (addon.id === id ? { ...addon, channel } : addon)));
}

/** Asks again before removing the addon `id`, in place. */
export const askRemove = (id: string) => removing.set(id);

/** Removes the addon asked about, or keeps it. */
export function answerRemove(yes: boolean) {
  const id = removing();
  removing.set(null);
  if (!yes || !id) return;
  const addon = addons().find((each) => each.id === id);
  if (!addon) return;
  batch(() => {
    addons.set(addons().filter((each) => each.id !== id));
    if (selected() === id) selected.set(null);
    say(`Removed ${addon.name}.`);
  });
}

/** Opens the install `key` as it was left, and keeps the one open as it is
 * for when it is opened again. What was running is given up. */
export function openInstall(key: string) {
  const next = INSTALLS.find((each) => keyOf(each) === key);
  if (!next || next === install()) return;
  stop();
  left.set(keyOf(install()), { addons: addons(), selected: selected(), tab: tab(), sort: sort(), removing: removing() });
  batch(() => {
    updating.set([]);
    checking.set(false);
    said.set(null);
    install.set(next);
    lay(left.get(key) ?? fresh(next));
  });
}

/** Every install as it was at first, and the first of them open. */
export function resetInstalls() {
  stop();
  left.clear();
  batch(() => {
    query.set("");
    updating.set([]);
    checking.set(false);
    said.set(null);
    install.set(INSTALLS[0]);
    lay(fresh(INSTALLS[0]));
  });
}

/** `count` of a thing, its name in the singular or with an `s`. */
export function counted(count: number, thing: string): string {
  return count === 1 ? `1 ${thing}` : `${count} ${thing}s`;
}
