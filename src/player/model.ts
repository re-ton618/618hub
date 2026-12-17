// What the 618player's preview knows and does: a library of real tracks'
// tags, the queue, a player that keeps time without a sound, and the lists the
// tabs show of them. It stands in for the app's own model, so the preview's
// controls have something to act on; nothing here is saved.

import { batch, computed, signal } from "nsh";

/** A track of the made-up library. */
export interface Track {
  id: number;
  title: string;
  artist: string;
  album: string;
  genre: string;
  year: number;
  /** Its place on its album, and how many the album has. */
  number: number;
  of: number;
  /** Its length, in seconds. */
  seconds: number;
  /** When its file was last changed, as the app writes dates. */
  added: string;
  /** The same, to order by: days since the first. */
  addedDay: number;
  plays: number;
  codec: string;
  sampleRate: string;
  bitDepth?: number;
  bitrate?: number;
  megabytes: number;
}

/** The library: the tracks played most in the author's own 618player,
 * as its tags have them. Only the tags: no sound of them ships, and their
 * covers are drawn here rather than taken from the records. */
export const TRACKS: Track[] = (
  [
    { title: "Ethereal", artist: "League of Legends", album: "DJ Sona", genre: "Electronic", year: 2015, number: 3, of: 3, seconds: 252, added: "Aug 4, 2026", addedDay: 1352, plays: 43, codec: "FLAC", sampleRate: "44.1 kHz", bitDepth: 16, bitrate: 563, megabytes: 17.1 },
    { title: "Ender Ember", artist: "MYTH & ROID", album: "Ender Ember", genre: "Anime", year: 2026, number: 1, of: 1, seconds: 241, added: "May 3, 2026", addedDay: 1259, plays: 47, codec: "FLAC", sampleRate: "48 kHz", bitDepth: 24, bitrate: 1945, megabytes: 56.1 },
    { title: "STYX HELIX", artist: "MYTH & ROID", album: "eYe's", genre: "Anime", year: 2017, number: 4, of: 14, seconds: 288, added: "May 3, 2026", addedDay: 1259, plays: 52, codec: "FLAC", sampleRate: "48 kHz", bitDepth: 24, bitrate: 1912, megabytes: 65.9 },
    { title: "HUMBLE.", artist: "Kendrick Lamar", album: "DAMN.", genre: "Hip-Hop/Rap", year: 2017, number: 8, of: 14, seconds: 177, added: "Aug 4, 2026", addedDay: 1352, plays: 31, codec: "FLAC", sampleRate: "44.1 kHz", bitDepth: 16, bitrate: 897, megabytes: 19.0 },
    { title: "a lot", artist: "21 Savage", album: "i am > i was", genre: "Hip-Hop/Rap", year: 2018, number: 1, of: 15, seconds: 288, added: "Aug 4, 2026", addedDay: 1352, plays: 28, codec: "FLAC", sampleRate: "44.1 kHz", bitDepth: 16, bitrate: 891, megabytes: 30.8 },
    { title: "The Intrepid", artist: "Akira Senju", album: "鋼の錬金術師 FULLMETAL ALCHEMIST Original Soundtrack 3", genre: "Soundtrack", year: 2010, number: 7, of: 7, seconds: 138, added: "Jul 11, 2026", addedDay: 1329, plays: 26, codec: "FLAC", sampleRate: "44.1 kHz", bitDepth: 16, bitrate: 831, megabytes: 13.9 },
    { title: "Time Go Fishing (from \"Project Hail Mary\")", artist: "Daniel Pemberton", album: "Project Hail Mary (Original Motion Picture Score)", genre: "Film Soundtracks", year: 2026, number: 28, of: 38, seconds: 429, added: "Jul 11, 2026", addedDay: 1329, plays: 24, codec: "FLAC", sampleRate: "48 kHz", bitDepth: 24, bitrate: 1509, megabytes: 77.8 },
    { title: "Titanium (feat. Sia)", artist: "David Guetta", album: "Nothing but the Beat 2.0", genre: "Dance", year: 2011, number: 1, of: 23, seconds: 245, added: "Jun 7, 2026", addedDay: 1294, plays: 22, codec: "FLAC", sampleRate: "44.1 kHz", bitDepth: 16, bitrate: 1053, megabytes: 30.9 },
    { title: "Party Rock Anthem", artist: "LMFAO", album: "Sorry For Party Rocking", genre: "Pop", year: 2011, number: 3, of: 10, seconds: 262, added: "Jun 7, 2026", addedDay: 1294, plays: 20, codec: "FLAC", sampleRate: "44.1 kHz", bitDepth: 16, bitrate: 1145, megabytes: 35.9 },
    { title: "Memento", artist: "nonoc", album: "TVアニメ「Re:ゼロから始める異世界生活」2nd seasonエンディングテーマ「Memento」", genre: "Soundtrack", year: 2020, number: 1, of: 4, seconds: 304, added: "May 3, 2026", addedDay: 1259, plays: 18, codec: "FLAC", sampleRate: "48 kHz", bitDepth: 24, bitrate: 1837, megabytes: 66.8 },
    { title: "Magia", artist: "Kalafina", album: "The Best Blue", genre: "Pop", year: 2008, number: 4, of: 15, seconds: 312, added: "May 3, 2026", addedDay: 1259, plays: 17, codec: "FLAC", sampleRate: "44.1 kHz", bitDepth: 16, bitrate: 1011, megabytes: 37.9 },
    { title: "Bloody Tears", artist: "Friedrich Habetler", album: "Bloody Tears", genre: "TV Series", year: 2018, number: 1, of: 1, seconds: 172, added: "May 3, 2026", addedDay: 1259, plays: 15, codec: "FLAC", sampleRate: "44.1 kHz", bitDepth: 16, bitrate: 932, megabytes: 19.3 },
    { title: "Alors on danse - Radio Edit", artist: "Stromae", album: "Cheese", genre: "French Music", year: 2010, number: 5, of: 12, seconds: 206, added: "May 3, 2026", addedDay: 1259, plays: 14, codec: "FLAC", sampleRate: "44.1 kHz", bitDepth: 16, bitrate: 924, megabytes: 22.8 },
    { title: "Headlock", artist: "Imogen Heap", album: "Speak for Yourself (Deluxe Version)", genre: "Pop", year: 2005, number: 1, of: 24, seconds: 215, added: "May 3, 2026", addedDay: 1259, plays: 13, codec: "FLAC", sampleRate: "44.1 kHz", bitDepth: 16, bitrate: 745, megabytes: 19.2 },
    { title: "Let It Happen", artist: "Tame Impala", album: "Currents", genre: "Psychedelic Rock", year: 2015, number: 1, of: 13, seconds: 467, added: "Nov 27, 2026", addedDay: 1467, plays: 7, codec: "FLAC", sampleRate: "44.1 kHz", bitDepth: 16, bitrate: 972, megabytes: 55.9 },
    { title: "115 - Remastered", artist: "Kevin Sherwood", album: "Origins (Original Game Soundtrack)", genre: "Soundtracks", year: 2013, number: 27, of: 30, seconds: 228, added: "May 3, 2026", addedDay: 1259, plays: 4, codec: "FLAC", sampleRate: "44.1 kHz", bitDepth: 16, bitrate: 1012, megabytes: 27.8 },
    { title: "In Love With Myself", artist: "Petite Meller, Kalman Chodakiewitz, Eli Shiffman", album: "Cyberpunk: Edgerunners 2 (Original Series Soundtrack)", genre: "Films/Games / Film Scores", year: 2026, number: 6, of: 8, seconds: 172, added: "Nov 25, 2026", addedDay: 1465, plays: 3, codec: "FLAC", sampleRate: "44.1 kHz", bitDepth: 24, bitrate: 1560, megabytes: 33.1 },
    { title: "Ram's Awakening", artist: "末廣健一郎", album: "TVアニメ「Re:ゼロから始める異世界生活 4th Season」オリジナルサウンドトラック", genre: "Soundtrack", year: 2026, number: 34, of: 39, seconds: 184, added: "Nov 26, 2026", addedDay: 1466, plays: 3, codec: "FLAC", sampleRate: "44.1 kHz", bitDepth: 16, bitrate: 909, megabytes: 20.3 },
    { title: "Nevada", artist: "Vicetone, Cozi Zuehlsdorff", album: "Nevada", genre: "Dance", year: 2016, number: 1, of: 1, seconds: 208, added: "Dec 13, 2026", addedDay: 1483, plays: 3, codec: "FLAC", sampleRate: "44.1 kHz", bitDepth: 16, bitrate: 996, megabytes: 26.5 },
    { title: "50 Ways to Say Goodbye", artist: "Train", album: "California 37", genre: "Pop", year: 2012, number: 5, of: 11, seconds: 247, added: "May 3, 2026", addedDay: 1259, plays: 1, codec: "FLAC", sampleRate: "44.1 kHz", bitDepth: 16, bitrate: 1076, megabytes: 31.9 },
    { title: "CLATTANOIA - penumbral", artist: "MYTH & ROID", album: "ENDING THEME FROM TV SERIES ”MADE IN ABYSS: THE GOLDEN CITY OF THE SCORCHING SUN” ENDLESS EMBRACE", genre: "Anime", year: 2022, number: 2, of: 4, seconds: 329, added: "May 3, 2026", addedDay: 1259, plays: 1, codec: "FLAC", sampleRate: "48 kHz", bitDepth: 24, bitrate: 1712, megabytes: 67.5 },
    { title: "Gold", artist: "EGOIST", album: "Gold", genre: "Anime", year: 2022, number: 1, of: 1, seconds: 176, added: "Jul 11, 2026", addedDay: 1329, plays: 1, codec: "FLAC", sampleRate: "48 kHz", bitDepth: 24, bitrate: 1988, megabytes: 42.0 },
    { title: "No Church In The Wild", artist: "JAŸ-Z", album: "Watch The Throne (Deluxe)", genre: "Hip-Hop/Rap", year: 2011, number: 1, of: 16, seconds: 272, added: "May 3, 2026", addedDay: 1259, plays: 1, codec: "FLAC", sampleRate: "44.1 kHz", bitDepth: 24, bitrate: 1543, megabytes: 50.4 },
    { title: "Opr", artist: "Gesaffelstein", album: "Conspiracy Pt.2", genre: "Techno", year: 2011, number: 2, of: 3, seconds: 233, added: "May 3, 2026", addedDay: 1259, plays: 1, codec: "FLAC", sampleRate: "44.1 kHz", bitDepth: 16, bitrate: 781, megabytes: 21.9 },
    { title: "Outside (feat. Ellie Goulding)", artist: "Calvin Harris, Ellie Goulding", album: "Motion", genre: "Dance", year: 2014, number: 6, of: 15, seconds: 227, added: "Jul 12, 2026", addedDay: 1329, plays: 1, codec: "FLAC", sampleRate: "44.1 kHz", bitDepth: 16, bitrate: 1052, megabytes: 28.8 },
    { title: "PANTA RHEI", artist: "MYTH & ROID", album: "MYTH & ROID ベストアルバム「MUSEUM-THE BEST OF MYTH & ROID-」", genre: "Anime", year: 2020, number: 13, of: 16, seconds: 197, added: "May 3, 2026", addedDay: 1259, plays: 1, codec: "FLAC", sampleRate: "48 kHz", bitDepth: 24, bitrate: 1927, megabytes: 45.7 },
    { title: "Poison - Hazbin Hotel Original Soundtrack", artist: "Blake Roman", album: "Poison (Hazbin Hotel Original Soundtrack)", genre: "TV Series", year: 2024, number: 1, of: 1, seconds: 127, added: "May 3, 2026", addedDay: 1259, plays: 1, codec: "FLAC", sampleRate: "44.1 kHz", bitDepth: 16, bitrate: 953, megabytes: 14.7 },
    { title: "Re: Gundam The Witch of Mercury (AERIAL 2.0)", artist: "赤い神Enryu", album: "Re: Gundam The Witch of Mercury", genre: "International Pop", year: 2023, number: 1, of: 3, seconds: 151, added: "May 3, 2026", addedDay: 1259, plays: 1, codec: "FLAC", sampleRate: "44.1 kHz", bitDepth: 16, bitrate: 740, megabytes: 13.5 },
    { title: "SymphonicSuite[AoT]Part2-6th:ThanksAT", artist: "澤野弘之", album: "「進撃の巨人」Season3 オリジナルサウンドトラック", genre: "Soundtrack", year: 2018, number: 15, of: 31, seconds: 239, added: "Nov 20, 2022", addedDay: 0, plays: 1, codec: "FLAC", sampleRate: "48 kHz", bitDepth: 24, bitrate: 2307, megabytes: 67.9 },
  ] satisfies Omit<Track, "id">[]
).map((track, at) => ({ id: at + 1, ...track }));

const BY_ID = new Map(TRACKS.map((track) => [track.id, track]));
export const trackOf = (id: number | null | undefined) => (id == null ? undefined : BY_ID.get(id));

/** The track that plays when none was chosen: the one played most. */
export const DEFAULT_TRACK = TRACKS.find((track) => track.title === "STYX HELIX") ?? TRACKS[0];

/** Seconds as a clock reads them: `m:ss`. */
export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds) % 60).padStart(2, "0")}`;

/** An album of the library: what its tile shows, and its cover. */
export interface Album {
  title: string;
  artist: string;
  year: number;
  tracks: Track[];
}

export const ALBUMS: Album[] = [...new Set(TRACKS.map((track) => track.album))].map((title) => {
  const tracks = TRACKS.filter((track) => track.album === title);
  return { title, artist: tracks[0].artist, year: tracks[0].year, tracks };
});

const svg = (ground: string, drawn: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" shape-rendering="crispEdges"><rect width="64" height="64" fill="${ground}"/>${drawn}</svg>`,
  )}`;

/** The inks of the drawn covers: a ground and two to draw with. */
const INKS = [
  ["#0b0b0d", "#f2a65a", "#f6d8ae"],
  ["#14213d", "#274690", "#fca311"],
  ["#d9b65d", "#7a5c14", "#f3e2a9"],
  ["#2b1b3d", "#ff5d8f", "#7b5ea7"],
  ["#102a2a", "#2ec4b6", "#cbf3f0"],
  ["#3d0c11", "#d62839", "#f7b801"],
  ["#e9e3d5", "#1d3557", "#e63946"],
  ["#1b1b1b", "#9ef01a", "#e0e0e0"],
];

/** What a cover may show, in its two inks, varied by `seed`. */
const MOTIFS: ((ink: string, other: string, seed: number) => string)[] = [
  (ink, other) =>
    `<circle cx="32" cy="32" r="15" fill="none" stroke="${ink}" stroke-width="5" shape-rendering="auto"/><rect x="6" y="31" width="52" height="2" fill="${other}"/>`,
  (ink, other, seed) =>
    `<circle cx="32" cy="74" r="36" fill="${ink}" shape-rendering="auto"/><rect x="${12 + (seed % 36)}" y="18" width="4" height="4" fill="${other}"/>`,
  (ink, other, seed) =>
    Array.from(
      { length: 7 },
      (_, i) => `<rect x="${8 + i * 7}" y="${18 + ((seed >> i) % 4) * 8}" width="3" height="64" fill="${i % 2 ? other : ink}"/>`,
    ).join(""),
  (ink, other, seed) =>
    Array.from(
      { length: 4 },
      (_, i) => `<rect x="8" y="${14 + i * 12}" width="${20 + ((seed >> (i * 3)) % 5) * 7}" height="6" fill="${i % 2 ? other : ink}"/>`,
    ).join(""),
];

/** A number of `text`'s own, the same each time: FNV-1a. */
const hash = (text: string) => {
  let h = 2166136261;
  for (const char of text) h = Math.imul(h ^ char.codePointAt(0)!, 16777619);
  return h >>> 0;
};

/** The albums' covers, drawn once each: flat, in few inks. */
const COVERS = new Map<string, string>();

/** The cover of `album`, as an image's source. */
export function coverOf(album: string | undefined) {
  if (!album) return undefined;
  let cover = COVERS.get(album);
  if (!cover) {
    const seed = hash(album);
    const [ground, ink, other] = INKS[seed % INKS.length];
    cover = svg(ground, MOTIFS[(seed >>> 8) % MOTIFS.length](ink, other, seed >>> 12));
    COVERS.set(album, cover);
  }
  return cover;
}

// ── The tabs ────────────────────────────────────────────────────────────

/** Every tab, by its panel's key, in the order the + menu offers them. */
export const KINDS = [
  ["library", "Library"],
  ["albums", "Albums"],
  ["artists", "Artists"],
  ["recently-added", "Recently Added"],
  ["most-played", "Most Played"],
  ["playlists", "Playlists"],
  ["now-playing", "Now Playing"],
  ["queue", "Queue"],
  ["song-information", "Song Information"],
  ["visualizer", "Visualizer"],
  ["settings", "Settings"],
] as const;

export type Kind = (typeof KINDS)[number][0];

const LABELS = new Map<string, string>(KINDS);
export const labelOf = (kind: string) => LABELS.get(kind) ?? kind;

/** The tab the keyboard would act on: the one pressed last. */
export const focus = signal<string | null>("library");

// ── The library's lists ─────────────────────────────────────────────────

/** A column of a list of tracks. */
export type Column = "title" | "artist" | "album" | "year" | "time" | "added" | "plays";

/** What the top bar's search holds. */
export const query = signal("");

/** The order the Library is in. */
export const sort = signal<{ by: Column; descending: boolean }>({ by: "added", descending: false });

/** Sorts the Library by `by`, the other way round when it already is. */
export function sortBy(by: Column) {
  const now = sort();
  sort.set({ by, descending: now.by === by && !now.descending });
}

const ORDER: Record<Column, (track: Track) => string | number> = {
  title: (track) => track.title.toLowerCase(),
  artist: (track) => track.artist.toLowerCase(),
  album: (track) => track.album.toLowerCase(),
  year: (track) => track.year,
  time: (track) => track.seconds,
  added: (track) => track.addedDay,
  plays: (track) => track.plays,
};

const found = computed(() => {
  const asked = query().trim().toLowerCase();
  if (!asked) return TRACKS;
  return TRACKS.filter((track) => `${track.title}\n${track.artist}\n${track.album}`.toLowerCase().includes(asked));
});

/** The Library: what the search finds, in the order chosen. */
export const library = computed(() => {
  const { by, descending } = sort();
  const key = ORDER[by];
  // Tracks of one key stay as their albums have them.
  return [...found()].sort((a, b) => {
    const [left, right] = [key(a), key(b)];
    const order = left < right ? -1 : left > right ? 1 : a.id - b.id;
    return descending && left !== right ? -order : order;
  });
});

/** Recently Added: the newest files first. */
export const recentlyAdded = computed(() => [...found()].sort((a, b) => b.addedDay - a.addedDay || a.id - b.id));

/** Most Played: the tracks played at all, the most first. */
export const mostPlayed = computed(() =>
  found()
    .filter((track) => track.plays > 0)
    .sort((a, b) => b.plays - a.plays || a.id - b.id),
);

/** The albums the search finds something of. */
export const albums = computed(() => {
  const shown = new Set(found().map((track) => track.album));
  return ALBUMS.filter((album) => shown.has(album.title));
});

// ── Playlists ───────────────────────────────────────────────────────────

export interface Playlist {
  id: number;
  name: string;
  tracks: number[];
}

export const playlists = signal<Playlist[]>([
  { id: 1, name: "Late drives", tracks: [19, 8, 25, 15, 13, 4] },
  { id: 2, name: "Deep work", tracks: [24, 1, 6, 16, 29, 7] },
]);

/** The playlist the Playlists tab shows, by id. */
export const chosenPlaylist = signal(1);

export const playlistTracks = computed(() => {
  const playlist = playlists().find((one) => one.id === chosenPlaylist());
  return (playlist?.tracks ?? []).flatMap((id) => trackOf(id) ?? []);
});

/** Makes an empty playlist and shows it. */
export function newPlaylist() {
  const id = Math.max(0, ...playlists().map((one) => one.id)) + 1;
  playlists.set([...playlists(), { id, name: `Playlist ${id}`, tracks: [] }]);
  chosenPlaylist.set(id);
}

/** Puts `track` at the end of playlist `id`, once. */
export function addToPlaylist(id: number, track: number) {
  playlists.set(
    playlists().map((one) => (one.id === id && !one.tracks.includes(track) ? { ...one, tracks: [...one.tracks, track] } : one)),
  );
}

// ── The queue and the player ────────────────────────────────────────────

/** An entry of the queue: a track, and a key of its own, as a track may be
 * queued twice. */
export interface Entry {
  key: number;
  id: number;
}

export type Repeat = "off" | "all" | "one";

let keys = 0;
const entry = (id: number): Entry => ({ key: ++keys, id });

export const queue = signal<Entry[]>([]);
/** The entry that plays, or would, by key. */
export const currentKey = signal<number | null>(null);
export const playing = signal(false);
/** How far into the current track the player is, in seconds. */
export const position = signal(0);
export const volume = signal(80);
export const shuffled = signal(false);
export const repeat = signal<Repeat>("off");

export const currentTrack = computed(() => trackOf(queue().find((one) => one.key === currentKey())?.id));

function start(key: number | null, play = true) {
  batch(() => {
    currentKey.set(key);
    position.set(0);
    playing.set(play && key !== null);
  });
}

/** Plays `id` from where it is in `listed`, which becomes the queue. */
export function playFrom(listed: readonly Track[], id: number) {
  const entries = listed.map((track) => entry(track.id));
  queue.set(entries);
  start(entries[listed.findIndex((track) => track.id === id)]?.key ?? null);
}

/** Plays the entry `key` of the queue. */
export const playEntry = (key: number) => start(key);

export function playPause() {
  if (currentKey() === null) {
    // Nothing was chosen: the library plays from the default track.
    playFrom(library(), (library().find((track) => track.id === DEFAULT_TRACK.id) ?? library()[0])?.id ?? DEFAULT_TRACK.id);
    return;
  }
  playing.set(!playing());
}

const place = () => queue().findIndex((one) => one.key === currentKey());

/** The entry after the current one: another at random while shuffled, the
 * first again after the last while all repeat; none once the queue ends. */
function following(): Entry | undefined {
  const entries = queue();
  const at = place();
  if (shuffled() && entries.length > 1) {
    const others = entries.filter((_, index) => index !== at);
    return others[Math.floor(Math.random() * others.length)];
  }
  return entries[at + 1] ?? (repeat() === "all" ? entries[0] : undefined);
}

export function next() {
  const to = following();
  if (to) start(to.key, playing());
}

/** Back to the track's start, or from its first seconds to the one before. */
export function previous() {
  const before = queue()[place() - 1];
  if (position() > 3 || !before) position.set(0);
  else start(before.key, playing());
}

/** Moves the position to `seconds`. */
export function seek(seconds: number) {
  const length = currentTrack()?.seconds ?? 0;
  position.set(Math.max(0, Math.min(seconds, length)));
}

/** The player's time passing: `seconds` more of the current track, then
 * what follows it. */
export function elapse(seconds: number) {
  const track = currentTrack();
  if (!playing() || !track) return;
  const at = position() + seconds;
  if (at < track.seconds) return position.set(at);
  if (repeat() === "one") return position.set(0);
  const to = following();
  if (to) start(to.key);
  else
    batch(() => {
      playing.set(false);
      position.set(0);
    });
}

export const toggleShuffle = () => shuffled.set(!shuffled());
export const stepRepeat = () => repeat.set(repeat() === "off" ? "all" : repeat() === "all" ? "one" : "off");
export const setVolume = (to: number) => volume.set(Math.max(0, Math.min(100, Math.round(to))));

/** Queues `id` right after what plays. */
export function playNext(id: number) {
  const entries = [...queue()];
  entries.splice(place() + 1, 0, entry(id));
  queue.set(entries);
  if (currentKey() === null) start(entries[0].key);
}

/** Queues `id` last. */
export function addToQueue(id: number) {
  queue.set([...queue(), entry(id)]);
  if (currentKey() === null) start(queue()[0].key);
}

/** Moves the entry `key` to place `to` of the queue. */
export function moveEntry(key: number, to: number) {
  const entries = [...queue()];
  const from = entries.findIndex((one) => one.key === key);
  if (from < 0 || to < 0 || to >= entries.length) return;
  entries.splice(to, 0, ...entries.splice(from, 1));
  queue.set(entries);
}

export function removeEntry(key: number) {
  if (key === currentKey()) {
    const to = queue()[place() + 1] ?? queue()[place() - 1];
    start(to?.key ?? null, playing());
  }
  queue.set(queue().filter((one) => one.key !== key));
}

export function clearQueue() {
  batch(() => {
    queue.set([]);
    start(null);
  });
}
