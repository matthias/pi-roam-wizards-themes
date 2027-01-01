// The web side of all parts, written by scripts/joined.ts in the source.

import { together } from "./kit/together.ts";
import themes from "./themes-web.tsx";
import sidebar from "./sidebar/web.tsx";
import avatar from "./avatar/web.tsx";
import backgrounds from "./backgrounds/web.tsx";

export default together([themes, sidebar, avatar, backgrounds]);
