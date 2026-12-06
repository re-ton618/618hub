import { mount } from "nsh";
// IBM Plex Mono, the theme's font (`theme.json` `font-sans`): each file is
// a weight of the one family.
import "./assets/fonts/ibm-plex-mono/IBMPlexMono-Regular.woff2";
import "./assets/fonts/ibm-plex-mono/IBMPlexMono-SemiBold.woff2";
import "./assets/fonts/ibm-plex-mono/IBMPlexMono-Bold.woff2";
import { Hub } from "./src/Hub";
import { restoreTheme } from "./src/themes";

void restoreTheme();
mount(Hub);
