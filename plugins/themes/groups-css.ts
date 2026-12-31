// What a folded group of the sidebar hides (groups.tsx). Beside UX-reframe's sidebar, which has groups too, ours are away.

const LIST = "[data-coding-browse]";
const HEADING = (group: string) => `[data-coding-section]:has([data-wizards-group="${group}"])`;
const FOLDED = (group: string) =>
	`:root:not(:has([data-ia-group], aside[data-collapsed])) ${LIST} > [data-coding-section]:has([data-wizards-group="${group}"][aria-expanded="false"])`;
const PINNED = '[data-coding-section="pi.coding.pinned-section"]';
const PROJECTS = '[data-coding-section="pi.coding.places"]';
const ARCHIVE = '[data-coding-section="pi.coding.archive-section"]';

/** Without pins there is no heading for them, and with nothing but the archive below it none for the rest. */
export const GROUPS_CSS = `:root:has([data-ia-group]) ${LIST} > [data-coding-section]:has([data-wizards-group]),
aside[data-collapsed] ${LIST} > [data-coding-section]:has([data-wizards-group]),
${LIST}:not(:has([data-coding-pinned])) > ${HEADING("pinned")},
${LIST} > ${HEADING("more")}:not(:has(~ [data-coding-section]:not(:empty, ${ARCHIVE}))),
:root:not(:has([data-ia-group])) ${LIST}:has([data-wizards-group="pinned"]) [data-coding-pinned-label] { display: none; }
${FOLDED("pinned")} ~ ${PINNED},
${FOLDED("projects")} ~ ${PROJECTS},
${FOLDED("more")} ~ [data-coding-section] { display: none; }`;
