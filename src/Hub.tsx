import { computed, effect, reduceMotion, Shader, shadersAvailable, signal, type Size, token, View, windowSize } from "nsh";
import { Popover } from "nsh/base";
import { Head } from "nsh/web";
import { APPS, GITHUB, type HubApp, type Platform, PLATFORMS } from "./apps";
import { APP_SLOTS, BLACK_HOLE, FLAG_STRIPES, HOVERED, OPEN, REST } from "./blackhole";
import { type AppStar, layout, orbit, turned } from "./scene";
import { activeTheme, chooseTheme, stepTheme, THEMES, themeOf } from "./themes";
import { Badge, BarBack, BarIcon, BarSearch, BarToggle, Dropdown, LabelRow, PanelAction, PanelTitle, StepCell, Strip, Wordmark } from "./ui";
import { AppPage, PagedApp } from "./AppPage";
import { go, route } from "./route";

/** A dot of the field and the line after it, in points. */
const DOT = 4;
/** The least an app's press target measures, however small its star. */
const TARGET = 40;
/** The widest an app's badge gets: the slot its target and badge share. */
const SLOT = 128;
/** An app's star and its corona reach this far under its centre, in the
 * star's radii, and its badge hangs this far under that. */
const UNDER = 1.25;
const BADGE_DROP = 4;
/** How long the apps take to slow to a stop and to set off again, in
 * seconds. */
const EASE = 0.35;

/** The app whose panel is open, by slug. */
const opened = signal<string | null>(null);
/** The app the pointer is over, by slug. */
const hovered = signal<string | null>(null);

/** The least the hub is, across, for its top bar's search to be centered at
 * its full width. */
const WIDE_BAR = 720;

/** What the top bar's search holds. Nothing reads it yet. */
const sought = signal("");

/** The hub: the top bar over the field, or over an app's page, as the
 * regions of a 618 window. The bar names what is under it, after the way
 * back from a page; its search is in the middle, between two sides that
 * share the room left. */
export function Hub() {
  // The app whose page the hub is at, if it is at one.
  const page = computed(() => APPS.find((app): app is PagedApp => app.page?.path === route()));
  // With room, the bar's two sides share what the search leaves, which
  // centers it; without, they are as wide as their cells and it has the rest.
  const wide = () => windowSize().width >= WIDE_BAR;
  return (
    <View class="flex-1 gap-2 bg-background pt-[calc(env(safe-area-inset-top)+8px)] pr-[calc(env(safe-area-inset-right)+8px)] pb-[calc(env(safe-area-inset-bottom)+8px)] pl-[calc(env(safe-area-inset-left)+8px)] text-[11px] text-foreground">
      <Head title="The 618App" description="The 618 apps, in orbit around TON 618." />
      <View class="h-10 shrink-0 flex-row border border-border bg-card">
        <View class={`h-full flex-row ${wide() ? "flex-1" : "shrink-0"}`}>
          <If when={page()}>
            <BarBack label="Back to The 618App" href="/" onOpen={() => go("/")} testID="back" class="border-r border-border" />
          </If>
          <Wordmark class="border-r border-border">{page()?.name ?? "The 618App"}</Wordmark>
        </View>
        <BarSearch
          value={sought()}
          placeholder={page() ? `Search ${page()?.name}` : "Search the 618 apps"}
          testID="search"
          fill={!wide()}
          onChange={(value) => sought.set(value)}
        />
        <View class={`h-full flex-row justify-end ${wide() ? "flex-1" : "shrink-0"}`}>
          <Settings />
          <BarIcon mark="github" label="GitHub" href={page()?.github ?? GITHUB} testID="github" class="border-l border-border" />
        </View>
      </View>
      <View class="min-h-0 flex-1 border border-border">
        {/* A page of its own for each app: another app's starts afresh. */}
        <If when={page()} else={<Field />}>
          {(app) => <Each of={[app().slug]}>{() => <AppPage app={app()} />}</Each>}
        </If>
      </View>
    </View>
  );
}

/** The black hole, with each app a star going around it. */
function Field() {
  const size = signal<Size>({ width: 0, height: 0 });
  const scene = computed(() => layout(size()));
  // How far around their orbit the apps have gone, in radians.
  const turn = signal(0);
  const stars = computed(() => orbit(scene(), APPS.length, turn()));
  // The apps go around unless the user asked for less motion, and slow to
  // a stop while a panel is open or the pointer is over one of them.
  effect(() => {
    if (reduceMotion()) return;
    let last: number | undefined;
    let pace = 0;
    let frame = requestAnimationFrame(function step(now: number) {
      const seconds = Math.min((now - (last ?? now)) / 1000, 0.1);
      last = now;
      const held = opened() !== null || hovered() !== null;
      pace += ((held ? 0 : 1) - pace) * (1 - Math.exp(-seconds / EASE));
      if (pace > 0.001) turn.set((turn() + turned(seconds * pace)) % (2 * Math.PI));
      frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  });
  const flag = computed(() => themeOf(activeTheme())?.flag ?? []);
  const lit = (app: HubApp) => (opened() === app.slug ? OPEN : hovered() === app.slug ? HOVERED : REST);
  return (
    <Shader
      source={BLACK_HOLE}
      paused={reduceMotion()}
      uniforms={{
        ink: [token("background"), token("border"), token("text-faint"), token("muted-foreground"), token("foreground")],
        accent: token("primary"),
        flag: Array.from({ length: FLAG_STRIPES }, (_, index) => flag()[index] ?? "#000000"),
        stripes: Math.min(flag().length, FLAG_STRIPES),
        apps: APPS.slice(0, APP_SLOTS).map((app, index) => {
          const star = stars()[index];
          return [star.x, star.y, star.radius, lit(app)];
        }),
        spots: APPS.slice(0, APP_SLOTS).map((_, index) => [stars()[index].beside, stars()[index].away, 0, 0]),
        center: [scene().center.x, scene().center.y],
        unit: scene().unit,
        tilt: scene().tilt,
        cell: DOT,
      }}
      onLayout={({ bounds }) => {
        const now = size();
        if (bounds.size.width !== now.width || bounds.size.height !== now.height) size.set(bounds.size);
      }}
      testID="field"
      class="flex-1 overflow-hidden bg-background"
    >
      <Each of={APPS} key={(app) => app.slug}>
        {(app, index) => <Star app={app()} at={stars()[index()]} />}
      </Each>
    </Shader>
  );
}

/** An app in orbit: the press target over its star, its name under it, and
 * the panel that hangs from them. */
function Star(props: { app: HubApp; at: AppStar }) {
  const slug = props.app.slug;
  const open = () => opened() === slug;
  const reach = () => Math.max(TARGET / 2, props.at.radius + DOT);
  return (
    <Popover
      open={open()}
      onOpenChange={(e) => {
        if (e.open) opened.set(slug);
        else if (opened() === slug) opened.set(null);
      }}
      offset={1}
      margin={8}
      style={{ position: "absolute", left: props.at.x - SLOT / 2, top: props.at.y - reach(), width: SLOT }}
      popupClass="w-[300px] border border-border bg-popover"
      trigger={
        <View
          role="button"
          accessibilityLabel={props.app.name}
          accessibilityState={{ expanded: open(), hasPopup: true }}
          testID={`app-${slug}`}
          onMouseEnter={() => hovered.set(slug)}
          onMouseLeave={() => {
            if (hovered() === slug) hovered.set(null);
          }}
          class="group max-w-full items-center self-center focus-visible:outline focus-visible:outline-ring"
        >
          <View class="items-center justify-center" style={{ width: reach() * 2, height: reach() * 2, marginBottom: props.at.radius * UNDER + BADGE_DROP - reach() }}>
            <If when={!shadersAvailable()}>
              <View class="size-2 rounded-full bg-muted-foreground" classList={{ "bg-primary": open() }} />
            </If>
          </View>
          <Badge label={props.app.name} lit={open()} />
        </View>
      }
    >
      <AppPanel app={props.app} onClose={() => opened.set(null)} />
    </Popover>
  );
}

/** What an app is and where it goes: its name and where it runs, what it
 * does, then its links as the equal halves of the last row. */
function AppPanel(props: { app: HubApp; onClose: () => void }) {
  const marks = (Object.keys(PLATFORMS) as Platform[])
    .filter((platform) => props.app.platforms.includes(platform))
    .map((platform) => ({ glyph: platform, label: `Runs on ${PLATFORMS[platform]}`, testID: `${platform}-${props.app.slug}` }));
  return (
    <View testID={`panel-${props.app.slug}`}>
      <PanelTitle title={props.app.name} marks={marks} onClose={props.onClose} />
      <Strip>{props.app.summary}</Strip>
      <View class="h-[37px] shrink-0 flex-row border-t border-border">
        <If
          when={props.app.page}
          else={
            <If when={props.app.app}>
              {(href) => <PanelAction main label="Visit app" href={href()} testID={`visit-${props.app.slug}`} />}
            </If>
          }
        >
          {(page) => (
            <PanelAction
              main
              label="Learn more"
              href={page().path}
              open={() => {
                props.onClose();
                go(page().path);
              }}
              testID={`learn-${props.app.slug}`}
            />
          )}
        </If>
        <If when={props.app.github}>
          {(href) => (
            <PanelAction
              label="Visit GitHub"
              href={href()}
              testID={`github-${props.app.slug}`}
              class={props.app.app || props.app.page ? "border-l border-border" : ""}
            />
          )}
        </If>
      </View>
    </View>
  );
}

/** The top bar's settings: a cell that opens the hub's preferences, which
 * so far is the theme: the previous theme, a dropdown of every theme
 * showing the current one, and the next theme. The steps wrap around at
 * either end of the list, and each change draws the hub in it at once. */
function Settings() {
  const open = signal(false);
  const items = THEMES.map((theme) => ({ value: theme.id, title: theme.name }));
  return (
    <Popover
      open={open()}
      onOpenChange={(e) => open.set(e.open)}
      placement="bottom"
      align="end"
      offset={1}
      margin={8}
      class="h-full border-l border-border"
      popupClass="w-[300px] border border-border bg-popover"
      trigger={<BarToggle glyph="settings" label="Settings" open={open()} testID="settings" />}
    >
      <View testID="panel-settings">
        <PanelTitle title="Settings" onClose={() => open.set(false)} />
        <LabelRow label="Theme">
          <StepCell glyph="‹" label="Previous theme" testID="theme-previous" onPress={() => stepTheme(-1)} />
          <Dropdown items={items} value={activeTheme()} label="Theme" testID="theme" onChange={chooseTheme} />
          <StepCell glyph="›" label="Next theme" testID="theme-next" onPress={() => stepTheme(1)} />
        </LabelRow>
      </View>
    </Popover>
  );
}
