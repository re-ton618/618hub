/** One 618 app: a mini black hole in orbit, and what its panel says. */
export interface HubApp {
  /** Names the app in test ids and state; never shown. */
  slug: string;
  name: string;
  /** What the app does, in one sentence. */
  summary: string;
  /** Where it runs, shown as tags. */
  platforms: string[];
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
    platforms: ["Desktop", "Mobile"],
    app: "https://github.com/re-ton618/618player/releases/latest",
    github: "https://github.com/re-ton618/618player",
  },
  {
    slug: "lock",
    name: "618 Lock",
    summary: "Player insights and hero analytics for Valve's Deadlock.",
    platforms: ["Web"],
    app: "https://deadlock-buddy.vercel.app",
    github: "https://github.com/re-ton618/618lock",
  },
];
