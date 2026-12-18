// What the 618git's preview knows and does: the changes of the repository
// it has open (`repos.ts`), staged and committed; its history, its branches
// and how they stand against a remote that is not there; and the other
// repositories, each kept as it was left. It stands in for the app's own
// store, so the preview's controls have something to act on; no Git runs
// and nothing here is saved.

import { batch, computed, signal } from "nsh";
import { type Commit, type FileChange, REMOTE, type Repository } from "./repo";
import { REPOSITORIES } from "./repos";

/** The sidebar's tabs. */
export type Tab = "changes" | "history" | "stashes";

/** A file that differs from the last commit, and whether it is staged. */
export interface Change extends FileChange {
  staged: boolean;
}

/** A branch: the commit it is at, how many of its commits its remote lacks,
 * and whether the remote has it at all. */
interface Head {
  tip: string;
  ahead: number;
  published: boolean;
}

/** What is a repository's own of what the window shows: its changes and
 * the one whose diff shows, the commit being written, the commit the
 * History tab has open and the file of it whose diff shows, the history's
 * search, the branch checked out, the commits made here (the newest first)
 * and every branch. */
interface Desk {
  changes: Change[];
  selected: string | null;
  summary: string;
  description: string;
  opened: string | null;
  openedFile: string | null;
  sought: string;
  branch: string;
  made: Commit[];
  heads: Record<string, Head>;
}

/** `repo` as it is at first. */
const fresh = (repo: Repository): Desk => ({
  changes: repo.working.map((file) => ({ ...file, staged: false })),
  selected: repo.first,
  summary: "",
  description: "",
  opened: null,
  openedFile: null,
  sought: "",
  branch: repo.branches[0].name,
  made: [],
  heads: Object.fromEntries(
    repo.branches.map((each) => [each.name, { tip: each.tip, ahead: each.ahead ?? 0, published: each.published ?? true }]),
  ),
});

const FIRST = fresh(REPOSITORIES[0]);

// ── What the window shows ───────────────────────────────────────────────

export const tab = signal<Tab>("changes");
/** The repository open. */
export const repository = signal(REPOSITORIES[0]);
export const changes = signal(FIRST.changes);
/** The changed file whose diff shows, by path. */
export const selected = signal(FIRST.selected);
export const summary = signal(FIRST.summary);
export const description = signal(FIRST.description);
/** The commit the History tab has open, by id, and the file of it whose
 * diff shows. */
export const opened = signal(FIRST.opened);
export const openedFile = signal(FIRST.openedFile);
/** What the history's search holds. */
export const sought = signal(FIRST.sought);
/** The branch checked out. */
export const branch = signal(FIRST.branch);
/** What is running, as the app says it, and how the last thing done went. */
export const busy = signal<string | null>(null);
export const said = signal<string | null>(null);

/** The commits made here, the newest first, and every branch. */
const made = signal(FIRST.made);
const heads = signal(FIRST.heads);

/** The repositories not open, each as it was left, by name. */
const left = new Map<string, Desk>();

/** Shows `desk`, a repository's own of what the window shows. */
function lay(desk: Desk) {
  changes.set(desk.changes);
  selected.set(desk.selected);
  summary.set(desk.summary);
  description.set(desk.description);
  opened.set(desk.opened);
  openedFile.set(desk.openedFile);
  sought.set(desk.sought);
  heads.set(desk.heads);
  branch.set(desk.branch);
  made.set(desk.made);
}

/** Opens the repository `name` as it was left, and keeps the one open as it
 * is for when it is opened again. What was running is given up. */
export function openRepository(name: string) {
  const next = REPOSITORIES.find((each) => each.name === name);
  if (!next || next === repository()) return;
  clearTimeout(waiting);
  left.set(repository().name, {
    changes: changes(),
    selected: selected(),
    summary: summary(),
    description: description(),
    opened: opened(),
    openedFile: openedFile(),
    sought: sought(),
    branch: branch(),
    made: made(),
    heads: heads(),
  });
  batch(() => {
    busy.set(null);
    said.set(null);
    repository.set(next);
    lay(left.get(name) ?? fresh(next));
  });
}

const everyCommit = computed(() => [...made(), ...repository().commits]);
/** The branch checked out; the first there is, between a repository's
 * branches being laid out and the one of them checked out. */
const head = () => heads()[branch()] ?? Object.values(heads())[0];

/** The commits behind `tip`, the newest first. */
function behind(tip: string): Commit[] {
  const reached = new Set<string>();
  const next = [tip];
  const byId = new Map(everyCommit().map((commit) => [commit.id, commit]));
  for (let id = next.pop(); id !== undefined; id = next.pop()) {
    const commit = byId.get(id);
    if (!commit || reached.has(id)) continue;
    reached.add(id);
    next.push(...commit.parents);
  }
  return everyCommit().filter((commit) => reached.has(commit.id));
}

/** The history of what is checked out. */
export const history = computed(() => behind(head().tip));

/** The last commit: the one the next goes on. */
export const last = () => history()[0];

/** The commit the History tab has open. */
export const openedCommit = () => history().find((commit) => commit.id === opened());

/** The branches, in their order, each with when it last moved. */
export const branches = computed(() =>
  Object.entries(heads()).map(([name, at]) => ({ name, moved: everyCommit().find((commit) => commit.id === at.tip)?.time ?? 0 })),
);

/** The branches and tags on `commit`: the local branches at it, then where
 * the remote has each, then its tags. */
export function refsOf(commit: Commit): string[] {
  const local: string[] = [];
  const remote: string[] = [];
  for (const [name, at] of Object.entries(heads())) {
    if (at.tip === commit.id) local.push(name);
    if (at.published && firstParents(at.tip)[at.ahead] === commit.id) remote.push(`${REMOTE}/${name}`);
  }
  return [...local, ...remote, ...(commit.tags ?? [])];
}

/** The commits from `tip` back along each one's first parent, by id. */
function firstParents(tip: string): string[] {
  const byId = new Map(everyCommit().map((commit) => [commit.id, commit]));
  const line: string[] = [];
  for (let commit = byId.get(tip); commit; commit = byId.get(commit.parents[0] ?? "")) line.push(commit.id);
  return line;
}

// ── The history's search and its graph ──────────────────────────────────

/** The history as its search narrows it: the words in a commit's summary,
 * and the terms `author:` and `path:`. */
export const listed = computed(() => {
  const words = sought().toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return history();
  return history().filter((commit) =>
    words.every((word) => {
      if (word.startsWith("path:")) return commit.files.some((file) => file.path.toLowerCase().includes(word.slice(5)));
      // Every commit here is one author's; the other terms narrow nothing.
      if (/^(author|after|before|branch):/.test(word)) return true;
      return commit.summary.toLowerCase().includes(word);
    }),
  );
});

/** A commit's line of the graph: the lane its node is in, the lanes with a
 * line down to its middle and from there on, and those that join its node
 * across. */
export interface GraphRow {
  lane: number;
  above: number[];
  below: number[];
  joins: number[];
}

/** The graph of `commits`, the newest first, a row each: a commit takes the
 * lane that was waiting for it, or the first free; its first parent keeps
 * the lane, and a merge's other parent gets one beside it. */
export function graphOf(commits: readonly Commit[]): GraphRow[] {
  // The commit each lane is waiting for.
  const lanes: (string | null)[] = [];
  const taken = () => lanes.flatMap((id, lane) => (id === null ? [] : [lane]));
  const free = () => {
    const at = lanes.indexOf(null);
    return at < 0 ? lanes.length : at;
  };
  return commits.map((commit) => {
    const above = taken();
    const waiting = lanes.indexOf(commit.id);
    const lane = waiting < 0 ? free() : waiting;
    const joins: number[] = [];
    // The other lanes that were waiting for it end at it.
    lanes.forEach((id, other) => {
      if (id !== commit.id || other === lane) return;
      joins.push(other);
      lanes[other] = null;
    });
    lanes[lane] = commit.parents[0] ?? null;
    for (const parent of commit.parents.slice(1)) {
      const held = lanes.indexOf(parent);
      const to = held < 0 ? free() : held;
      lanes[to] = parent;
      joins.push(to);
    }
    return { lane, above, below: taken(), joins };
  });
}

/** The graph beside the history, and how many lanes it takes. None while a
 * search narrows the list: its commits no longer follow one another. */
export const graph = computed(() => (listed() === history() ? graphOf(history()) : []));
export const lanesWide = computed(() => graph().reduce((most, row) => Math.max(most, ...[row.lane, ...row.above, ...row.below].map((lane) => lane + 1)), 0));

// ── Staging and committing ──────────────────────────────────────────────

export const stagedCount = () => changes().filter((change) => change.staged).length;

/** A commit takes a summary and something staged. */
export const canCommit = () => summary().trim() !== "" && stagedCount() > 0;

export function show(to: Tab) {
  tab.set(to);
}

export function select(path: string) {
  selected.set(path);
}

export function toggleStaged(path: string) {
  changes.set(changes().map((change) => (change.path === path ? { ...change, staged: !change.staged } : change)));
}

/** Stages every change, or unstages them when all are staged. */
export function toggleAllStaged() {
  const all = stagedCount() === changes().length;
  changes.set(changes().map((change) => ({ ...change, staged: !all })));
}

/** An id for the next commit made here: none is hashed, so it is made up. */
function nextId(): string {
  return ((0x9e3779b1 * (made().length + 618 + repository().name.length)) >>> 0).toString(16).padStart(8, "0").slice(0, 7);
}

/** Commits what is staged to the branch checked out, which is then ahead of
 * its remote by one more. */
export function commit() {
  if (!canCommit()) return;
  const id = nextId();
  const files = changes()
    .filter((change) => change.staged)
    .map(({ staged: _, ...file }) => file);
  const left = changes().filter((change) => !change.staged);
  batch(() => {
    made.set([
      { id, summary: summary().trim(), body: description().trim() || undefined, parents: [head().tip], time: Date.now(), files },
      ...made(),
    ]);
    heads.set({ ...heads(), [branch()]: { ...head(), tip: id, ahead: head().ahead + 1 } });
    changes.set(left);
    if (!left.some((change) => change.path === selected())) selected.set(left[0]?.path ?? null);
    summary.set("");
    description.set("");
  });
}

export function openCommit(id: string) {
  batch(() => {
    opened.set(id);
    openedFile.set(history().find((commit) => commit.id === id)?.files[0]?.path ?? null);
  });
}

export function openFile(path: string) {
  openedFile.set(path);
}

// ── Branches and the remote ─────────────────────────────────────────────

/** Checks `name` out. What is not committed goes along, as Git has it where
 * nothing is in the way. */
export function switchTo(name: string) {
  if (!(name in heads())) return;
  batch(() => {
    branch.set(name);
    opened.set(null);
    openedFile.set(null);
  });
}

/** Whether `name` can be a new branch's: something, with no space in it,
 * that no branch is called yet. */
export const canCreate = (name: string) => /^\S+$/.test(name) && !(name in heads());

/** Makes the branch `name` at what is checked out, and checks it out. The
 * remote has none of it yet. */
export function createBranch(name: string) {
  if (!canCreate(name)) return;
  batch(() => {
    heads.set({ ...heads(), [name]: { tip: head().tip, ahead: 0, published: false } });
    branch.set(name);
  });
}

/** The one step that brings the branch and its remote closer, and how many
 * commits it moves. */
export function sync(): { step: "publish" | "push" | "fetch"; count: number } {
  if (!head().published) return { step: "publish", count: 0 };
  return head().ahead > 0 ? { step: "push", count: head().ahead } : { step: "fetch", count: 0 };
}

/** How long the remote takes, and how long what went well stays said. */
const REMOTE_TAKES = 900;
const SAID_FOR = 3000;
let waiting: ReturnType<typeof setTimeout> | undefined;

/** Takes the sync's step: there is no remote, so it only takes a while. */
export function runSync() {
  if (busy() !== null) return;
  const { step } = sync();
  const on = branch();
  clearTimeout(waiting);
  said.set(null);
  busy.set(step === "fetch" ? "Fetching…" : step === "push" ? "Pushing…" : "Publishing the branch…");
  waiting = setTimeout(() => {
    batch(() => {
      busy.set(null);
      if (step !== "fetch") heads.set({ ...heads(), [on]: { ...heads()[on], ahead: 0, published: true } });
      said.set(step === "fetch" ? "Fetched." : step === "push" ? "Pushed." : `Published ${on} to ${REMOTE}.`);
    });
    waiting = setTimeout(() => said.set(null), SAID_FOR);
  }, REMOTE_TAKES);
}

/** Every repository as it was at first, and the first of them open. */
export function resetRepository() {
  clearTimeout(waiting);
  left.clear();
  batch(() => {
    tab.set("changes");
    busy.set(null);
    said.set(null);
    repository.set(REPOSITORIES[0]);
    lay(fresh(REPOSITORIES[0]));
  });
}

// ── How figures read ────────────────────────────────────────────────────

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;
const MONTH = 30 * DAY;
const YEAR = 365 * DAY;

/** How old what was made at `time` is, in the largest unit that fits (`5m`,
 * `3d`): `now` within the minute. */
export function age(time: number): string {
  const passed = Math.max(0, Math.floor((Date.now() - time) / 1000));
  if (passed < MINUTE) return "now";
  if (passed < HOUR) return `${Math.floor(passed / MINUTE)}m`;
  if (passed < DAY) return `${Math.floor(passed / HOUR)}h`;
  if (passed < WEEK) return `${Math.floor(passed / DAY)}d`;
  if (passed < MONTH) return `${Math.floor(passed / WEEK)}w`;
  if (passed < YEAR) return `${Math.floor(passed / MONTH)}mo`;
  return `${Math.floor(passed / YEAR)}y`;
}

/** How long ago `time` was (`5m ago`, `3d ago`). */
export function ago(time: number): string {
  const old = age(time);
  return old === "now" ? "just now" : `${old} ago`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** The day and time of `time`, as a commit's header writes it. */
export function dated(time: number): string {
  const at = new Date(time);
  const two = (part: number) => String(part).padStart(2, "0");
  return `${MONTHS[at.getMonth()]} ${at.getDate()}, ${at.getFullYear()} ${two(at.getHours())}:${two(at.getMinutes())}`;
}

/** `count` of a thing, its name in the singular or with an `s`. */
export function counted(count: number, thing: string): string {
  return count === 1 ? `1 ${thing}` : `${count} ${thing}s`;
}
