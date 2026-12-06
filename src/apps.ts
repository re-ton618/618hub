/** Where an app can run, by what its panel's title bar shows for each, in
 * the order it shows them. */
export const PLATFORMS = { web: "Web", desktop: "Desktop", mobile: "Mobile" } as const;
export type Platform = keyof typeof PLATFORMS;

/** One app in the hub: a mini black hole in orbit, and what its panel says. */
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
}

/** The 618 account, which the top bar links to. */
export const GITHUB = "https://github.com/re-ton618";

/** Every app the hub shows, in the order they start out around the orbit,
 * left to right. Adding one here is all a new app takes. */
export const APPS: HubApp[] = [
          {
            slug: "player",
            name: "618 Player",
            summary: "A fast and efficient music player for desktop and mobile.",
            platforms: ["desktop", "mobile"],
            app: "https://github.com/re-ton618/618player/releases/latest",
            github: "https://github.com/re-ton618/618player",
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
