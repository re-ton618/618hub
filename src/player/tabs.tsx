// What each of the 618player's tabs shows under its group's header, as
// the app lays it out: the lists of tracks, the queue, what is playing, the
// albums and the playlists. The tabs that are a whole tool of their own say
// that the preview leaves them out.

import { computed, Image, type JSX, Scroll, signal, Text, View } from "nsh";
import { Button, ContextMenu } from "nsh/base";
import {
  addToPlaylist,
  addToQueue,
  type Album,
  albums,
  chosenPlaylist,
  clearQueue,
  clock,
  type Column,
  coverOf,
  currentKey,
  currentTrack,
  type Entry,
  library,
  mostPlayed,
  moveEntry,
  newPlaylist,
  playEntry,
  playFrom,
  playlists,
  playlistTracks,
  playNext,
  queue,
  query,
  recentlyAdded,
  removeEntry,
  sort,
  sortBy,
  type Track,
  trackOf,
} from "./model";
import { Caption, ChromeButton, Header, MENU, MenuDivider, MenuMore, MenuRow, Notice, Tag } from "./ui";
import { Icon } from "../ui";
import { Visualizer } from "./visualizer";

/** A row of a list of tracks, its bottom line included, and the cover it
 * starts with: as large as the playback bar's. */
const ROW = 39;
const COVER = 38;
/** The artwork of what is playing, and of a playlist. */
const ARTWORK = 240;
const PLAYLIST_ARTWORK = 159;

// ── Columns ─────────────────────────────────────────────────────────────

const TITLES: Record<Column, string> = {
  title: "TITLE",
  artist: "ARTIST",
  album: "ALBUM",
  year: "YEAR",
  time: "TIME",
  added: "ADDED",
  plays: "PLAYS",
};

/** A column's width: a share of the free space, or fixed and right-aligned
 * (a few figures; a date, as wide as dates are written). */
const PORTION: Partial<Record<Column, number>> = { title: 5, album: 4, artist: 3 };
const FIXED: Partial<Record<Column, number>> = { year: 58, time: 58, plays: 58, added: 84 };

/** What the column tells of `track`. */
function told(column: Column, track: Track): string {
  switch (column) {
    case "time":
      return clock(track.seconds);
    case "added":
      return track.added;
    case "year":
    case "plays":
      return String(track[column]);
    default:
      return track[column];
  }
}

function Cell(props: { column: Column; children: JSX.Element }) {
  const fixed = FIXED[props.column];
  return fixed ? (
    <View class="h-full shrink-0 items-end justify-center overflow-hidden" style={{ width: fixed }}>
      {props.children}
    </View>
  ) : (
    <View class="h-full min-w-0 justify-center overflow-hidden" style={{ flexGrow: PORTION[props.column] ?? 1, flexShrink: 1, flexBasis: 0 }}>
      {props.children}
    </View>
  );
}

/** The cover a row starts with: that of `album`, or its empty room. */
function Cover(props: { album?: string }) {
  return (
    <View class="h-full shrink-0" style={{ width: COVER }}>
      <If when={coverOf(props.album)}>
        {(src) => <Image src={src()} style={{ width: COVER, height: COVER, objectFit: "cover" }} />}
      </If>
    </View>
  );
}

// ── A listing of tracks ─────────────────────────────────────────────────

/** A listing of tracks: its column titles over its rows. A press on a row
 * plays it from there; the secondary button opens the menu that queues it
 * or puts it in a playlist. Where the listing sorts, a press on a title
 * sorts by it. */
export function TrackList(props: { rows: () => readonly Track[]; columns: Column[]; sortable?: boolean }) {
  return (
    <View class="min-h-0 flex-1">
      <Header>
        <View class="h-full shrink-0" style={{ width: COVER }} />
        <View class="h-full min-w-0 flex-1 flex-row gap-3 px-2.5">
          <Each of={props.columns}>
            {(column) => (
              <Cell column={column()}>
                <If when={props.sortable} else={<Tag>{TITLES[column()]}</Tag>}>
                  <ColumnSort column={column()} />
                </If>
              </Cell>
            )}
          </Each>
        </View>
      </Header>
      <Scroll class="min-h-0 flex-1">
        <Each of={props.rows()} key={(track) => track.id}>
          {(track) => <TrackRow track={track()} rows={props.rows} columns={props.columns} />}
        </Each>
      </Scroll>
    </View>
  );
}

/** A column's title that sorts by it, the order the list is in marked. */
function ColumnSort(props: { column: Column }) {
  const over = signal(false);
  return (
    <Button
      onPress={() => sortBy(props.column)}
      accessibilityLabel={`Sort by ${TITLES[props.column].toLowerCase()}`}
      onMouseEnter={() => over.set(true)}
      onMouseLeave={() => over.set(false)}
      class="group h-full flex-row items-center gap-1 focus-visible:outline focus-visible:outline-ring"
    >
      <Tag class="text-muted-foreground group-hover:text-foreground">{TITLES[props.column]}</Tag>
      <If when={sort().by === props.column}>
        <Icon name={sort().descending ? "sortDescending" : "sortAscending"} size={8} tint={over() ? "foreground" : "muted-foreground"} />
      </If>
    </Button>
  );
}

function TrackRow(props: { track: Track; rows: () => readonly Track[]; columns: Column[] }) {
  const current = () => currentTrack()?.id === props.track.id;
  return (
    <ContextMenu
      popupClass={MENU}
      trigger={
        <Button
          onPress={() => playFrom(props.rows(), props.track.id)}
          accessibilityLabel={`${props.track.title}, ${props.track.artist}`}
          class={`flex-row border-b border-border transition-colors hover:bg-card active:bg-border ${current() ? "bg-card" : ""}`}
          style={{ height: ROW }}
        >
          <Cover album={props.track.album} />
          <View class="h-full min-w-0 flex-1 flex-row gap-3 px-2.5">
            <Each of={props.columns}>
              {(column, index) => (
                <Cell column={column()}>
                  <Text
                    class={`line-clamp-1 text-[12px] tabular-nums ${
                      current() ? "text-primary" : index() === 0 ? "text-foreground" : "text-muted-foreground"
                    }`}
                  >
                    {told(column(), props.track)}
                  </Text>
                </Cell>
              )}
            </Each>
          </View>
        </Button>
      }
    >
      <MenuRow label="Play Next" onSelect={() => playNext(props.track.id)} />
      <MenuRow label="Add to Queue" onSelect={() => addToQueue(props.track.id)} />
      <MenuDivider />
      <MenuMore label="Add to Playlist">
        <Each of={playlists()} key={(playlist) => playlist.id}>
          {(playlist) => <MenuRow label={playlist().name} onSelect={() => addToPlaylist(playlist().id, props.track.id)} />}
        </Each>
      </MenuMore>
    </ContextMenu>
  );
}

// ── The queue ───────────────────────────────────────────────────────────

const QUEUE_COLUMNS: Column[] = ["title", "artist", "album", "time"];

/** The Queue tab: what plays, in the order it plays, the current entry
 * marked as in the library. A press on a row plays it; its cells move it up
 * or down and remove it. */
function Queue() {
  return (
    <View class="min-h-0 flex-1">
      <Header>
        <View class="h-full shrink-0" style={{ width: COVER }} />
        <View class="h-full min-w-0 flex-1 flex-row gap-3 px-2.5">
          <View class="h-full w-8 shrink-0 items-end justify-center">
            <Tag>#</Tag>
          </View>
          <Each of={QUEUE_COLUMNS}>
            {(column, index) => (
              <Cell column={column()}>
                <View class="flex-row items-center gap-1.5">
                  <Tag>{TITLES[column()]}</Tag>
                  <If when={index() === 0}>
                    <Tag class="text-text-faint tabular-nums">{String(queue().length)}</Tag>
                  </If>
                </View>
              </Cell>
            )}
          </Each>
        </View>
        <View class="h-full shrink-0 items-center justify-center border-l border-border" style={{ width: ROW * 2 }}>
          <Tag>ORDER</Tag>
        </View>
        <ChromeButton icon="close" size={10} label="Clear queue" tone="danger" onPress={clearQueue} class="w-[39px] border-l border-border" />
      </Header>
      <If when={queue().length === 0}>
        <Notice>Nothing is queued. Press a track in the library to play it from there.</Notice>
      </If>
      <Scroll class="min-h-0 flex-1">
        <Each of={queue()} key={(entry) => entry.key}>
          {(entry, index) => <QueueRow entry={entry()} index={index()} />}
        </Each>
      </Scroll>
    </View>
  );
}

function QueueRow(props: { entry: Entry; index: number }) {
  const track = () => trackOf(props.entry.id);
  const current = () => currentKey() === props.entry.key;
  const key = () => props.entry.key;
  return (
    <View class={`flex-row border-b border-border ${current() ? "bg-card" : ""}`} style={{ height: ROW }}>
      <Button
        onPress={() => playEntry(key())}
        accessibilityLabel={track()?.title ?? "Unknown track"}
        class="h-full min-w-0 flex-1 flex-row transition-colors hover:bg-card active:bg-border"
      >
        <Cover album={track()?.album} />
        <View class="h-full min-w-0 flex-1 flex-row gap-3 px-2.5">
          <View class="h-full w-8 shrink-0 items-end justify-center">
            <Text class={`text-[12px] tabular-nums ${current() ? "text-primary" : "text-muted-foreground"}`}>{String(props.index + 1)}</Text>
          </View>
          <Each of={QUEUE_COLUMNS}>
            {(column, index) => (
              <Cell column={column()}>
                <Text
                  class={`line-clamp-1 text-[12px] tabular-nums ${
                    current() ? "text-primary" : index() === 0 ? "text-foreground" : "text-muted-foreground"
                  }`}
                >
                  {track() ? told(column(), track() as Track) : ""}
                </Text>
              </Cell>
            )}
          </Each>
        </View>
      </Button>
      <ChromeButton
        icon="sortAscending"
        size={10}
        label="Move up"
        tone="quiet"
        onPress={() => moveEntry(key(), props.index - 1)}
        class="w-[39px] border-l border-border hover:bg-card"
      />
      <ChromeButton
        icon="sortDescending"
        size={10}
        label="Move down"
        tone="quiet"
        onPress={() => moveEntry(key(), props.index + 1)}
        class="w-[39px] border-l border-border hover:bg-card"
      />
      <ChromeButton
        icon="close"
        size={10}
        label="Remove from queue"
        tone="danger"
        onPress={() => removeEntry(key())}
        class="w-[39px] border-l border-border hover:bg-card"
      />
    </View>
  );
}

// ── What is playing ─────────────────────────────────────────────────────

/** What is known of `track`, as Song Information lists it: its sections,
 * each a title over its fields, leaving out what there is nothing of. */
function sections(track: Track): { title: string; fields: [string, string][] }[] {
  return [
    {
      title: "TRACK",
      fields: [
        ["Title", track.title],
        ["Artist", track.artist],
        ["Album", track.album],
        ["Genre", track.genre],
        ["Year", String(track.year)],
        ["Track", `${track.number} of ${track.of}`],
        ["Length", clock(track.seconds)],
      ],
    },
    {
      title: "AUDIO",
      fields: [
        ["Codec", track.codec],
        ["Sample rate", track.sampleRate],
        ...(track.bitDepth ? [["Bit depth", `${track.bitDepth}-bit`] as [string, string]] : []),
        ["Channels", "Stereo"],
        ...(track.bitrate ? [["Bitrate", `${track.bitrate} kbps`] as [string, string]] : []),
      ],
    },
    {
      title: "FILE",
      fields: [
        ["Name", `${String(track.number).padStart(2, "0")} ${track.title}.${track.codec.toLowerCase()}`],
        ["Folder", `~/Music/${track.artist}/${track.album}`],
        ["Size", `${track.megabytes.toFixed(1)} MB`],
        ["Modified", track.added],
        ["Tags", "Read"],
      ],
    },
  ];
}

/** The format of `track` as its identity's last line has it. */
const formatOf = (track: Track) =>
  [track.codec, track.sampleRate, track.bitDepth ? `${track.bitDepth}-bit` : "", "Stereo"]
    .filter(Boolean)
    .join(" · ")
    .toUpperCase();

/** The artwork of what is playing, over its bottom line, or that there is
 * none. */
function Art(props: { album?: string }) {
  return (
    <View class="shrink-0 items-center justify-center border-b border-border" style={{ width: ARTWORK, height: ARTWORK + 1 }}>
      <If when={coverOf(props.album)} else={<Text class="text-[10px] text-text-faint">No artwork</Text>}>
        {(src) => <Image src={src()} accessibilityLabel="Album artwork" style={{ width: ARTWORK, height: ARTWORK, objectFit: "cover" }} />}
      </If>
    </View>
  );
}

/** A track's name, who it is by, its album and its format. */
function Identity(props: { track: Track }) {
  return (
    <View class="w-full shrink-0 gap-1 border-b border-border px-3 py-2.5">
      <Text class="line-clamp-1 text-[13px] font-semibold text-foreground">{props.track.title}</Text>
      <Text class="line-clamp-1 text-[12px] text-muted-foreground">{props.track.artist}</Text>
      <Text class="line-clamp-1 text-[12px] text-muted-foreground">{`${props.track.album} · ${props.track.year}`}</Text>
      <Caption class="text-[9px] tracking-[0.8px] text-muted-foreground">{formatOf(props.track)}</Caption>
    </View>
  );
}

/** A track's sections, each a title over its fields: a name in a fixed
 * column, then what it is, behind its left line. */
function Sections(props: { track: Track }) {
  return (
    <Scroll class="min-h-0 flex-1">
      <Each of={sections(props.track)} key={(section) => section.title}>
        {(section) => (
          <View class="w-full shrink-0">
            <Header class="items-center px-2.5">
              <Tag>{section().title}</Tag>
            </Header>
            <Each of={section().fields} key={(field) => field[0]}>
              {(field) => (
                <View class="h-[29px] w-full flex-row border-b border-border">
                  <View class="h-full w-[100px] shrink-0 justify-center px-2.5">
                    <Text class="line-clamp-1 text-[11px] text-muted-foreground">{field()[0]}</Text>
                  </View>
                  <View class="h-full min-w-0 flex-1 justify-center border-l border-border px-2.5">
                    <Text class="line-clamp-1 text-[11px] tabular-nums text-foreground">{field()[1]}</Text>
                  </View>
                </View>
              )}
            </Each>
          </View>
        )}
      </Each>
    </Scroll>
  );
}

/** The Now Playing tab: on the left what is playing, its artwork, name and
 * details; on the right its lyrics. */
function NowPlaying() {
  return (
    <View class="min-h-0 flex-1 flex-row">
      <View class="h-full shrink-0 overflow-hidden border-r border-border" style={{ width: ARTWORK + 1 }}>
        <Art album={currentTrack()?.album} />
        <If when={currentTrack()} else={<Notice>Nothing is playing.</Notice>}>
          {(track) => (
            <View class="min-h-0 flex-1">
              <Identity track={track()} />
              <Sections track={track()} />
            </View>
          )}
        </If>
      </View>
      <View class="h-full min-w-0 flex-1">
        <Header class="items-center justify-between px-2.5">
          <Tag>LYRICS</Tag>
        </Header>
        <Notice>
          {currentTrack()
            ? "No lyrics for this track. Add them to its tags, or put an .lrc file of the same name beside it."
            : "Nothing is playing."}
        </Notice>
      </View>
    </View>
  );
}

/** The Song Information tab: what is playing beside everything known of it. */
function SongInformation() {
  return (
    <If
      when={currentTrack()}
      else={<Notice>Nothing is playing. Press a track in the library to see its details here.</Notice>}
    >
      {(track) => (
        <View class="min-h-0 flex-1 flex-row">
          <View class="h-full shrink-0 overflow-hidden border-r border-border" style={{ width: ARTWORK + 1 }}>
            <Art album={track().album} />
            <Identity track={track()} />
          </View>
          <View class="h-full min-w-0 flex-1">
            <Sections track={track()} />
          </View>
        </View>
      )}
    </If>
  );
}

// ── Albums ──────────────────────────────────────────────────────────────

/** The least a tile's side is: the grid has as many columns as fit, and
 * they share the width. */
const LEAST_SIDE = 164;
/** A tile's name and artist under its cover, with their top line. */
const INFO = 47;

/** The Albums tab: the library's albums as a grid of covers. A press on one
 * plays it. */
function Albums() {
  const width = signal(0);
  const columns = computed(() => Math.max(1, Math.floor(width() / LEAST_SIDE)));
  const side = computed(() => width() / columns());
  return (
    <View
      class="min-h-0 flex-1"
      onLayout={({ bounds }) => {
        if (bounds.size.width !== width()) width.set(bounds.size.width);
      }}
    >
      <If when={albums().length === 0}>
        <Notice>
          {query().trim()
            ? "No albums match the search."
            : "No albums yet. Music tagged with an album shows here once it is in the library."}
        </Notice>
      </If>
      <If when={width() > 0}>
        <Scroll class="min-h-0 flex-1" contentClass="flex-row flex-wrap">
          <Each of={albums()} key={(album) => album.title}>
            {(album, index) => <Tile album={album()} side={side()} last={(index() + 1) % columns() === 0} />}
          </Each>
        </Scroll>
      </If>
    </View>
  );
}

function Tile(props: { album: Album; side: number; last: boolean }) {
  const playing = () => currentTrack()?.album === props.album.title;
  return (
    <Button
      onPress={() => playFrom(props.album.tracks, props.album.tracks[0].id)}
      accessibilityLabel={`${props.album.title}, ${props.album.artist}`}
      class={`border-b border-border transition-colors hover:bg-card active:bg-border focus-visible:outline focus-visible:-outline-offset-1 focus-visible:outline-ring ${
        props.last ? "" : "border-r"
      } ${playing() ? "bg-card" : ""}`}
      style={{ width: props.side, height: props.side + INFO }}
    >
      <View class="min-h-0 w-full flex-1 overflow-hidden bg-card">
        <If when={coverOf(props.album.title)}>{(src) => <Image src={src()} style={{ width: "100%", height: "100%", objectFit: "cover" }} />}</If>
      </View>
      <View class="w-full shrink-0 justify-center gap-[3px] border-t border-border px-2" style={{ height: INFO }}>
        <Text class={`line-clamp-1 text-[12px] font-medium ${playing() ? "text-primary" : "text-foreground"}`}>{props.album.title}</Text>
        <Text class="line-clamp-1 text-[10px] text-muted-foreground">{props.album.artist}</Text>
      </View>
    </Button>
  );
}

// ── Playlists ───────────────────────────────────────────────────────────

const PLAYLIST_COLUMNS: Column[] = ["title", "artist", "album", "year", "time"];

/** A figure of a playlist's header: its tag over it. */
function Stat(props: { label: string; value: string }) {
  return (
    <View class="gap-1">
      <Caption class="text-[9px] tracking-[0.8px] text-muted-foreground">{props.label}</Caption>
      <Text class="line-clamp-1 text-[12px] tabular-nums text-foreground">{props.value}</Text>
    </View>
  );
}

/** How long `seconds` is, as people say it: "48 min", "2 hr 13 min". */
function lasting(seconds: number) {
  const [hours, minutes] = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60];
  if (!hours) return minutes ? `${minutes} min` : `${seconds} sec`;
  return minutes ? `${hours} hr ${minutes} min` : `${hours} hr`;
}

/** The Playlists tab: the playlists in a column, the one chosen beside it
 * under its header, as a listing of its tracks. */
function Playlists() {
  const chosen = () => playlists().find((playlist) => playlist.id === chosenPlaylist());
  const years = () => {
    const all = playlistTracks().map((track) => track.year);
    if (!all.length) return "—";
    const [first, last] = [Math.min(...all), Math.max(...all)];
    return first === last ? String(first) : `${first} – ${last}`;
  };
  return (
    <View class="min-h-0 flex-1 flex-row">
      <View class="h-full w-[160px] shrink-0 border-r border-border bg-card">
        <View class="h-[29px] w-full shrink-0 flex-row border-b border-border">
          <View class="h-full flex-1 justify-center px-3">
            <Tag>PLAYLISTS</Tag>
          </View>
          <ChromeButton icon="add" size={10} label="New playlist" tone="quiet" onPress={newPlaylist} class="w-[29px] border-l border-border" />
        </View>
        <Scroll class="min-h-0 flex-1">
          <Each of={playlists()} key={(playlist) => playlist.id}>
            {(playlist) => (
              <Button
                onPress={() => chosenPlaylist.set(playlist().id)}
                selected={playlist().id === chosenPlaylist()}
                accessibilityLabel={`${playlist().name}, ${playlist().tracks.length} tracks`}
                class={`group h-[37px] w-full shrink-0 flex-row items-center gap-2 border-b border-border px-3 transition-colors hover:bg-background active:bg-border ${
                  playlist().id === chosenPlaylist() ? "bg-primary/10" : ""
                }`}
              >
                <Text
                  class={`line-clamp-1 min-w-0 flex-1 text-[11px] ${
                    playlist().id === chosenPlaylist() ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
                  }`}
                >
                  {playlist().name}
                </Text>
                <Text class="text-[10px] tabular-nums text-text-faint">{String(playlist().tracks.length)}</Text>
              </Button>
            )}
          </Each>
        </Scroll>
      </View>
      <View class="h-full min-w-0 flex-1">
        <View class="w-full shrink-0 flex-row border-b border-border" style={{ height: PLAYLIST_ARTWORK + 1 }}>
          <View class="h-full shrink-0 items-center justify-center border-r border-border" style={{ width: PLAYLIST_ARTWORK + 1 }}>
            <If when={coverOf(playlistTracks()[0]?.album)} else={<Text class="text-[10px] text-text-faint">No artwork</Text>}>
              {(src) => (
                <Image
                  src={src()}
                  accessibilityLabel="Playlist artwork"
                  style={{ width: PLAYLIST_ARTWORK, height: PLAYLIST_ARTWORK, objectFit: "cover" }}
                />
              )}
            </If>
          </View>
          <View class="h-full min-w-0 flex-1 justify-between px-4 py-3.5">
            <View class="w-full gap-1">
              <Caption class="text-[9px] tracking-[0.8px] text-muted-foreground">PLAYLIST</Caption>
              <Text class="line-clamp-1 text-[20px] font-semibold text-foreground">{chosen()?.name ?? ""}</Text>
            </View>
            <View class="w-full flex-row flex-wrap gap-7">
              <Stat label="TRACKS" value={String(playlistTracks().length)} />
              <Stat label="YEARS" value={years()} />
              <Stat label="DURATION" value={lasting(playlistTracks().reduce((sum, track) => sum + track.seconds, 0))} />
            </View>
          </View>
        </View>
        <If
          when={playlistTracks().length > 0}
          else={<Notice>This playlist is empty. Right-click a track and choose Add to Playlist to put it here.</Notice>}
        >
          <TrackList rows={playlistTracks} columns={PLAYLIST_COLUMNS} />
        </If>
      </View>
    </View>
  );
}

// ── Every tab ───────────────────────────────────────────────────────────

const LIBRARY_COLUMNS: Column[] = ["title", "artist", "album", "added"];
const RECENT_COLUMNS: Column[] = ["title", "artist", "album", "added", "time"];
const PLAYED_COLUMNS: Column[] = ["title", "artist", "album", "plays", "time"];

/** What the tab of `kind` shows under its group's header. */
export function Content(props: { kind: string }): JSX.Element {
  switch (props.kind) {
    case "library":
      return <TrackList rows={library} columns={LIBRARY_COLUMNS} sortable />;
    case "recently-added":
      return <TrackList rows={recentlyAdded} columns={RECENT_COLUMNS} />;
    case "most-played":
      return <TrackList rows={mostPlayed} columns={PLAYED_COLUMNS} />;
    case "albums":
      return <Albums />;
    case "playlists":
      return <Playlists />;
    case "now-playing":
      return <NowPlaying />;
    case "queue":
      return <Queue />;
    case "song-information":
      return <SongInformation />;
    case "visualizer":
      return <Visualizer />;
    default:
      return <Notice>This tab doesn't do anything in this preview, but I'm glad your trying it anyway :3</Notice>;
  }
}
