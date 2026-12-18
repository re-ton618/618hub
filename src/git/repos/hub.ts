// The hub's own repository, as the preview has it: its whole log, its last
// commit not pushed yet, and the 618git's page on its way in.

import { ago, type Commit, DAY, file, type FileChange, HOUR, moved, type Repository } from "../repo";

const WORKING: FileChange[] = [
  file(
    "App.test.tsx",
    "modified",
    `@@ -242,3 +242,12 @@ test("the page's main download is for the visitor's system", async () => {
     expect(app.texts()).not.toContain("Download now");
   }
 });
+
+test("618git's page has no tour: its tabs compare it and say where to get it", async () => {
+  const app = await open("./App.tsx", { width: 1100, height: 720, platform: "web" });
+  await app.press("618git");
+  await app.press("Learn more");
+  await app.waitFor("Download now");
+  expect(app.texts()).not.toContain("How it works");
+  await app.press("Comparison");
+});`,
  ),
  file(
    "src/AppPage.tsx",
    "modified",
    `@@ -51,6 +53,7 @@ export interface Tour {
 /** The preview of each app that has one, by slug: the app's own window,
  * rebuilt to run in the hub, what puts it back as it started, and its tour. */
 const PREVIEWS: Record<string, Preview> = {
   player: { window: (frame) => <Player frame={frame} />, reset: resetWorkspace, tour: PLAYER_TOUR },
+  git: { window: (frame) => <Git frame={frame} />, reset: resetRepository },
 };
 `,
  ),
  file(
    "src/apps.ts",
    "modified",
    `@@ -158,9 +158,11 @@ export const APPS: HubApp[] = [
   {
     slug: "git",
-    name: "618 Git",
+    name: "618git",
     summary: "The fastest and cutest Git client, because GitHub Desktop sucks.",
     platforms: ["desktop"],
+    app: GIT_RELEASE,
     github: "https://github.com/re-ton618/618git",
+    page: GIT_PAGE,
   },
 ];`,
  ),
  file(
    "src/git/Git.tsx",
    "added",
    `@@ -0,0 +1,14 @@
+// The 618git's window, rebuilt for its page in the hub: the app bar over
+// the sidebar and the content, each a region of the window with the
+// regions' gap between them, as the app lays them out. It runs no Git and
+// opens no folder: its repositories are made up.
+
+import { Scroll, signal, Text, token, View } from "nsh";
+import { Button, Input, Menu, Popover } from "nsh/base";
+import type { WindowFrame } from "../player/Player";
+import { Icon, Strip } from "../ui";
+
+/** The window's content: the app bar, then the sidebar beside the content. */
+export function Git(props: { frame?: WindowFrame }) {
+  return <View testID="git" class="min-h-0 flex-1 gap-2 bg-background p-2" />;
+}`,
  ),
  file(
    "src/git/model.ts",
    "added",
    `@@ -0,0 +1,11 @@
+// What the 618git's preview knows and does: the changes of a made-up
+// repository, staged and committed; its history, its branches and how they
+// stand against a remote that is not there.
+
+import { batch, computed, signal } from "nsh";
+
+/** The sidebar's tabs. */
+export type Tab = "changes" | "history" | "stashes";
+
+export const tab = signal<Tab>("changes");
+export const summary = signal("");`,
  ),
  file(
    "src/ui.tsx",
    "modified",
    `@@ -40,6 +40,10 @@ const GLYPHS = {
   sortDescending: '<path d="m6 9 6 6 6-6"/>',
   search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.35-4.35"/>',
   back: '<path d="m15 18-6-6 6-6"/>',
+  // The 618git's own, for its preview.
+  repository: '<path d="M3 5h6l2 3h10v11H3z"/>',
+  up: '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
   settings: SETTINGS,
 } as const;
 `,
  ),
];

const COMMITS: Commit[] = [
  {
    id: "4909ee4",
    summary: "feat: change pages from black holes to stars and add 618player page",
    parents: ["8165e4e"],
    time: ago(2 * HOUR),
    files: [
      file(
        "Caddyfile",
        "modified",
        `@@ -3,4 +3,7 @@
     root * /srv
     encode zstd gzip
+
+    # A page of the hub is the hub: every path is its index.
+    try_files {path} /index.html
     file_server
 }`,
      ),
      file(
        "src/route.ts",
        "added",
        `@@ -0,0 +1,9 @@
+import { signal, UrlScheme } from "nsh";
+
+const path = signal(pathOf(UrlScheme.url()));
+
+// The browser's back and forward, and an address typed in.
+UrlScheme.on("change", (change) => path.set(pathOf(change.url)));
+
+/** The path the hub shows. */
+export const route = () => path();`,
      ),
    ],
  },
  {
    id: "8165e4e",
    summary: "feat: add themes",
    parents: ["2d19739"],
    time: ago(11 * DAY),
    files: [
      file(
        "App.tsx",
        "modified",
        `@@ -6,4 +6,6 @@ import "./assets/fonts/ibm-plex-mono/IBMPlexMono-Bold.woff2";
 import { Hub } from "./src/Hub";
+import { restoreTheme } from "./src/themes";
 
+void restoreTheme();
 mount(Hub);`,
      ),
      file(
        "src/themes.ts",
        "added",
        `@@ -0,0 +1,8 @@
+/** A theme of the hub: the colors of its roles, and the stripes its black
+ * hole's disk takes. */
+export interface HubTheme {
+  id: string;
+  name: string;
+  colors: Record<string, string>;
+  flag?: string[];
+}`,
      ),
    ],
  },
  {
    id: "2d19739",
    summary: "feat: add Arena and Lattice, lens app holes, GitHub mark",
    parents: ["b676cc5"],
    time: ago(13 * DAY),
    files: [
      file(
        "src/apps.ts",
        "modified",
        `@@ -24,4 +24,20 @@ export const APPS: HubApp[] = [
     github: "https://github.com/re-ton618/618lock",
   },
+  {
+    slug: "arena",
+    name: "618 Arena",
+    summary: "Live match lookup and player ratings for League of Legends' Arena mode.",
+    platforms: ["web"],
+    app: "https://618arena.lol",
+    github: "https://github.com/re-ton618/618arena",
+  },
+  {
+    slug: "lattice",
+    name: "Lattice",
+    summary: "A native, GPU-drawn trading terminal for desktop and the web.",
+    platforms: ["desktop", "web"],
+    app: "https://latticeterminal.com",
+    github: "https://github.com/LatticeTrading/Lattice",
+  },
 ];`,
      ),
    ],
  },
  {
    id: "b676cc5",
    summary: "fix: also add missing caddyfile",
    parents: ["1b5fdea"],
    time: ago(14 * DAY),
    files: [
      file(
        "Caddyfile",
        "added",
        `@@ -0,0 +1,5 @@
+:8080 {
+    root * /srv
+    encode zstd gzip
+    file_server
+}`,
      ),
    ],
  },
  {
    id: "1b5fdea",
    summary: "fix: dumbass spelling mistake",
    parents: ["3985c02"],
    time: ago(14 * DAY + HOUR),
    files: [moved("Dcokerfile", "Dockerfile")],
  },
  {
    id: "3985c02",
    summary: "fix: add missing dockerfiles for deployment",
    parents: ["b9138fa"],
    time: ago(14 * DAY + 2 * HOUR),
    files: [
      file(
        ".dockerignore",
        "added",
        `@@ -0,0 +1,3 @@
+.git/
+.nsh/
+target/`,
      ),
      file(
        "Dcokerfile",
        "added",
        `@@ -0,0 +1,4 @@
+FROM caddy:2-alpine
+COPY Caddyfile /etc/caddy/Caddyfile
+COPY dist /srv
+EXPOSE 8080`,
      ),
    ],
  },
  {
    id: "b9138fa",
    summary: "init",
    parents: [],
    time: ago(15 * DAY),
    files: [
      file(
        "App.tsx",
        "added",
        `@@ -0,0 +1,4 @@
+import { mount } from "nsh";
+import { Hub } from "./src/Hub";
+
+mount(Hub);`,
      ),
      file(
        "nsh.json",
        "added",
        `@@ -0,0 +1,10 @@
+{
+  "name": "618hub",
+  "id": "com.hub618.app",
+  "version": "0.1.0",
+  "build": 1,
+  "icon": "icon.png",
+  "appearance": "dark",
+  "theme": "theme.json",
+  "window": { "title": "618" }
+}`,
      ),
    ],
  },
];

export const HUB: Repository = {
  name: "618hub",
  working: WORKING,
  first: "src/apps.ts",
  branches: [{ name: "main", tip: "4909ee4", ahead: 1 }],
  commits: COMMITS,
};
