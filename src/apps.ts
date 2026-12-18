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
  /** What its FAQ asks and answers, in its order. */
  faq: { question: string; answer: string }[];
  /** How it stands against the apps it is used in place of, for an app
   * that is compared with them. */
  compare?: Comparison;
}

/** What an app's column says in a row of a comparison; `weak` where the
 * app falls short there, and with a `hint` of what it leaves out, said while
 * the pointer is over it. */
export interface Verdict {
  says: string;
  weak?: boolean;
  hint?: string;
}

/** An app beside the ones it is used in place of: the others' names, then a
 * row for each thing they are compared in, with what each column says of
 * it, the app's own first and then the others' in their order, and a note
 * of when that was so. */
export interface Comparison {
  others: string[];
  rows: { of: string; verdicts: Verdict[] }[];
  note: string;
}

/** A row of a comparison: a column given as plain text stands well. */
const row = (of: string, ...verdicts: (string | Verdict)[]): Comparison["rows"][number] => ({
  of,
  verdicts: verdicts.map((verdict) => (typeof verdict === "string" ? { says: verdict } : verdict)),
});

/** What a column that falls short says. */
const weak = (says: string, hint?: string): Verdict => ({ says, weak: true, hint });

/** What every app's FAQ ends with. */
const ASKED_OF_ALL: AppPage["faq"] = [
  {
    question: "When are you going to add XYZ feature?",
    answer: "Whenever you tell me.",
  },
  {
    question: "What if I don't like something?",
    answer: "I don't care. Download the source code and change it yourself. Do whatever you want.",
  },
];

/** Where the 618git's builds are, as the 618player's. */
const GIT_RELEASE = "https://github.com/re-ton618/618git/releases/latest";

/** Where the 618player's builds are. A build named with its version has no
 * address of its own that lasts, so it goes to the release's page. */
const PLAYER_RELEASE = "https://github.com/re-ton618/618player/releases/latest";

/** Where the 618wow's builds are, as the 618git's. */
const WOW_RELEASE = "https://github.com/re-ton618/618wow/releases/latest";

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
      faq: [
        {
          question: "Why'd you make this? I already have another music player that works fine.",
          answer: "I made it because I wanted it, and I like it.",
        },
        ...ASKED_OF_ALL,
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
    name: "618git",
    summary: "The fastest and cutest Git client, because GitHub Desktop sucks.",
    platforms: ["desktop"],
    app: GIT_RELEASE,
    github: "https://github.com/re-ton618/618git",
    page: {
      path: "/618git",
      tagline: "The fastest and cutest Git client, because GitHub Desktop sucks.",
      phoneTagline: "The fastest and cutest Git client, because GitHub Desktop sucks.",
      installs: [
        { name: "Windows installer", note: ".exe · 14 MB", href: `${GIT_RELEASE}/download/618git-setup.exe`, system: "windows" },
        { name: "Windows portable", note: ".zip · 19 MB", href: GIT_RELEASE, system: "windows" },
        { name: "Linux archive", note: ".tar.gz · 8 MB", href: GIT_RELEASE, system: "linux" },
        { name: "Debian, Ubuntu", note: ".deb · 8 MB", href: GIT_RELEASE, system: "linux", mark: "debian" },
        { name: "Fedora, openSUSE", note: ".rpm · 8 MB", href: GIT_RELEASE, system: "linux", mark: "fedora" },
      ],
      faq: [
        {
          question: "Why'd you make this? I already have another Git client that works fine.",
          answer: "Mine didn't. GitHub Desktop sucks, so I made the one I wanted, and I like it.",
        },
        {
          question: "Do I need Git installed?",
          answer: "Yes. It runs the Git on your machine, 2.31 or newer, so your config, hooks, credentials and signing all apply.",
        },
        ...ASKED_OF_ALL,
      ],
      compare: {
        others: ["GitHub Desktop", "GitKraken"],
        rows: [
          row("Price", "Free", "Free", weak("Paid*", "For private repos")),
          row("Open source", "Yes", "Yes", weak("No")),
          row("RAM in use", "81 MB", weak("782 MB"), weak("688 MB")),
          row("Windows installer", "14 MB", weak("289 MB"), weak("394 MB")),
          row("Built with", "Rust, native", weak("Electron"), weak("Electron")),
          row("Uses the Git you installed", "Yes", weak("No, ships its own"), weak("No, ships its own")),
          row("Linux builds", "Yes", weak("No"), "Yes"),
          row("macOS builds", weak("No"), "Yes", "Yes"),
          row("Commit graph", "Yes", weak("No"), "Yes"),
          row("Blame", "Yes", weak("No"), "Yes"),
          row("A file's history", "Yes", weak("No"), "Yes"),
          row("Staging single lines", "Yes", "Yes", "Yes"),
          row("Stashes", "Named, many", weak("One per branch"), "Named, many"),
          row("Pull requests", weak("No"), "Yes", "Yes"),
          row("AI bolted on", "No", weak("Copilot"), weak("GitKraken AI")),
        ],
        note: "* For private repos. RAM is each app with a repository open. As of December 2026: version 0.2.1, beside GitHub Desktop 4.0.1 and GitKraken Desktop 12.8.0.",
      },
    },
  },
  {
    slug: "wow",
    name: "618wow",
    summary: "The fastest and cutest WoW addon manager, because the CurseForge app sucks.",
    platforms: ["desktop"],
    app: WOW_RELEASE,
    github: "https://github.com/re-ton618/618wow",
    page: {
      path: "/618wow",
      tagline: "The fastest and cutest WoW addon manager, because the CurseForge app sucks.",
      phoneTagline: "The fastest and cutest WoW addon manager, because the CurseForge app sucks.",
      installs: [
        { name: "Windows installer", note: ".exe · 18 MB", href: `${WOW_RELEASE}/download/618wow-setup.exe`, system: "windows" },
        { name: "Windows portable", note: ".zip · 24 MB", href: WOW_RELEASE, system: "windows" },
      ],
      faq: [
        {
          question: "Why'd you make this? I already have another addon manager that works fine.",
          answer: "Mine didn't. The CurseForge app sucks, so I made the one I wanted, and I like it.",
        },
        {
          question: "Do I need a CurseForge or Wago account?",
          answer:
            "No. CurseForge, WoWInterface, GitHub and Tukui work without one. Wago wants your own API key; without it, an addon that's only on Wago is looked for on GitHub and WoWInterface instead.",
        },
        {
          question: "Is there a Linux version?",
          answer: "Not a download yet. Build it from source and it finds Battle.net under Wine or Bottles, or on a mounted Windows drive.",
        },
        ...ASKED_OF_ALL,
      ],
      compare: {
        others: ["CurseForge", "WowUp"],
        rows: [
          row("Price", "Free", "Free", "Free"),
          row(
            "Ads",
            "No",
            weak("Yes*", "Has ads; CurseForge Premium removes them for $2.99 a month"),
            weak("Yes*", "Has ads; a monthly Wago Patreon subscription removes them"),
          ),
          row("Open source", "Yes", weak("No"), "Yes"),
          row("RAM in use", "77 MB", weak("414 MB"), weak("2.9 GB")),
          row("Download size", "18 MB", weak("113 MB"), weak("104 MB")),
          row("Built with", "Rust, native", weak("Electron"), weak("Electron")),
          row(
            "CurseForge and Wago",
            { says: "Both*", hint: "Wago itself with a key from its Patreon; without one, its addons are found on GitHub and WoWInterface" },
            weak("CurseForge only"),
            weak("One per edition"),
          ),
          row("Command line", "Yes", weak("No"), weak("No")),
        ],
        note: "As of December 2026: version 1.5.1, beside the CurseForge app and WowUp 2.26.0.",
      },
    },
  },
];
