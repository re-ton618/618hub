// Renders a logo's full set with scripts/logo.mjs: full size and icon size,
// each with and without a border, PNGs in logos/<out>/png, SVGs in
// logos/<out>/svg. Every other flag goes through to logo.mjs.
// Usage: node scripts/logo-set.mjs --out 618player --glyph play [--border flat|dither]
//   [--icon-dots 80] [--icon-size 320]
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const take = (k, d, valued = true) => {
  const i = args.indexOf("--" + k);
  if (i < 0) return d;
  const v = valued && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : null;
  args.splice(i, v === null ? 1 : 2);
  return v ?? "";
};
const OUT = take("out", "logo");
const BORDER = take("border", null) || "dither";
const ICON = ["--dots", take("icon-dots", "80"), "--size", take("icon-size", "320")];
const LOGO = fileURLToPath(new URL("./logo.mjs", import.meta.url));

const variants = [
  [OUT, []],
  [OUT + "-border", ["--border", BORDER]],
  [OUT + "-icon", ICON],
  [OUT + "-icon-border", [...ICON, "--border", BORDER]],
];
for (const [name, extra] of variants) {
  execFileSync(process.execPath, [LOGO, ...args, ...extra, "--nosmooth", "--split", "--dir", "logos/" + OUT, "--out", name], { stdio: "inherit" });
}
