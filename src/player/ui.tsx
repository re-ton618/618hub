// The 618player's styled controls, as its own `ui` module has them: cells
// as tall as their bar, borderless, filling on hover (`background`) and
// press (`border`); lines are the cells' own edges, given by whoever owns
// the seam. The preview draws with these so that it is the app's look, not
// the hub's.

import { type JSX, signal, Text, View, type ViewRef } from "nsh";
import { Button, MenuItem, MenuSeparator, Submenu } from "nsh/base";
import { type Glyph, Icon, type Tint } from "../ui";

/** The bars' cell look. */
const CHROME =
  "group h-full shrink-0 flex-row items-center justify-center transition-colors hover:bg-background active:bg-border focus-visible:outline focus-visible:-outline-offset-1 focus-visible:outline-ring";

/** The colors of a chrome cell's glyph: muted at rest (the accent's is the
 * accent throughout), then on hover the text color, or what the cell does:
 * removing, minimizing, maximizing. */
export type Tone = "quiet" | "accent" | "danger" | "warning" | "success";

const OVER: Record<Tone, Tint> = {
  quiet: "foreground",
  accent: "primary",
  danger: "destructive",
  warning: "warning",
  success: "success",
};

const tintOf = (tone: Tone, over: boolean): Tint => (over ? OVER[tone] : tone === "accent" ? "primary" : "muted-foreground");

/** A square, borderless cell of the bars and the tab strip, showing `icon`.
 * The caller sets its width and its edge. */
export function ChromeButton(props: {
  icon: Glyph;
  size: number;
  label: string;
  tone: Tone;
  onPress: () => void;
  testID?: string;
  class?: string;
}) {
  const over = signal(false);
  return (
    <Button
      onPress={props.onPress}
      accessibilityLabel={props.label}
      testID={props.testID}
      onMouseEnter={() => over.set(true)}
      onMouseLeave={() => over.set(false)}
      class={`${CHROME} ${props.class ?? ""}`}
    >
      <Icon name={props.icon} size={props.size} tint={tintOf(props.tone, over())} />
    </Button>
  );
}

/** A `ChromeButton`'s look with no press of its own: the trigger of a menu,
 * or a window button, which the preview's window has no use for. */
/** A `ChromeButton`'s look with no press of its own: the trigger of a menu,
 * or a window button, which the preview's window has no use for. `mark` is
 * given its view, to find where it is. */
export function ChromeGlyph(props: { icon: Glyph; size: number; label: string; tone: Tone; class?: string; mark?: (view: ViewRef) => void }) {
  const over = signal(false);
  return (
    <View
      ref={props.mark}
      role="button"
      accessibilityLabel={props.label}
      onMouseEnter={() => over.set(true)}
      onMouseLeave={() => over.set(false)}
      class={`${CHROME} ${props.class ?? ""}`}
    >
      <Icon name={props.icon} size={props.size} tint={tintOf(props.tone, over())} />
    </View>
  );
}

/** A fitted label cell of a bar that opens a menu: 12pt muted text, inset 12. */
export function ChromeText(props: { label: string; class?: string }) {
  return (
    <View role="button" accessibilityLabel={props.label} class={`${CHROME} px-3 ${props.class ?? ""}`}>
      <Text class="line-clamp-1 text-[12px] text-muted-foreground group-hover:text-foreground">{props.label}</Text>
    </View>
  );
}

/** A small, semibold caption (times, the volume, a title's tag); the caller
 * gives it its size and color. */
export function Caption(props: { children: string; class?: string }) {
  return <Text class={`line-clamp-1 font-semibold ${props.class ?? ""}`}>{props.children}</Text>;
}

/** A title over a column or a section: a 10pt caption, spaced, muted unless
 * the caller says otherwise. */
export function Tag(props: { children: string; class?: string }) {
  return <Caption class={`text-[10px] tracking-[0.8px] ${props.class ?? "text-muted-foreground"}`}>{props.children}</Caption>;
}

/** A plain message strip with the line under it: a full-width block that
 * says one thing, in muted 11pt text. */
export function Notice(props: { children: string }) {
  return (
    <View class="w-full shrink-0 border-b border-border px-2.5 py-[5px]">
      <Text class="text-[11px] leading-[1.5] text-muted-foreground">{props.children}</Text>
    </View>
  );
}

/** The header of a list or a section: 28 and its bottom line, on `card`. */
export function Header(props: { children: JSX.Element; class?: string }) {
  return <View class={`h-[29px] shrink-0 flex-row border-b border-border bg-card ${props.class ?? ""}`}>{props.children}</View>;
}

/** A menu's panel: `popover` with one line around it. */
export const MENU = "min-w-[180px] border border-border bg-popover py-1";

/** A menu's row: 30 tall, inset 10. */
export const MENU_ROW = "h-[30px] flex-row items-center px-2.5 hover:bg-card focus:bg-card focus-visible:bg-card active:bg-border";

/** A row of a menu, which closes it and runs `onSelect`. */
export function MenuRow(props: { label: string; onSelect: () => void }) {
  return (
    <MenuItem onSelect={props.onSelect} class={MENU_ROW}>
      <Text class="line-clamp-1 text-[11px] text-popover-foreground">{props.label}</Text>
    </MenuItem>
  );
}

/** A row of a menu that opens the menu beside it; it ends with a chevron. */
export function MenuMore(props: { label: string; children: JSX.Element }) {
  return (
    <Submenu
      trigger={
        <View class={`${MENU_ROW} gap-2.5`}>
          <Text class="line-clamp-1 flex-1 text-[11px] text-popover-foreground">{props.label}</Text>
          <Text class="text-[11px] text-muted-foreground">›</Text>
        </View>
      }
    >
      {props.children}
    </Submenu>
  );
}

/** The line between groups of a menu's rows. */
export function MenuDivider() {
  return <MenuSeparator class="my-1 h-px bg-border" />;
}
