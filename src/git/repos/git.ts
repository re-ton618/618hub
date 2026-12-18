// 618git's own repository, as the preview has it: its log, cut short, with
// a side branch merged in so the graph has something to draw, and a theme of
// the hub's own colors on its way in.

import { ago, type Commit, DAY, file, type FileChange, HOUR, MINUTE, type Repository } from "../repo";

/** What is not committed yet: a theme of the hub's own colors, on its way
 * in. In the order Git lists them. */
const WORKING: FileChange[] = [
  file(
    "README.md",
    "modified",
    `@@ -98,7 +98,7 @@ ### Remotes
 
 ### Themes
 
-- 26 bundled, Dark Modern (618player's default) first, switched live from
+- 27 bundled, Dark Modern (618player's default) first, switched live from
   Settings.
 
 ## Install`,
  ),
  file(
    "src/shell/history.rs",
    "modified",
    `@@ -33,9 +33,9 @@ const ACTION_WIDTH: Points = px(60.0);
 /// The graph's lanes: each this wide, its line this thick and this far in
 /// (a whole point, so that the line is sharp).
-const LANE: f32 = 12.0;
+const LANE: f32 = 14.0;
 const LANE_STROKE: f32 = 1.0;
-const LANE_INSET: f32 = 5.0;
+const LANE_INSET: f32 = 6.0;
 /// A node is a square around its lane's line: it reaches this far past the
 /// line on every side.
 const NODE_REACH: f32 = 3.0;
@@ -47,8 +47,8 @@ const MIDDLE: f32 = (LINE.0 - LANE_STROKE) / 2.0;
 const LANE_ROLES: [theme::Role; 5] = [
     theme::ACCENT,
-    theme::SUCCESS,
     theme::WARNING,
+    theme::SUCCESS,
     theme::DANGER,
     theme::TEXT_MUTED,
 ];`,
  ),
  file(
    "themes/ton-618.json",
    "added",
    `@@ -0,0 +1,17 @@
+{
+  "name": "TON 618",
+  "appearance": "dark",
+  "colors": {
+    "background": "#0d0e10",
+    "surface": "#17191c",
+    "panel": "#131518",
+    "border": "#303338",
+    "text": "#efede7",
+    "text-muted": "#8f939a",
+    "text-faint": "#62666d",
+    "accent": "#d3eb6f",
+    "danger": "#d2464c",
+    "success": "#5fbf73",
+    "warning": "#e0b341"
+  }
+}`,
  ),
];

/** The branches there are at first, by the commit each is at; the first is
 * the one checked out. */
const BRANCHES: Repository["branches"] = [
  { name: "main", tip: "f2e3fa2" },
  { name: "ci/releases", tip: "d0a05fd" },
];

/** The history, the newest first. */
const COMMITS: Commit[] = [
  {
    id: "f2e3fa2",
    summary: "chore(release): 0.2.1",
    parents: ["fd4c95d"],
    time: ago(3 * HOUR),
    tags: ["v0.2.1"],
    files: [
      file(
        "RELEASE_NOTES.txt",
        "modified",
        `@@ -1,3 +1,3 @@
-618git 0.2.0
+618git 0.2.1
 
-Open a clean repository in your editor, file manager or terminal.
+Built on NSH 0.10.0.`,
      ),
      file(
        "nsh.json",
        "modified",
        `@@ -1,7 +1,7 @@
 {
   "name": "618git",
   "id": "com.git618.app",
-  "version": "0.2.0",
+  "version": "0.2.1",
   "build": 1,
   "icon": "assets/icon.png",
   "rust": ".",`,
      ),
    ],
  },
  {
    id: "fd4c95d",
    summary: "build(deps): upgrade NSH to 0.10.0",
    parents: ["3b61f8e"],
    time: ago(3 * HOUR + 2 * MINUTE),
    files: [
      file(
        "Cargo.toml",
        "modified",
        `@@ -9,8 +9,8 @@ edition = "2024"
 
 [dependencies]
-nsh-base = "0.9"
-nsh-core = "0.9"
+nsh-base = "0.10"
+nsh-core = "0.10"
 
 [profile.release]`,
      ),
      file(
        "README.md",
        "modified",
        `@@ -131,7 +131,7 @@ You need:
 
 - **GTK 4**
 - **Rust 1.97** or newer
-- the **nsh** command, version 0.9.0 ([nsh.dev](https://nsh.dev))
+- the **nsh** command, version 0.10.0 ([nsh.dev](https://nsh.dev))
 `,
      ),
    ],
  },
  {
    id: "3b61f8e",
    summary: "Merge branch 'ci/releases'",
    parents: ["9b791d2", "d0a05fd"],
    time: ago(3 * DAY),
    files: [],
  },
  {
    id: "d0a05fd",
    summary: "ci: say what the Linux build's ALSA headers are for",
    parents: ["389a417"],
    time: ago(3 * DAY + 5 * HOUR),
    tags: ["v0.1.0"],
    files: [
      file(
        ".github/workflows/ci.yml",
        "modified",
        `@@ -22,6 +22,8 @@ jobs:
       - uses: actions/checkout@v4
       - name: Install the Linux build's headers
+        # GTK 4 draws the window. ALSA's headers are for the engine's
+        # audio, which is linked in though the app plays no sound.
         run: sudo apt-get install -y libgtk-4-dev libasound2-dev
       - run: cargo test`,
      ),
    ],
  },
  {
    id: "9b791d2",
    summary: "style(ui): fill the committer's picture cell and drop the strip edge",
    parents: ["c67a1cb"],
    time: ago(4 * DAY),
    files: [
      file(
        "src/shell/changes.rs",
        "modified",
        `@@ -28,7 +28,7 @@ const LAST_GAP: Points = px(8.0);
 /// The committer's GitHub picture fills its square cell, a line high, edge
 /// to edge; GitHub is asked for it at three times that, for the sharpest
 /// screens.
-const AVATAR_PIXELS: u32 = 72;
+const AVATAR_PIXELS: u32 = 84;
 
 pub(super) fn body(store: Store) -> View {`,
      ),
    ],
  },
  {
    id: "389a417",
    summary: "ci: build and publish Windows and Linux releases",
    parents: ["d8140cc"],
    time: ago(5 * DAY),
    files: [
      file(
        ".github/workflows/release.yml",
        "added",
        `@@ -0,0 +1,12 @@
+name: Release
+on:
+  push:
+    tags: ["v*"]
+jobs:
+  linux:
+    runs-on: ubuntu-24.04
+    steps:
+      - uses: actions/checkout@v4
+      - run: cargo build --release
+  windows:
+    runs-on: windows-latest`,
      ),
    ],
  },
  {
    id: "c67a1cb",
    summary: "feat(changes): open a clean repository in the editor, file manager or terminal",
    parents: ["d8140cc"],
    time: ago(5 * DAY + 6 * HOUR),
    files: [
      file(
        "src/shell.rs",
        "modified",
        `@@ -23,6 +23,7 @@ mod code;
 mod content;
 mod diff;
+mod folder;
 mod history;
 mod parts;
 mod remote;`,
      ),
      file(
        "src/shell/content.rs",
        "modified",
        `@@ -176,6 +176,7 @@ fn changes(store: Store) -> View {
                 |style| style.hidden(),
             ),
         )
+        .child(folder::body(store).style_when(move || !none.get(), |style| style.hidden()))
         .child(dynamic(move || {
             (store.blaming.get() && store.tab.get() == Tab::Changes).then(|| blame::pane(store))
         }))`,
      ),
    ],
  },
  {
    id: "d8140cc",
    summary: "fix(theme): better colors for dark modern theme",
    parents: ["6bc6922"],
    time: ago(7 * DAY),
    files: [
      file(
        "themes/dark-modern.json",
        "modified",
        `@@ -3,8 +3,8 @@
   "appearance": "dark",
   "colors": {
-    "background": "#1e1e1e",
-    "surface": "#252526",
+    "background": "#1f1f1f",
+    "surface": "#181818",
     "panel": "#252526",
     "border": "#3c3c3c",`,
      ),
    ],
  },
  {
    id: "6bc6922",
    summary: "feat(history): search as it is typed, without flicker",
    parents: ["a28309b"],
    time: ago(8 * DAY),
    files: [
      file(
        "src/shell/history.rs",
        "modified",
        `@@ -14,6 +14,9 @@ use crate::{
     ui::{self, RowMenu, RowScroll, Voice},
 };
 
+/// How long a search runs before the field says it is searching: one that
+/// answers sooner shows its commits and nothing else.
+const SLOW_SEARCH: Duration = Duration::from_millis(250);
 /// A commit's line: its summary over who made it and when, and its line.
 const LINE: Points = px(41.0);
 const LINE_PADDING: Points = px(10.0);`,
      ),
    ],
  },
  {
    id: "a28309b",
    summary: "feat: add operations, history search, graph, blame, word diff and tags",
    parents: [],
    time: ago(15 * DAY),
    files: [
      file(
        "src/git.rs",
        "modified",
        `@@ -4,7 +4,9 @@
 //! machine, off the UI thread.
 
+mod blame;
 mod branch;
 mod diff;
+mod graph;
 mod log;
 mod run;`,
      ),
      file(
        "src/git/graph.rs",
        "added",
        `@@ -0,0 +1,14 @@
+//! The graph beside the history: which lane each commit is in, and the
+//! lines that fork from it and join it.
+
+/// The most lanes that are drawn.
+pub(crate) const MOST_LANES: usize = 8;
+
+/// A line of the graph, as bits: a lane each.
+#[derive(Clone, Copy, Default)]
+pub(crate) struct GraphRow {
+    pub(crate) lane: Option<u8>,
+    pub(crate) above: u8,
+    pub(crate) below: u8,
+    pub(crate) joins: u8,
+}`,
      ),
    ],
  },
];

export const GIT: Repository = {
  name: "618git",
  working: WORKING,
  first: "src/shell/history.rs",
  branches: BRANCHES,
  commits: COMMITS,
};
