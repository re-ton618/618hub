// Where in the hub the visitor is: the field at `/`, or an app's page at
// its own path (`/618player`). On the web that is the page's address, so a
// page can be linked to and the browser's back leaves it; elsewhere it is
// only the hub's own.

import { signal, UrlScheme } from "nsh";

/** The path of `url` (an address, or a path already): `/` when it has none
 * or cannot be read, and with no slash at its end. */
function pathOf(url: string | null): string {
  if (!url) return "/";
  const path = url.replace(/^[a-z][a-z0-9+.-]*:\/\/[^/?#]*/i, "").replace(/[?#].*$/, "");
  if (!path.startsWith("/")) return "/";
  return path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path;
}

const path = signal(pathOf(UrlScheme.url()));

// The browser's back and forward, and an address typed in.
UrlScheme.on("change", (change) => path.set(pathOf(change.url)));

/** The path the hub shows. */
export const route = () => path();

/** Shows the page at `to`, as an entry of its own in the browser's history. */
export function go(to: string) {
  const next = pathOf(to);
  if (next === path()) return;
  UrlScheme.setUrl(next, { history: "push" });
  path.set(next);
}
