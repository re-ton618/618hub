import { expect, open, test } from "nsh/test";

test("an app's hole opens a panel that says what it is and where it goes", async () => {
  const app = await open("./App.tsx");
  await app.waitFor("618 Player");
  expect(app.texts()).not.toContain("Visit app");

  await app.press("618 Player");
  await app.waitFor("A fast and efficient music player for desktop and mobile.");
  expect(app.texts()).toContain("Visit app");
  expect(app.texts()).toContain("Visit GitHub");

  await app.press("Close");
  expect(app.texts()).not.toContain("Visit app");
});

test("Escape closes an app's panel, and another app's hole opens its own", async () => {
  const app = await open("./App.tsx");
  await app.press("618 Lock");
  await app.waitFor("Player insights and hero analytics for Valve's Deadlock.");

  await app.keyboard.press("escape");
  expect(app.texts()).not.toContain("Visit app");

  await app.press("618 Player");
  await app.waitFor("A fast and efficient music player for desktop and mobile.");
  expect(app.texts()).not.toContain("Player insights and hero analytics for Valve's Deadlock.");
});

test("the settings step through the themes, wrapping around at either end", async () => {
  const app = await open("./App.tsx");
  await app.waitFor("618 Player");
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
  expect(app.texts()).toContain("618 Player");
});
