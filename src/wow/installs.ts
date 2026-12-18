// The WoW installs the 618wow's preview can open, the one open at first
// first: a flavor each, with its addons. The addons are real ones, but
// their versions, what they changed and how they stand are made up here;
// nothing is read from a site or a disk.

/** The sites an addon is updated from, by the tag its row shows. */
export type Source = "CURSE" | "WAGO" | "WOWI" | "GITHUB" | "TUKUI";

/** What the detail region names each site. */
export const SOURCE_NAMES: Record<Source, string> = {
  CURSE: "CurseForge",
  WAGO: "Wago",
  WOWI: "WoWInterface",
  GITHUB: "GitHub",
  TUKUI: "Tukui",
};

/** The sites that tell betas from releases: an addon of one has a
 * channel. */
export const CHANNELED: readonly Source[] = ["CURSE", "WAGO", "GITHUB"];

/** How finished a build must be to be offered, as the detail's picker
 * names each: the newest at or above it. */
export const CHANNELS = { stable: "Stable", beta: "Beta", alpha: "Alpha" } as const;
export type Channel = keyof typeof CHANNELS;

/** The channel an addon without one of its own follows: Settings'. */
export const DEFAULT_CHANNEL: Channel = "stable";

/** An addon as its TOC files and its site have it: the version installed,
 * the site's newest where it is newer, the site it comes from (none when
 * its TOC files name none and it was not recognised), the interfaces it
 * is made for, the folders of its download, what its TOC files say of it
 * and what its newest build changed. An `ignored` one is not checked. */
export interface Addon {
  id: string;
  name: string;
  version: string;
  latest?: string;
  source?: Source;
  author: string;
  interfaces: number[];
  folders: string[];
  notes?: string;
  changelog?: string;
  ignored?: boolean;
  /** Its own channel; none follows the default. */
  channel?: Channel;
}

/** A flavor of an install, as the bar's menu lists it: its flavor and
 * where the install is, the interfaces its client reports, and its addons
 * in the order they are found. */
export interface Install {
  flavor: string;
  root: string;
  interfaces: [number, number];
  addons: Addon[];
}

/** Where the installs are: Battle.net's own folder. */
const ROOT = "C:\\Program Files (x86)\\World of Warcraft";

const FOREVER: Install = {
  flavor: "Forever",
  root: ROOT,
  interfaces: [16000, 16999],
  addons: [
    {
      id: "elvui",
      name: "ElvUI",
      version: "v16.02",
      latest: "v16.05",
      source: "TUKUI",
      author: "Tukui Team",
      interfaces: [16001, 120001, 11508],
      folders: ["ElvUI", "ElvUI_Libraries", "ElvUI_Options"],
      notes: "A user interface replacement: unit frames, bars, bags, chat and the rest, in one addon.",
      changelog: "v16.05\n- Bags: sorting keeps the reagent bag apart\n- Unit frames: aura filters read the new spell ids\n- Fixed the minimap's ping on a resized frame",
    },
    {
      id: "bigwigs",
      name: "BigWigs",
      version: "v412.3",
      latest: "v413.0",
      source: "CURSE",
      author: "BigWigsMods",
      interfaces: [16001, 120001],
      folders: ["BigWigs", "BigWigs_Core", "BigWigs_Options", "BigWigs_Plugins"],
      notes: "Boss mods, with timers, warnings and sounds.",
      changelog: "v413.0\n- Timers for the new raid's last two bosses\n- Countdown voices: a quieter default\n- Fixed a nameplate bar that stayed after a wipe",
    },
    {
      id: "baganator",
      name: "Baganator",
      version: "794",
      latest: "801",
      source: "CURSE",
      author: "plusmouse",
      interfaces: [16001, 120001, 11508],
      folders: ["Baganator"],
      notes: "Bags, a bank and every character's items in one view.",
      changelog: "801\n- Search: 'boe' and 'bou' keywords\n- The warband bank opens in its own tab\n- Fixed a crash with an empty guild bank tab",
    },
    {
      id: "bartender4",
      name: "Bartender4",
      version: "4.17.4",
      source: "CURSE",
      author: "Nevcairiel",
      interfaces: [16001, 120001],
      folders: ["Bartender4"],
      notes: "Action bars, as you lay them out.",
    },
    {
      id: "dbm",
      name: "Deadly Boss Mods",
      version: "12.1.18",
      source: "CURSE",
      author: "DBM Team",
      interfaces: [16001, 120001],
      folders: ["DBM-Core", "DBM-StatusBarTimers", "DBM-Raids-Forever"],
      notes: "Warnings and timers for raid and dungeon bosses.",
    },
    {
      id: "details",
      name: "Details! Damage Meter",
      version: "#Details.20261128.14309",
      latest: "#Details.20261209.14322",
      source: "CURSE",
      author: "Details! Team",
      interfaces: [16001, 120001, 11508],
      folders: ["Details", "Details_DataStorage", "Details_EncounterDetails", "Details_Streamer"],
      notes: "Damage, healing and everything else counted per fight.",
      changelog: "#Details.20261209.14322\n- Plugins: the Encounter breakdown opens on the last pull\n- A death log line for absorbed hits\n- Fixed the overall data on a segment reset",
    },
    {
      id: "plater",
      name: "Plater Nameplates",
      version: "Plater-v642",
      latest: "Plater-v645",
      source: "WAGO",
      author: "Plater Team",
      interfaces: [16001, 120001],
      folders: ["Plater"],
      notes: "Nameplates, scriptable to the last pixel.",
      changelog: "Plater-v645\n- Mods: a cast target line\n- Profiles import from strings of v600 and newer\n- Fixed the threat color on pets",
    },
    {
      id: "questie",
      name: "Questie",
      version: "v11.12.0",
      latest: "v11.13.1",
      source: "GITHUB",
      author: "Questie Team",
      interfaces: [16001, 11508],
      folders: ["Questie"],
      notes: "Quests, their givers and their objectives on the map.",
      changelog: "v11.13.1\n- Forever: the new zone's quests and their starters\n- Tracker: a compact layout\n- Fixed a quest giver shown twice in Stormwind",
    },
    {
      id: "omnicc",
      name: "OmniCC",
      version: "11.2.6",
      source: "GITHUB",
      author: "tullamods",
      interfaces: [16001, 120001],
      folders: ["OmniCC", "OmniCC_Config"],
      notes: "Cooldown counts on everything.",
    },
    {
      id: "leatrix",
      name: "Leatrix Plus",
      version: "5.1.07",
      source: "WOWI",
      author: "Leatrix",
      interfaces: [16001],
      folders: ["Leatrix_Plus"],
      notes: "A hundred small things the game should do.",
    },
    {
      id: "tomtom",
      name: "TomTom",
      version: "v4.0.9",
      latest: "v4.1.0",
      source: "WOWI",
      author: "Cladhaire",
      interfaces: [16001, 120001, 11508],
      folders: ["TomTom"],
      notes: "Waypoints and an arrow to them.",
      changelog: "v4.1.0\n- /way takes a zone's map id\n- The arrow fades in combat\n- Fixed a waypoint lost on a loading screen",
    },
    {
      id: "auctionator",
      name: "Auctionator",
      version: "312",
      source: "CURSE",
      author: "Auctionator Team",
      interfaces: [16001, 120001, 11508],
      folders: ["Auctionator"],
      notes: "Shopping lists and quick selling at the auction house.",
    },
    {
      id: "masque",
      name: "Masque",
      version: "11.2.3",
      latest: "11.2.4",
      source: "CURSE",
      author: "StormFX",
      interfaces: [16001, 120001],
      folders: ["Masque"],
      notes: "Skins for buttons.",
      ignored: true,
    },
    {
      id: "savedinstances",
      name: "SavedInstances",
      version: "10.2.1",
      author: "SavedInstances Team",
      interfaces: [100206],
      folders: ["SavedInstances"],
      notes: "Lockouts, currencies and quests of every character.",
    },
  ],
};

const RETAIL: Install = {
  flavor: "Retail",
  root: ROOT,
  interfaces: [100000, 199999],
  addons: [
    {
      id: "raiderio",
      name: "Raider.IO",
      version: "v202612150600",
      latest: "v202612170600",
      source: "CURSE",
      author: "Raider.IO",
      interfaces: [120001],
      folders: ["RaiderIO", "RaiderIO_DB_US_M", "RaiderIO_DB_EU_M"],
      notes: "Mythic+ and raid progress on every tooltip.",
      changelog: "v202612170600\n- This week's scores and runs",
    },
    {
      id: "bigwigs",
      name: "BigWigs",
      version: "v413.0",
      source: "CURSE",
      author: "BigWigsMods",
      interfaces: [16001, 120001],
      folders: ["BigWigs", "BigWigs_Core", "BigWigs_Options", "BigWigs_Plugins"],
      notes: "Boss mods, with timers, warnings and sounds.",
    },
    {
      id: "mdt",
      name: "Mythic Dungeon Tools",
      version: "5.4.2",
      latest: "5.5.0",
      source: "GITHUB",
      author: "Nnoggie",
      interfaces: [120001],
      folders: ["MythicDungeonTools"],
      notes: "Routes for Mythic+, shared in a string.",
      changelog: "5.5.0\n- This season's dungeons and their pulls\n- Routes export to a link\n- Fixed a patrol drawn on the wrong floor",
    },
    {
      id: "cell",
      name: "Cell",
      version: "r262-release",
      source: "CURSE",
      author: "enderneko",
      interfaces: [120001],
      folders: ["Cell"],
      notes: "Raid frames, with indicators where you want them.",
    },
    {
      id: "details",
      name: "Details! Damage Meter",
      version: "#Details.20261209.14322",
      source: "CURSE",
      author: "Details! Team",
      interfaces: [16001, 120001, 11508],
      folders: ["Details", "Details_DataStorage", "Details_EncounterDetails"],
      notes: "Damage, healing and everything else counted per fight.",
    },
    {
      id: "platynator",
      name: "Platynator",
      version: "118",
      latest: "121",
      source: "WAGO",
      author: "plusmouse",
      interfaces: [120001],
      folders: ["Platynator"],
      notes: "Nameplates that are easy to set up.",
      changelog: "121\n- A focus target highlight\n- Fixed a cast bar that stayed after an interrupt",
    },
    {
      id: "betterbags",
      name: "BetterBags",
      version: "v0.3.41",
      source: "GITHUB",
      author: "Cidan",
      interfaces: [120001],
      folders: ["BetterBags"],
      notes: "Bags sorted into sections as you go.",
    },
    {
      id: "simc",
      name: "SimulationCraft",
      version: "1205-01",
      source: "WOWI",
      author: "SimulationCraft Team",
      interfaces: [120001],
      folders: ["Simulationcraft"],
      notes: "Your character as a SimulationCraft profile.",
    },
  ],
};

const CLASSIC_ERA: Install = {
  flavor: "Classic Era",
  root: ROOT,
  interfaces: [11000, 11999],
  addons: [
    {
      id: "questie",
      name: "Questie",
      version: "v11.13.1",
      source: "GITHUB",
      author: "Questie Team",
      interfaces: [16001, 11508],
      folders: ["Questie"],
      notes: "Quests, their givers and their objectives on the map.",
    },
    {
      id: "auctionator",
      name: "Auctionator",
      version: "312",
      source: "CURSE",
      author: "Auctionator Team",
      interfaces: [16001, 120001, 11508],
      folders: ["Auctionator"],
      notes: "Shopping lists and quick selling at the auction house.",
    },
    {
      id: "castbars",
      name: "ClassicCastbars",
      version: "v2.4.6",
      source: "CURSE",
      author: "wardz",
      interfaces: [11508],
      folders: ["ClassicCastbars", "ClassicCastbars_Options"],
      notes: "Cast bars on your target's and focus's frames.",
    },
    {
      id: "atlasloot",
      name: "AtlasLootClassic",
      version: "v2.4.12",
      source: "WOWI",
      author: "Hoizame",
      interfaces: [11508],
      folders: ["AtlasLootClassic", "AtlasLootClassic_DungeonsAndRaids", "AtlasLootClassic_Options"],
      notes: "What every boss drops.",
    },
    {
      id: "baganator",
      name: "Baganator",
      version: "801",
      source: "CURSE",
      author: "plusmouse",
      interfaces: [16001, 120001, 11508],
      folders: ["Baganator"],
      notes: "Bags, a bank and every character's items in one view.",
    },
  ],
};

/** Every install the preview has, the one open at first first. */
export const INSTALLS: Install[] = [FOREVER, RETAIL, CLASSIC_ERA];

/** What keeps `install` apart from the others. */
export const keyOf = (install: Install) => install.flavor;

/** What the bar's menu names `install` by: its flavor and where it is. */
export const labelOf = (install: Install) => `${install.flavor} · ${install.root}`;

/** The folder of `install`'s flavor, as its tooltip has it. */
export const folderOf = (install: Install) => `${install.root}\\_${install.flavor.toLowerCase().replace(/ /g, "_")}_`;
