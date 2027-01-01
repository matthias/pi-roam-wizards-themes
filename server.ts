// The server side of all parts, written by scripts/joined.ts in the source.

import { together } from "./kit/together.ts";
import themes from "./themes-server.ts";
import sidebar from "./sidebar/server.ts";
import avatar from "./avatar/server.ts";
import backgrounds from "./backgrounds/server.ts";

export default together([themes, sidebar, avatar, backgrounds]);
