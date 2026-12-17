/** Where an app can run, by what its panel's title bar shows for each, in
 * the order it shows them. */
export const PLATFORMS = { web: "Web", desktop: "Desktop", mobile: "Mobile" } as const;
export type Platform = keyof typeof PLATFORMS;

/** One app in the hub: a star in orbit, and what its panel says. */
export interface HubApp {
  /** Names the app in test ids and state; never shown. */
  slug: string;
  name: string;
  /** What the app does, in one sentence. */
  summary: string;
  /** Where it runs, shown as marks in its panel's title bar. */
  platforms: Platform[];
  /** The app itself: its site, or its releases page. */
  app?: string;
  /** Its source. */
  github?: string;
  /** Its page in the hub, for an app that has one: its panel leads there. */
  page?: AppPage;
}

/** The systems an app's builds are for, by what its page's download info
 * names each and the platform it is, in the order it lists them. */
export const SYSTEMS = {
  windows: { name: "Windows", platform: "desktop", mark: "windows" },
  linux: { name: "Linux", platform: "desktop", mark: "linux" },
  android: { name: "Android", platform: "mobile", mark: "android" },
} as const satisfies Record<string, { name: string; platform: Platform; mark: Mark }>;
export type System = keyof typeof SYSTEMS;

/** The marks a build is shown with: its system's, or its distribution's. */
export type Mark = "windows" | "linux" | "debian" | "fedora" | "android";

/** An app's page in the hub: what the main panel shows at its path, over a
 * live preview of the app. */
export interface AppPage {
  /** The page's path in the hub. */
  path: string;
  /** What the app is, in a line beside its name. */
  tagline: string;
  /** The same, shorter, for a phone's head, which breaks it in two lines at
   * its first comma. */
  phoneTagline?: string;
  /** The builds it is installed from, the most usual first: what each is
   * and for what, where it is downloaded, the system it runs on, and its
   * mark where it is not the system's (a distribution's). */
  installs: { name: string; note: string; href: string; system: System; mark?: Mark }[];
}

/** Where the 618player's builds are. A build named with its version has no
 * address of its own that lasts, so it goes to the release's page. */
const PLAYER_RELEASE = "https://github.com/re-ton618/618player/releases/latest";

/** The 618 account, which the top bar links to. */
export const GITHUB = "https://github.com/re-ton618";

/** Every app the hub shows, in the order they start out around the orbit,
 * left to right. Adding one here is all a new app takes. */
export const APPS: HubApp[] = [
          {
            slug: "player",
            name: "618player",
            summary: "A fast and efficient music player for desktop and mobile.",
            platforms: ["desktop", "mobile"],
            app: PLAYER_RELEASE,
            github: "https://github.com/re-ton618/618player",
            page: {
              path: "/618player",
              tagline: "The infinitely dense with features, yet paradoxically lightweight music player.",
              phoneTagline: "Infinitely dense with features, but paradoxically lightweight.",
              installs: [
                { name: "Windows installer", note: ".exe · 20 MB", href: `${PLAYER_RELEASE}/download/618player-setup.exe`, system: "windows" },
                { name: "Windows portable", note: ".zip · 27 MB", href: PLAYER_RELEASE, system: "windows" },
                { name: "Linux archive", note: ".tar.gz · 16 MB", href: PLAYER_RELEASE, system: "linux" },
                { name: "Debian, Ubuntu", note: ".deb · 16 MB", href: PLAYER_RELEASE, system: "linux", mark: "debian" },
                { name: "Fedora, openSUSE", note: ".rpm · 16 MB", href: PLAYER_RELEASE, system: "linux", mark: "fedora" },
                { name: "Android", note: ".apk · 13 MB", href: PLAYER_RELEASE, system: "android" },
              ],
            },
          },
          {
            slug: "lock",
            name: "618 Lock",
            summary: "Player insights and hero analytics for Valve's Deadlock.",
            platforms: ["web"],
            app: "https://deadlock-buddy.vercel.app",
            github: "https://github.com/re-ton618/618lock",
          },
          {
            slug: "arena",
            name: "618 Arena",
            summary: "Live match lookup and player ratings for League of Legends' Arena mode.",
    platforms: ["web"],
    app: "https://618arena.lol",
    github: "https://github.com/re-ton618/618arena",
          },
          {
            slug: "lattice",
            name: "Lattice",
            summary: "A native, GPU-drawn trading terminal for desktop and the web.",
            platforms: ["desktop", "web"],
            app: "https://latticeterminal.com",
            github: "https://github.com/LatticeTrading/Lattice",
          },
            {
            slug: "git",
            name: "618 Git",
            summary: "The fastest and cutest Git client, because GitHub Desktop sucks.",
            platforms: ["desktop"],
            github: "https://github.com/re-ton618/618git",
          },
        ];
