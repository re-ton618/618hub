// The hub's styled pieces, in the 618 style: blocks that fill their slot
// and meet edge to edge, square and flat, drawn only in the theme's roles.
// Lines are the blocks' own edges, given by whoever owns the seam.

import { Image, type JSX, signal, Text, token, View } from "nsh";
import { Button, Link, Select, type SelectItem } from "nsh/base";

/** What every pressable cell does: it fills on hover and press (the fills
 * are its surface's, so the caller names them), and shows the keyboard's
 * focus as a ring inside its box. */
const CELL =
  "group flex-row items-center justify-center transition-colors focus-visible:outline focus-visible:-outline-offset-1 focus-visible:outline-ring";

/** A cell of a bar: `background` on hover, `border` while pressed. */
const BAR_CELL = `${CELL} h-full shrink-0 hover:bg-background active:bg-border`;

/** A cell of a panel: `card` on hover, `border` while pressed. */
const PANEL_CELL = `${CELL} h-full hover:bg-card active:bg-border`;

/** The line glyphs: a 24 by 24 grid, square ends, one stroke. */
const GLYPHS = {
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  web: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.5 3.75 5.5 3.75 9S14.5 18.5 12 21M12 3C9.5 5.5 8.25 8.5 8.25 12S9.5 18.5 12 21"/>',
  desktop: '<path d="M3 4h18v12H3zM8 20h8M12 16v4"/>',
  mobile: '<path d="M7 2h10v20H7zM11 18h2"/>',
  settings:
    '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
} as const;

/** The marks of the places we link to: a 24 by 24 grid, filled. */
const MARKS = {
  github:
    '<path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/>',
} as const;

type Glyph = keyof typeof GLYPHS | keyof typeof MARKS;

const glyph = (name: Glyph) =>
  `data:image/svg+xml,${encodeURIComponent(
    name in MARKS
      ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">${MARKS[name as keyof typeof MARKS]}</svg>`
      : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter">${GLYPHS[name as keyof typeof GLYPHS]}</svg>`,
  )}`;

/** A glyph, `size` points square, in the color of the role `tint`. */
function Icon(props: { name: Glyph; size: number; tint: "foreground" | "muted-foreground" | "text-faint" }) {
  return (
    <Image
      src={glyph(props.name)}
      style={{ width: props.size, height: props.size, flexShrink: 0, pointerEvents: "none", tintColor: token(props.tint) }}
    />
  );
}

/** The wordmark: the leading cell of the top bar, and the page's heading. */
export function Wordmark(props: { children: string; class?: string }) {
  return (
    <View class={`h-full shrink-0 justify-center px-3 ${props.class ?? ""}`}>
      <Text role="header" accessibilityLevel={1} class="text-[14px] font-bold text-foreground">
        {props.children}
      </Text>
    </View>
  );
}

/** A fitted label cell of a bar that goes somewhere: 12pt muted text,
 * inset 12. The caller gives it its edge. */
export function BarLink(props: { label: string; href: string; testID: string; class?: string }) {
  return (
    <Link href={props.href} testID={props.testID} class={`${BAR_CELL} px-3 ${props.class ?? ""}`}>
      <Text class="line-clamp-1 text-[12px] text-muted-foreground group-hover:text-foreground">{props.label}</Text>
    </Link>
  );
}

/** A square icon cell of a bar that goes somewhere: the mark of where, 16pt,
 * muted until hovered. The caller gives it its edge. */
export function BarIcon(props: { mark: keyof typeof MARKS; label: string; href: string; testID: string; class?: string }) {
  const over = signal(false);
  return (
    <Link
      href={props.href}
      testID={props.testID}
      accessibilityLabel={props.label}
      onMouseEnter={() => over.set(true)}
      onMouseLeave={() => over.set(false)}
      class={`${BAR_CELL} w-10 ${props.class ?? ""}`}
    >
      <Icon name={props.mark} size={16} tint={over() ? "foreground" : "muted-foreground"} />
    </Link>
  );
}

/** A plain message strip: a full-width block that says one thing, in muted
 * 11pt text. The caller gives it the stack's line. */
export function Strip(props: { children: string; class?: string }) {
  return (
    <View class={`w-full shrink-0 px-2.5 py-[5px] ${props.class ?? ""}`}>
      <Text class="text-[11px] leading-[1.5] text-muted-foreground">{props.children}</Text>
    </View>
  );
}

/** A square icon cell of a bar that opens a panel (a popover's trigger):
 * its glyph, 16pt, muted until hovered or while the panel is `open`. The
 * caller gives it its edge. */
export function BarToggle(props: { glyph: keyof typeof GLYPHS; label: string; open: boolean; testID: string; class?: string }) {
  const over = signal(false);
  return (
    <View
      role="button"
      accessibilityLabel={props.label}
      accessibilityState={{ expanded: props.open, hasPopup: true }}
      testID={props.testID}
      onMouseEnter={() => over.set(true)}
      onMouseLeave={() => over.set(false)}
      class={`${BAR_CELL} w-10 ${props.open ? "bg-background" : ""} ${props.class ?? ""}`}
    >
      <Icon name={props.glyph} size={16} tint={over() || props.open ? "foreground" : "muted-foreground"} />
    </View>
  );
}

/** A badge over drawn content, the one thing that floats: a small bordered
 * box that names what is under it. It follows the hover of the `group` it
 * is in, and takes the accent while `lit`. */
export function Badge(props: { label: string; lit: boolean }) {
  return (
    <View
      class={`h-4 max-w-full shrink-0 justify-center border px-1.5 transition-colors ${
        props.lit ? "border-primary bg-card" : "border-border bg-card/60 group-hover:border-text-faint group-hover:bg-card"
      }`}
    >
      <Text
        class={`line-clamp-1 text-[10px] ${props.lit ? "text-primary" : "text-muted-foreground group-hover:text-foreground"}`}
      >
        {props.label}
      </Text>
    </View>
  );
}

/** A panel's title bar: 40 tall on `background` with the line under it,
 * the title, then a square cell for each of its `marks`, then its close
 * cell, each with a left edge. */
export function PanelTitle(props: {
  title: string;
  marks?: { glyph: keyof typeof GLYPHS; label: string; testID?: string }[];
  onClose: () => void;
}) {
  const over = signal(false);
  return (
    <View class="h-10 shrink-0 flex-row border-b border-border bg-background">
      <View class="h-full min-w-0 flex-1 justify-center px-2.5">
        <Text role="header" accessibilityLevel={2} class="line-clamp-1 text-[12px] font-bold text-foreground">
          {props.title}
        </Text>
      </View>
      <Each of={props.marks ?? []} key={(mark) => mark.glyph}>
        {(mark) => (
          <View
            role="image"
            accessibilityLabel={mark().label}
            testID={mark().testID}
            class="h-full w-10 shrink-0 items-center justify-center border-l border-border"
          >
            <Icon name={mark().glyph} size={14} tint="muted-foreground" />
          </View>
        )}
      </Each>
      <Button
        onPress={props.onClose}
        accessibilityLabel="Close"
        testID="panel-close"
        onMouseEnter={() => over.set(true)}
        onMouseLeave={() => over.set(false)}
        class={`${PANEL_CELL} w-10 shrink-0 border-l border-border`}
      >
        <Icon name="close" size={10} tint={over() ? "foreground" : "text-faint"} />
      </Button>
    </View>
  );
}

/** One of a panel's actions, each an equal share of their row, which goes
 * somewhere: its label in the text color, or in the accent for the `main`
 * one. The caller gives the second its left edge. */
export function PanelAction(props: { label: string; href: string; testID: string; main?: boolean; class?: string }) {
  return (
    <Link href={props.href} testID={props.testID} class={`${PANEL_CELL} min-w-0 flex-1 px-2.5 ${props.class ?? ""}`}>
      <Text class={`line-clamp-1 text-[11px] ${props.main ? "text-primary" : "text-foreground"}`}>{props.label}</Text>
    </Link>
  );
}

/** A settings row: its name in a fixed 78pt column, muted, then the cells
 * it holds, each with its left edge, filling the rest. */
export function LabelRow(props: { label: string; children: JSX.Element }) {
  return (
    <View class="h-9 w-full flex-row items-center">
      <View class="w-[78px] shrink-0 px-2.5">
        <Text class="line-clamp-1 text-[11px] text-muted-foreground">{props.label}</Text>
      </View>
      {props.children}
    </View>
  );
}

/** A square text cell of a settings row that does something: its glyph in
 * the text color, with its left edge. */
export function StepCell(props: { glyph: string; label: string; testID: string; onPress: () => void }) {
  return (
    <Button
      onPress={props.onPress}
      accessibilityLabel={props.label}
      testID={props.testID}
      class={`${PANEL_CELL} w-9 shrink-0 border-l border-border`}
    >
      <Text class="text-[11px] text-foreground">{props.glyph}</Text>
    </Button>
  );
}

/** A dropdown filling the rest of a settings row: it shows the chosen
 * item's title and a `▾`, lists `items` with the chosen one in the accent,
 * and calls `onChange` with a picked value. */
export function Dropdown(props: {
  items: SelectItem[];
  value: string;
  label: string;
  testID: string;
  onChange: (value: string) => void;
}) {
  const shown = () => props.items.find((item) => item.value === props.value)?.title ?? "";
  return (
    <Select
      items={props.items}
      value={props.value}
      onChange={(e) => {
        if (e.value !== null) props.onChange(e.value);
      }}
      accessibilityLabel={props.label}
      testID={props.testID}
      offset={1}
      margin={8}
      class="h-full min-w-0 flex-1 border-l border-border"
      popupClass="max-h-[320px] border border-border bg-popover py-1"
      itemClass="h-[30px] flex-row items-center px-2.5 text-[11px] text-foreground focus:bg-card selected:text-primary"
      trigger={
        <View class={`${CELL} size-full justify-start gap-1.5 px-2.5 hover:bg-card active:bg-border`}>
          <Text class="line-clamp-1 min-w-0 flex-1 text-[11px] text-foreground">{shown()}</Text>
          <Text class="text-[11px] text-text-faint">▾</Text>
        </View>
      }
    />
  );
}
