// The repositories the 618git's preview can open, the one open at first
// first: the 618 apps' own.

import type { Repository } from "./repo";
import { GIT } from "./repos/git";
import { HUB } from "./repos/hub";
import { PLAYER } from "./repos/player";

export const REPOSITORIES: Repository[] = [GIT, PLAYER, HUB];
