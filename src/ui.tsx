// The hub's styled pieces, in the 618 style: blocks that fill their slot
// and meet edge to edge, square and flat, drawn only in the theme's roles.
// Lines are the blocks' own edges, given by whoever owns the seam.

import { Image, signal, Text, token, View } from "nsh";
import { Button, Link } from "nsh/base";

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
} as const;

const glyph = (name: keyof typeof GLYPHS) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter">${GLYPHS[name]}</svg>`,
  )}`;

/** A glyph, `size` points square, in the color of the role `tint`. */
function Icon(props: { name: keyof typeof GLYPHS; size: number; tint: "foreground" | "muted-foreground" | "text-faint" }) {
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

/** A plain message strip: a full-width block that says one thing, in muted
 * 11pt text. The caller gives it the stack's line. */
export function Strip(props: { children: string; class?: string }) {
  return (
    <View class={`w-full shrink-0 px-2.5 py-[5px] ${props.class ?? ""}`}>
      <Text class="text-[11px] leading-[1.5] text-muted-foreground">{props.children}</Text>
    </View>
  );
}

/** A tag: 9pt, semibold, uppercase, letter-spaced. */
export function Tag(props: { children: string }) {
  return <Text class="text-[9px] font-semibold tracking-[0.8px] text-muted-foreground uppercase">{props.children}</Text>;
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
 * the title, then its close cell with a left edge. */
export function PanelTitle(props: { title: string; onClose: () => void }) {
  const over = signal(false);
  return (
    <View class="h-10 shrink-0 flex-row border-b border-border bg-background">
      <View class="h-full min-w-0 flex-1 justify-center px-2.5">
        <Text role="header" accessibilityLevel={2} class="line-clamp-1 text-[12px] font-bold text-foreground">
          {props.title}
        </Text>
      </View>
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
