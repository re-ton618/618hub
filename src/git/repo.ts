// What a repository of the 618git's preview is made of: the changes not
// committed yet, its branches and its history. The preview's repositories
// (`repos.ts`) are the 618 apps' own, as their logs read, cut short. Their
// diffs are written here, not read from the files, and whoever made their
// commits goes by the 618 account.

/** How a file changed. */
export type Kind = "added" | "modified" | "deleted" | "renamed";

/** A line of a diff: a hunk's header, or a line of the file with its number
 * before the change and after it, where it has one. */
export interface Line {
  kind: "hunk" | "same" | "added" | "removed";
  before?: number;
  after?: number;
  text: string;
}

/** A file that changed, and what changed in it. A renamed one says where it
 * was. */
export interface FileChange {
  path: string;
  kind: Kind;
  from?: string;
  lines: Line[];
}

export interface Commit {
  /** Its short id. */
  id: string;
  summary: string;
  /** The rest of its message. */
  body?: string;
  /** The commits it follows, by id: two for a merge, none for the first. */
  parents: string[];
  /** When it was made, in milliseconds. */
  time: number;
  tags?: string[];
  files: FileChange[];
}

/** A repository the preview can open. */
export interface Repository {
  name: string;
  /** What is not committed yet, in the order Git lists it. */
  working: FileChange[];
  /** The changed file whose diff shows at first, by path. */
  first: string;
  /** Its branches, the one checked out first: the commit each is at, how
   * many of its commits the remote lacks (none unless said), and whether
   * the remote has it at all (it does unless said). */
  branches: { name: string; tip: string; ahead?: number; published?: boolean }[];
  /** Its history, the newest first. */
  commits: Commit[];
}

/** Who made every commit of the preview, and who makes the next. */
export const AUTHOR = { name: "re-ton618", email: "re-ton618@users.noreply.github.com" };

/** What every repository's remote is called. */
export const REMOTE = "origin";

/** The lines of a diff written as `git diff` writes it: a hunk's header,
 * then its lines, each after a space, a `+` or a `-`. The numbers are
 * counted on from the header's. A line's spaces are kept as they are, so
 * its indent is neither folded nor a place to wrap at. */
function diff(written: string): Line[] {
  let before = 0;
  let after = 0;
  return written.split("\n").map((raw): Line => {
    const head = /^@@ -(\d+)(?:,\d+)? \+(\d+)/.exec(raw);
    if (head) {
      before = Number(head[1]);
      after = Number(head[2]);
      return { kind: "hunk", text: raw };
    }
    const text = raw.slice(1).replace(/ /g, "\u00a0");
    if (raw.startsWith("+")) return { kind: "added", after: after++, text };
    if (raw.startsWith("-")) return { kind: "removed", before: before++, text };
    return { kind: "same", before: before++, after: after++, text };
  });
}

/** A file that changed, its diff as `git diff` writes it. */
export const file = (path: string, kind: Exclude<Kind, "renamed">, written: string): FileChange => ({ path, kind, lines: diff(written) });

/** A file that was only moved, from `from`. */
export const moved = (from: string, path: string): FileChange => ({ path, kind: "renamed", from, lines: [] });

/** When the preview was loaded: its commits are as old as they say from
 * then, whenever that is. */
const LOADED = Date.now();
export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;
/** The moment `passed` milliseconds before the preview was loaded. */
export const ago = (passed: number) => LOADED - passed;
