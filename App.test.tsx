import { expect, open, test } from "nsh/test";

test("an app's star opens a panel that says what it is and where it goes", async () => {
  const app = await open("./App.tsx");
  await app.waitFor("618 Lock");
  expect(app.texts()).not.toContain("Visit app");

  await app.press("618 Lock");
  await app.waitFor("Player insights and hero analytics for Valve's Deadlock.");
  expect(app.texts()).toContain("Visit app");
  expect(app.texts()).toContain("Visit GitHub");

  await app.press("Close");
  expect(app.texts()).not.toContain("Visit app");
});

test("an app with a page leads there from its panel, and the wordmark leads back", async () => {
  const app = await open("./App.tsx", { width: 1100, height: 720, platform: "web" });
  await app.press("618player");
  await app.waitFor("Learn more");
  expect(app.texts()).not.toContain("Visit app");

  await app.press("Learn more");
  await app.waitFor("The infinitely dense with features, yet paradoxically lightweight music player.");
  expect(app.texts()).toContain("Download now");
  expect(app.texts()).toContain("View on GitHub");
  expect(app.texts()).not.toContain("618 Lock");

  // The bar names the page, after the way back from it.
  expect(app.texts()).not.toContain("The 618App");
  await app.press("Back to The 618App");
  await app.waitFor("618 Lock");
  expect(app.texts()).toContain("The 618App");
  expect(app.texts()).not.toContain("Download now");
});

test("the top bar's search takes what is typed, at the field and at a page", async () => {
  const app = await open("./App.tsx", { width: 1100, height: 720, platform: "web" });
  await app.waitFor("618player");
  await app.type("id:search", "lock");
  await app.press("618player");
  await app.press("Learn more");
  await app.waitFor("Download now");
  await app.type("id:search", "s");
  expect(app.value("id:search")).toBe("locks");
});

test("an app's page is a tab group: the page itself, then what is still to come", async () => {
  const app = await open("./App.tsx", { width: 1100, height: 720, platform: "web" });
  await app.press("618player");
  await app.press("Learn more");
  await app.waitFor("Download now");
  expect(app.texts()).toContain("Main Page");

  for (const tab of ["How it works", "Download info", "FAQ"]) {
    await app.press(tab);
    expect(app.texts()).not.toContain("Download now");
  }
  await app.press("Main Page");
  await app.waitFor("Download now");

  // A closed tab gives its place to the one after it, and the + menu opens
  // it again, after the others.
  await app.press("Close Main Page");
  expect(app.texts()).not.toContain("Main Page");
  expect(app.texts()).toContain("How do I use this thing?");
  for (const tab of ["How it works", "Download info", "FAQ"]) await app.press(`Close ${tab}`);
  expect(app.texts()).toContain("No tabs open. Use + to open one.");
  await app.press("Add tab");
  await app.press("Main Page");
  await app.waitFor("Download now");

  await app.press("Other downloads");
  await app.waitFor("Windows installer");
  expect(app.texts()).toContain("Linux archive");
});

test("download info folds open each system's builds, and the FAQ its answers", async () => {
  const app = await open("./App.tsx", { width: 1100, height: 720, platform: "web" });
  await app.press("618player");
  await app.press("Learn more");
  await app.waitFor("Download now");

  await app.press("Download info");
  await app.waitFor("Download options");
  expect(app.texts()).toContain("Android");
  expect(app.texts()).not.toContain("Windows installer");
  await app.press("Windows");
  await app.waitFor("Windows installer");
  expect(app.texts()).toContain("Windows portable");
  // One system open at a time.
  await app.press("Linux");
  await app.waitFor("Debian, Ubuntu");
  expect(app.texts()).not.toContain("Windows installer");

  await app.press("FAQ");
  await app.waitFor("Frequently asked questions");
  expect(app.texts()).not.toContain("Whenever you tell me.");
  await app.press("When are you going to add XYZ feature?");
  await app.waitFor("Whenever you tell me.");
  // An answer stays open while another opens.
  await app.press("What if I don't like something?");
  await app.waitFor("I don't care. Download the source code and change it yourself. Do whatever you want.");
  expect(app.texts()).toContain("Whenever you tell me.");
});

test("the head's View how it works shows the tour, opening its tab again when it was closed", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 800, platform: "web" });
  await app.press("618player");
  await app.press("Learn more");
  await app.waitFor("Download now");
  await app.press("Close How it works");
  await app.press("View how it works");
  await app.waitFor("How do I use this thing?");
  expect(app.texts()).toContain("How it works");
});

test("a short stage shows the preview's window a quarter smaller, a tall one at its size", async () => {
  const scaleAt = async (width: number, height: number) => {
    const app = await open("./App.tsx", { width, height, platform: "web" });
    await app.press("618player");
    await app.press("Learn more");
    await app.waitFor("id:window");
    // The window is laid out at its own size: drawn smaller, it is laid out
    // taller than the room it is drawn in.
    const stage = app.layout("id:stage");
    const window = app.layout("id:window");
    if (!stage || !window) throw new Error("no stage");
    const room = stage.y + stage.height - 16 - window.y;
    return Math.round((room / window.height) * 100) / 100;
  };
  // A 1920 by 1080 screen's browser, and a 2880 by 1800 laptop's at its
  // default zoom.
  expect(await scaleAt(1920, 950)).toBe(1);
  expect(await scaleAt(1440, 800)).toBe(0.75);
});

test("the preview's window moves by its title bar, resizes by its edges and maximizes", async () => {
  const app = await open("./App.tsx", { width: 1440, height: 1000, platform: "web" });
  await app.press("618player");
  await app.press("Learn more");
  await app.waitFor("id:window");
  const frame = () => {
    const { x, y, width, height } = app.layout("id:window") ?? { x: 0, y: 0, width: 0, height: 0 };
    return { x, y, width, height };
  };
  const home = frame();

  await app.drag("id:window-right", { x: -160, y: 0 });
  const narrowed = { ...home, width: home.width - 160 };
  expect(frame()).toEqual(narrowed);

  // Its title bar, left of the search.
  const from = { x: 20, y: 16 };
  await app.touch([
    { id: 1, actions: [{ type: "down", target: "id:player-title-bar", position: from }, { type: "move", position: { x: from.x + 120, y: from.y - 60 } }, { type: "up" }] },
  ]);
  const moved = { ...narrowed, x: home.x + 120, y: home.y - 60 };
  expect(frame()).toEqual(moved);

  await app.press("Maximize");
  const stage = app.layout("id:stage");
  expect(frame()).toEqual({ x: stage?.x, y: stage?.y, width: stage?.width, height: stage?.height });
  await app.press("Restore");
  expect(frame()).toEqual(moved);

  await app.press("Reset preview");
  await app.waitFor("id:window");
  expect(frame()).toEqual(home);
});

test("the player's preview plays a track of its library and opens tabs", async () => {
  const app = await open("./App.tsx", { width: 1100, height: 1000, platform: "web" });
  await app.press("618player");
  await app.press("Learn more");
  await app.waitFor("Ethereal");
  expect(app.accessibility("label:Pause")).toBe(null);

  await app.press("text:Ethereal");
  await app.waitFor("label:Pause");
  expect(app.texts()).toContain("4:12");

  await app.press("label:Open tab >> nth=1");
  await app.press("text:Queue");
  await app.waitFor("ORDER");

  await app.press("label:Close tab >> nth=0");
  expect(app.texts()).not.toContain("Nebula");
});

test("Escape closes an app's panel, and another app's star opens its own", async () => {
  const app = await open("./App.tsx");
  await app.press("618 Lock");
  await app.waitFor("Player insights and hero analytics for Valve's Deadlock.");

  await app.keyboard.press("escape");
  expect(app.texts()).not.toContain("Visit app");

  await app.press("618player");
  await app.waitFor("A fast and efficient music player for desktop and mobile.");
  expect(app.texts()).not.toContain("Player insights and hero analytics for Valve's Deadlock.");
});

test("the settings step through the themes, wrapping around at either end", async () => {
  const app = await open("./App.tsx");
  await app.waitFor("618player");
  expect(app.texts()).not.toContain("Graphite");

  await app.press("Settings");
  await app.waitFor("Graphite");

  await app.press("Next theme");
  await app.waitFor("Dark Modern");
  expect(app.texts()).not.toContain("Graphite");

  await app.press("Previous theme");
  await app.press("Previous theme");
  await app.waitFor("Mint");

  await app.press("Close");
  expect(app.texts()).not.toContain("Mint");
});

test("every app of the hub is on the disk", async () => {
  const app = await open("./App.tsx");
  await app.waitFor("618 Lock");
  expect(app.texts()).toContain("618player");
});

test("the page's main download is for the visitor's system, named by its mark", async () => {
  for (const [on, system] of [
    ["windows", "Windows"],
    ["linux", "Linux"],
    ["android", "Android"],
  ] as const) {
    const app = await open("./App.tsx", { width: 1100, height: 720, platform: on });
    await app.press("618player");
    await app.press("Learn more");
    await app.waitFor(`label:Download for ${system}`);
    expect(app.texts()).toContain("Download for");
    expect(app.texts()).not.toContain("Download now");
  }
});

test("618git's page has no tour: its tabs compare it, say where to get it and answer for it", async () => {
  const app = await open("./App.tsx", { width: 1100, height: 720, platform: "web" });
  await app.press("618git");
  await app.press("Learn more");
  await app.waitFor("Download now");
  expect(app.texts()).toContain("View on GitHub");
  expect(app.texts()).not.toContain("How it works");
  expect(app.texts()).not.toContain("View how it works");

  await app.press("Comparison");
  await app.waitFor("Feature comparison");
  expect(app.texts()).not.toContain("Download now");
  for (const said of ["GitHub Desktop", "GitKraken", "Commit graph", "Rust, native", "Electron"]) expect(app.texts()).toContain(said);

  await app.press("Download info");
  await app.waitFor("Download options");
  expect(app.texts()).not.toContain("Android");
  await app.press("Linux");
  await app.waitFor("Debian, Ubuntu");

  await app.press("FAQ");
  await app.press("Why'd you make this? I already have another Git client that works fine.");
  await app.waitFor("Mine didn't. GitHub Desktop sucks, so I made the one I wanted, and I like it.");

  // The + menu offers the tabs the page has.
  await app.press("Add tab");
  expect(app.texts()).not.toContain("How it works");
});

test("the Git's preview stages a change, commits it, shows it in the history and pushes it", async () => {
  const app = await open("./App.tsx", { width: 1440, height: 1000, platform: "web" });
  await app.press("618git");
  await app.press("Learn more");
  await app.waitFor("3 changed files");
  expect(app.texts()).toContain("Fetch origin");
  // The first file's diff shows.
  expect(app.texts()).toContain("+const LANE: f32 = 14.0;".slice(1).replace(/ /g, "\u00a0"));

  await app.press("label:Stage themes/ton-618.json");
  await app.waitFor("3 changed files, 1 staged");
  await app.waitFor("Commit 1 file to main");
  await app.type("id:git-summary", "feat(theme): add TON 618");
  await app.press("id:git-commit");
  await app.waitFor("2 changed files");
  expect(app.texts()).toContain("Push origin");

  await app.press("id:git-tab-history");
  await app.waitFor("text:chore(release): 0.2.1");
  expect(app.texts()).toContain("Select a commit to see what it changed.");
  await app.press("label:Commit feat(theme): add TON 618");
  await app.waitFor("COMMIT");
  expect(app.texts()).toContain("themes/ton-618.json");

  await app.press("id:git-sync");
  await app.waitFor("Pushed.");
  expect(app.texts()).toContain("Fetch origin");

  await app.press("Reset preview");
  await app.waitFor("3 changed files");
  expect(app.texts()).not.toContain("feat(theme): add TON 618");
});

test("the Git's preview switches branches and makes a new one, which is published", async () => {
  const app = await open("./App.tsx", { width: 1440, height: 1000, platform: "web" });
  await app.press("618git");
  await app.press("Learn more");
  await app.waitFor("3 changed files");

  await app.press("id:git-branch");
  await app.press("id:git-branch-ci/releases");
  // The form says the commit the next goes on: the branch's last.
  await app.waitFor("text:ci: say what the Linux build's ALSA headers are for");
  await app.press("id:git-tab-history");
  // The branch's own history: what was merged from it, and nothing since.
  await app.waitFor("text:ci: build and publish Windows and Linux releases");
  expect(app.texts()).not.toContain("chore(release): 0.2.1");

  await app.press("id:git-branch");
  await app.type("id:git-branch-name", "theme/ton-618");
  await app.press("id:git-branch-create");
  await app.waitFor("Publish branch");
  await app.press("id:git-sync");
  await app.waitFor("Published theme/ton-618 to origin.");
  expect(app.texts()).toContain("Fetch origin");
});

test("the Git's preview opens its other repositories, each as it was left", async () => {
  const app = await open("./App.tsx", { width: 1440, height: 1000, platform: "web" });
  await app.press("618git");
  await app.press("Learn more");
  await app.waitFor("3 changed files");
  await app.press("label:Stage README.md");
  await app.waitFor("3 changed files, 1 staged");

  // The hub's: its last commit is still to push, and one of its commits
  // only moved a file.
  await app.press("id:git-repository");
  await app.press("id:git-open-618hub");
  await app.waitFor("6 changed files");
  expect(app.texts()).toContain("Push origin");
  await app.press("id:git-tab-history");
  await app.press("label:Commit fix: dumbass spelling mistake");
  await app.waitFor("Dcokerfile → Dockerfile");
  expect(app.texts()).toContain("No lines changed.");

  // The player's is on a branch its remote has none of.
  await app.press("id:git-repository");
  await app.press("id:git-open-618player");
  await app.waitFor("Publish branch");
  expect(app.texts()).not.toContain("fix: dumbass spelling mistake");

  await app.press("id:git-repository");
  await app.press("id:git-open-618git");
  await app.press("id:git-tab-changes");
  await app.waitFor("3 changed files, 1 staged");
});

test("618wow's page has no tour: its tabs compare it, say where to get it and answer for it", async () => {
  const app = await open("./App.tsx", { width: 1100, height: 720, platform: "web" });
  await app.press("618wow");
  await app.press("Learn more");
  await app.waitFor("The fastest and cutest WoW addon manager, because the CurseForge app sucks.");
  expect(app.texts()).toContain("Download now");
  expect(app.texts()).toContain("View on GitHub");
  expect(app.texts()).not.toContain("How it works");
  expect(app.texts()).not.toContain("View how it works");

  await app.press("Comparison");
  await app.waitFor("Feature comparison");
  for (const said of ["CurseForge", "WowUp", "Open source", "RAM in use", "Rust, native", "Electron"]) expect(app.texts()).toContain(said);

  await app.press("Download info");
  await app.waitFor("Download options");
  expect(app.texts()).not.toContain("Linux");
  expect(app.texts()).not.toContain("Android");
  await app.press("Windows");
  await app.waitFor("Windows portable");

  await app.press("FAQ");
  await app.press("Why'd you make this? I already have another addon manager that works fine.");
  await app.waitFor("Mine didn't. The CurseForge app sucks, so I made the one I wanted, and I like it.");
});

test("the 618wow's preview updates an addon, then every other, and says so", async () => {
  const app = await open("./App.tsx", { width: 1440, height: 1000, platform: "web" });
  await app.press("618wow");
  await app.press("Learn more");
  // The first addon with an update is selected, and its changelog shows.
  await app.waitFor("Update to v16.05");
  // An addon made for another flavor's client is tagged.
  expect(app.texts()).toContain("NO TOC");

  // An addon from a site with betas follows the default channel, or its own.
  await app.press("label:BigWigs");
  await app.waitFor("Default (Stable)");
  await app.press("id:wow-channel");
  await app.press("id:wow-channel-beta");
  await app.waitFor("Beta");

  await app.press("label:Update BigWigs");
  await app.waitFor("Updated 1 addon.");
  await app.press("id:wow-tab-updates");
  // Its row has gone from the Updates tab; its detail shows what it is now.
  expect(app.texts()).not.toContain("v412.3");
  expect(app.texts()).toContain("v413.0");
  await app.press("id:wow-update-all");
  await app.waitFor("Updated 6 addons.");
  await app.waitFor("No updates.");

  await app.press("Reset preview");
  await app.waitFor("Update to v16.05");
});

test("the 618wow's preview opens its other installs, each as it was left, and removes an addon", async () => {
  const app = await open("./App.tsx", { width: 1440, height: 1000, platform: "web" });
  await app.press("618wow");
  await app.press("Learn more");
  await app.waitFor("Update to v16.05");
  await app.press("id:wow-update");
  await app.waitFor("Updated 1 addon.");

  await app.press("id:wow-install");
  await app.press("id:wow-open-retail");
  await app.waitFor("Mythic Dungeon Tools");
  expect(app.texts()).not.toContain("ElvUI");
  expect(app.texts()).not.toContain("NO TOC");

  // Forever as it was left: ElvUI updated, and still selected.
  await app.press("id:wow-install");
  await app.press("id:wow-open-forever");
  await app.waitFor("ElvUI");
  expect(app.texts()).not.toContain("Update to v16.05");

  await app.type("id:wow-search", "omni");
  await app.press("label:OmniCC");
  await app.press("id:wow-remove");
  await app.press("id:wow-remove-confirm");
  await app.waitFor("Removed OmniCC.");
  await app.waitFor("Nothing matches.");
});



