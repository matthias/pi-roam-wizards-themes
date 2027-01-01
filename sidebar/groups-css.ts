// What a folded group of the sidebar hides (groups.tsx), and what is ours there or Pi Roam's. Beside UX-reframe's sidebar,
// which has groups too, ours are away.

import { sidebarPlugin } from "./plugin.ts";

const LIST = "[data-coding-browse]";
const REFRAMED = ":root:has([data-ia-group])";
const PLAIN = ":root:not(:has([data-ia-group]))";
const SECTION = (part: string) => `[data-coding-section="${part}"]`;
const OURS = (part: string) => SECTION(sidebarPlugin.id(part));
const HEADING = (group: string) => `[data-coding-section]:has([data-wizards-group="${group}"])`;
const FOLDED = (group: string) =>
	`:root:not(:has([data-ia-group], aside[data-collapsed])) ${LIST} > [data-coding-section]:has([data-wizards-group="${group}"][aria-expanded="false"])`;
const PINNED = SECTION("pi.coding.pinned-section");
const PROJECTS = SECTION("pi.coding.places");
const ARCHIVE = SECTION("pi.coding.archive-section");
const HEADINGS = [OURS("group-pinned"), OURS("group-projects"), OURS("group-more")].join(", ");
const CONTENTS = [OURS("pins"), OURS("groups"), OURS("rest")].join(", ");

/** Without pins there is no heading for them, and with nothing but the archive below it none for the rest. */
export const GROUPS_CSS = `${REFRAMED} ${LIST} > :is(${HEADINGS}, ${CONTENTS}),
aside[data-collapsed] ${LIST} :is(${HEADINGS}, [data-wizards-own] > h3),
${LIST}:not(:has([data-coding-pinned], [data-wizards-pins] [data-coding-item])) > ${HEADING("pinned")},
${LIST} > ${HEADING("more")}:not(:has(~ [data-coding-section]:not(:empty, ${ARCHIVE}))),
${PLAIN} ${LIST}:has([data-wizards-rest]) > ${PROJECTS},
${PLAIN} ${LIST}:has([data-wizards-group="pinned"]) [data-coding-pinned-label],
:root:not(:has(aside[data-collapsed])) [data-wizards-own][data-folded] > [data-wizards-own-rows] { display: none; }
${FOLDED("pinned")} ~ :is(${PINNED}, ${OURS("pins")}),
${FOLDED("projects")} ~ :is(${PROJECTS}, ${OURS("rest")}),
${FOLDED("more")} ~ [data-coding-section] { display: none; }
/* Pi Roam's pinned chats and what else is pinned are one list. */
${PLAIN} ${LIST}:has([data-wizards-pins]) [data-coding-pinned] > * { margin-block-end: 0; }
${LIST}:has([data-coding-pinned]) > ${OURS("pins")} { margin-block-start: calc(-1 * var(--semantic-dimension-space-gap-small)); }`;
