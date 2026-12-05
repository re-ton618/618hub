import { computed, reduceMotion, Shader, shadersAvailable, signal, type Size, token, View, effect } from "nsh";
import { Popover } from "nsh/base";
import { Head } from "nsh/web";
import { APPS, GITHUB, type HubApp } from "./apps";
import { APP_SLOTS, BLACK_HOLE, HOVERED, OPEN, REST } from "./blackhole";
import { type AppHole, layout, orbit, turned } from "./scene";
import { Badge, BarIcon, PanelAction, PanelTitle, Strip, Tag, Wordmark } from "./ui";

/** A dot of the field and the line after it, in points. */
const DOT = 4;
/** The least an app's press target measures, however small its hole. */
const TARGET = 40;
/** The widest an app's badge gets: the slot its target and badge share. */
const SLOT = 128;
/** The light bent under an app's hole reaches this far under its centre,
 * in the hole's radii, and its badge hangs this far under that. */
const UNDER = 1.25;
const BADGE_DROP = 4;
/** How long the apps take to slow to a stop and to set off again, in
 * seconds. */
const EASE = 0.35;

/** The app whose panel is open, by slug. */
const opened = signal<string | null>(null);
/** The app the pointer is over, by slug. */
const hovered = signal<string | null>(null);

/** The hub: the top bar over the field, as the regions of a 618 window. */
export function Hub() {
  return (
    <View class="flex-1 gap-2 bg-background pt-[calc(env(safe-area-inset-top)+8px)] pr-[calc(env(safe-area-inset-right)+8px)] pb-[calc(env(safe-area-inset-bottom)+8px)] pl-[calc(env(safe-area-inset-left)+8px)] text-[11px] text-foreground">
      <Head title="The 618App" description="The 618 apps, in orbit around TON 618." />
      <View class="h-10 shrink-0 flex-row border border-border bg-card">
        <Wordmark class="border-r border-border">The 618App</Wordmark>
        <View class="min-w-0 flex-1" />
        <BarIcon mark="github" label="GitHub" href={GITHUB} testID="github" class="border-l border-border" />
      </View>
      <View class="min-h-0 flex-1 border border-border">
        <Field />
      </View>
    </View>
  );
}

/** The black hole, with each app a small hole going around it. */
function Field() {
  const size = signal<Size>({ width: 0, height: 0 });
  const scene = computed(() => layout(size()));
  // How far around their orbit the apps have gone, in radians.
  const turn = signal(0);
  const holes = computed(() => orbit(scene(), APPS.length, turn()));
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
  const lit = (app: HubApp) => (opened() === app.slug ? OPEN : hovered() === app.slug ? HOVERED : REST);
  return (
    <Shader
      source={BLACK_HOLE}
      paused={reduceMotion()}
      uniforms={{
        ink: [token("background"), token("border"), token("text-faint"), token("muted-foreground"), token("foreground")],
        accent: token("primary"),
        apps: APPS.slice(0, APP_SLOTS).map((app, index) => {
          const hole = holes()[index];
          return [hole.x, hole.y, hole.radius, lit(app)];
        }),
        spots: APPS.slice(0, APP_SLOTS).map((_, index) => [holes()[index].beside, holes()[index].away, 0, 0]),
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
        {(app, index) => <Hole app={app()} at={holes()[index()]} />}
      </Each>
    </Shader>
  );
}

/** An app in orbit: the press target over its hole, its name under it, and
 * the panel that hangs from them. */
function Hole(props: { app: HubApp; at: AppHole }) {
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

/** What an app is and where it goes: its name, what it does, where it
 * runs, then its links as the equal halves of the last row. */
function AppPanel(props: { app: HubApp; onClose: () => void }) {
  return (
    <View testID={`panel-${props.app.slug}`}>
      <PanelTitle title={props.app.name} onClose={props.onClose} />
      <Strip>{props.app.summary}</Strip>
      <View class="h-7 shrink-0 flex-row items-center gap-2 border-t border-border px-2.5">
        <Each of={props.app.platforms}>{(platform) => <Tag>{platform()}</Tag>}</Each>
      </View>
      <View class="h-[37px] shrink-0 flex-row border-t border-border">
        <If when={props.app.app}>
          {(href) => <PanelAction main label="Visit app" href={href()} testID={`visit-${props.app.slug}`} />}
        </If>
        <If when={props.app.github}>
          {(href) => (
            <PanelAction
              label="Visit GitHub"
              href={href()}
              testID={`github-${props.app.slug}`}
              class={props.app.app ? "border-l border-border" : ""}
            />
          )}
        </If>
      </View>
    </View>
  );
}
