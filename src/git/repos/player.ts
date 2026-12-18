// The 618player's repository, as the preview has it: its log, cut short, on
// a branch the remote has none of yet, with a visualizer style that is made
// up on its way in.

import { ago, type Commit, DAY, file, type FileChange, HOUR, MINUTE, moved, type Repository } from "../repo";

const WORKING: FileChange[] = [
  file(
    "README.md",
    "modified",
    `@@ -24,7 +24,7 @@ ## What it does
 
 ### Visualizer
 
-- Eight styles drawn on the GPU, each moved by the sound itself.
+- Nine styles drawn on the GPU, each moved by the sound itself.
 - Meadow first: a field whose gusts follow the bass.
 
 ### Library`,
  ),
  file(
    "RELEASE_NOTES.txt",
    "modified",
    `@@ -1,5 +1,6 @@
 618player 0.1.12
 
+- Aurora, a new visualizer style: curtains of light the bass lifts.
 - The library starts out newest first.
 - Meadow is the visualizer's first style.
 - Bloom: Nebula's cloud, colored by the sound's hits.`,
  ),
  file(
    "src/app/view/visualizer/styles.rs",
    "modified",
    `@@ -8,6 +8,7 @@
 //! and the constants its program shares with its sketch.
 
+pub(super) mod aurora;
 pub(super) mod bars;
 pub(super) mod bloom;
 pub(super) mod halo;
@@ -31,6 +32,7 @@ pub(crate) enum Style {
     Meadow,
     Bloom,
     Nebula,
+    Aurora,
     Halo,
     Mesh,
     Bars,`,
  ),
  file(
    "src/app/view/visualizer/styles/aurora.rs",
    "added",
    `@@ -0,0 +1,16 @@
+//! Aurora: curtains of the accent hung across the sky, which the bass
+//! lifts and the hits send rippling along.
+
+use super::Program;
+
+/// How many curtains hang, the nearest first.
+pub(crate) const CURTAINS: usize = 5;
+/// How long a hit's ripple takes to cross a curtain, in seconds.
+pub(crate) const RIPPLE_SECONDS: f32 = 1.6;
+
+pub(crate) fn program() -> Program {
+    Program {
+        name: "Aurora",
+        source: include_str!("aurora.wgsl"),
+    }
+}`,
  ),
  file(
    "src/app/view/visualizer/styles/aurora.wgsl",
    "added",
    `@@ -0,0 +1,18 @@
+fn shade(uv: vec2f) -> vec4f {
+    let size = max(nsh.size, vec2f(1.0));
+    let bass = uniforms.energy.x;
+    let accent = uniforms.accent.rgb;
+    var color = uniforms.ground.rgb;
+
+    // Each curtain hangs from its own height and sways at its own pace.
+    for (var curtain = 0; curtain < CURTAINS; curtain++) {
+        let depth = f32(curtain) / f32(CURTAINS);
+        let sway = sin(uv.x * (3.0 + 2.0 * depth) + nsh.time * (0.2 + 0.1 * depth));
+        let top = 0.25 + 0.12 * depth + 0.06 * sway - 0.1 * bass;
+        let fall = smoothstep(top, top + 0.45, uv.y);
+        let lit = exp(-fall * 4.0) * step(top, uv.y);
+        color += accent * lit * (0.35 - 0.25 * depth);
+    }
+
+    return vec4f(color, 1.0);
+}`,
  ),
];

const COMMITS: Commit[] = [
  {
    id: "fdaa702",
    summary: "docs: add README",
    parents: ["8ec18a1"],
    time: ago(31 * HOUR),
    files: [
      file(
        "README.md",
        "added",
        `@@ -0,0 +1,12 @@
+<p align="center">
+  <img src="icon.png" width="112" height="112" alt="618 Player" />
+</p>
+
+<h1 align="center">618 Player</h1>
+
+<p align="center">
+  <strong>A lightweight music player that I think looks pretty cool.</strong><br />
+</p>
+
+---
+`,
      ),
    ],
  },
  {
    id: "8ec18a1",
    summary: "chore(deps): upgrade nsh to 0.10.0",
    parents: ["19a38b6"],
    time: ago(31 * HOUR + 5 * MINUTE),
    files: [
      file(
        ".github/workflows/release.yml",
        "modified",
        `@@ -38,5 +38,5 @@ env:
   # The nsh CLI that packages the app; raise it on purpose, after trying the
   # new one locally.
-  NSH_VERSION: v0.9.0
+  NSH_VERSION: v0.10.0
   CARGO_TERM_COLOR: always
   # The release profile. The workspace nsh builds the app in (.nsh/rust) sets`,
      ),
      file(
        "Cargo.toml",
        "modified",
        `@@ -24,6 +24,6 @@ lofty = "0.22"
 # FSEvents, inotify); polling a 50,000-file tree instead would never rest.
 notify = "8.2"
-nsh-base = "0.9.0"
-nsh-core = "0.9.0"
+nsh-base = "0.10.0"
+nsh-core = "0.10.0"
 # The visualizer's spectrum (src/app/visualizer.rs). Already built for
 # rubato, so it adds no crate.`,
      ),
    ],
  },
  {
    id: "19a38b6",
    summary: "chore(release): 0.1.11",
    parents: ["df65fb5"],
    time: ago(5 * DAY),
    tags: ["v0.1.11"],
    files: [
      file(
        "Cargo.toml",
        "modified",
        `@@ -1,5 +1,5 @@
 [package]
 name = "rust-music-poc"
-version = "0.1.10"
+version = "0.1.11"
 edition = "2024"
 rust-version = "1.97"`,
      ),
      file(
        "packaging/aur/PKGBUILD",
        "modified",
        `@@ -1,5 +1,5 @@
 pkgname=618player-bin
-pkgver=0.1.10
+pkgver=0.1.11
 pkgrel=1
 pkgdesc="A fast and efficient music player"`,
      ),
    ],
  },
  {
    id: "df65fb5",
    summary: "feat: default the library to newest first and the visualizer to Meadow",
    parents: ["eb50cad"],
    time: ago(5 * DAY + HOUR),
    files: [
      file(
        "src/app/view/visualizer/styles/dots.wgsl",
        "deleted",
        `@@ -1,10 +0,0 @@
-fn shade(uv: vec2f) -> vec4f {
-    let size = max(nsh.size, vec2f(1.0));
-    let p = uv * size;
-    let short = min(size.x, size.y);
-    let bass = uniforms.energy.x;
-    let accent = uniforms.accent.rgb;
-    let middle = size * 0.5;
-    var color = uniforms.ground.rgb;
-    color += accent * exp(-length(p - middle) / (short * 0.4)) * 0.12 * bass;
-`,
      ),
    ],
  },
  {
    id: "eb50cad",
    summary: "fix(ui): fix UI error",
    parents: ["3357afa"],
    time: ago(5 * DAY + 2 * HOUR),
    files: [
      file(
        "src/ui/mod.rs",
        "modified",
        `@@ -30,6 +30,4 @@ const STRIP_PADDING_Y: f32 = 5.0;
 /// A fitted label cell's inset in a bar.
 const LABEL_CELL_PADDING: f32 = 12.0;
-/// The edge that tells a meaningful strip from a plain one.
-const STRIP_EDGE_WIDTH: f32 = 3.0;
 /// The tint of a meaningful strip: 10% of its color.
 const STRIP_TINT: f32 = 0.1;`,
      ),
    ],
  },
  {
    id: "3357afa",
    summary: "feat: mornye connection support + visualizer improvements",
    parents: ["9f95cc5"],
    time: ago(5 * DAY + 4 * HOUR),
    files: [
      file(
        "src/app/view/mod.rs",
        "modified",
        `@@ -5,4 +5,5 @@ mod columns;
 mod equalizer;
 mod format;
+mod mornye;
 mod now_playing;
 mod playback;`,
      ),
    ],
  },
  {
    id: "9f95cc5",
    summary: "feat(visualizer): add Bloom, Nebula's cloud colored by the sound's hits",
    parents: ["0087178"],
    time: ago(5 * DAY + 7 * HOUR),
    files: [
      file(
        "src/app/visualizer/gusts.rs",
        "modified",
        `@@ -9,5 +9,5 @@ use super::{fraction, Picture, HISTORY_FADE_SECONDS, REST};
 /// settled.
 pub(crate) const GUSTS: usize = 12;
-const GUST_SECONDS: f32 = 1.2;
+pub(crate) const GUST_SECONDS: f32 = 1.2;
 /// The sound's loudness is taken a block of this long at a time, two ways
 /// ([Ear]): as it is, over this many blocks (a bass note's cycle), and`,
      ),
    ],
  },
  {
    id: "0087178",
    summary: "refactor(visualizer): give each style a module of its own",
    parents: ["d4c477f"],
    time: ago(5 * DAY + 9 * HOUR),
    files: [
      file(
        "src/app/view/visualizer/sketch.rs",
        "deleted",
        `@@ -1,9 +0,0 @@
-//! The newer styles on the CPU, where no shader draws them: simpler
-//! pictures of the same, on a canvas, from the constants their programs
-//! share (super::styles).
-
-use nsh_core::prelude::*;
-
-use super::styles::*;
-use super::TAU;
-use crate::app::visualizer::{Picture, BANDS, COLUMNS, ROWS};`,
      ),
      moved("src/app/view/visualizer/field.rs", "src/app/view/visualizer/styles/meadow/field.rs"),
    ],
  },
  {
    id: "d4c477f",
    summary: "chore(release): 0.1.10",
    parents: ["a89d891"],
    time: ago(7 * DAY),
    tags: ["v0.1.10"],
    files: [
      file(
        "Cargo.toml",
        "modified",
        `@@ -1,5 +1,5 @@
 [package]
 name = "rust-music-poc"
-version = "0.1.9"
+version = "0.1.10"
 edition = "2024"
 rust-version = "1.97"`,
      ),
    ],
  },
  {
    id: "a89d891",
    summary: "fix(visualizer): keep Meadow's gusts off part of the field and dim their sheen",
    parents: [],
    time: ago(7 * DAY + HOUR),
    files: [
      file(
        "src/app/view/visualizer/sketch.rs",
        "modified",
        `@@ -367,5 +367,5 @@ pub(super) fn meadow(
             painter = painter
                 .stroke_color(Hsla {
-                    l: 0.12 + 0.45 * lum * (0.75 + 0.35 * beat.min(1.0)),
+                    l: 0.12 + 0.45 * lum * (0.75 + 0.15 * beat.min(1.0)),
                     ..accent
                 })`,
      ),
    ],
  },
];

export const PLAYER: Repository = {
  name: "618player",
  working: WORKING,
  first: "src/app/view/visualizer/styles/aurora.wgsl",
  branches: [
    { name: "visualizer/aurora", tip: "fdaa702", published: false },
    { name: "main", tip: "fdaa702" },
  ],
  commits: COMMITS,
};
