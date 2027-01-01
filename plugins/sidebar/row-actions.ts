// What the menu of a row has more: pin a project, a file, a board; and put a project or a chat in a group. Chats Pi Roam
// pins itself.

import { KeepIcon, KeepOffIcon } from "@earendil-works/pi-roam/v1/web";
import type { RailAction, RailRow } from "@earendil-works/pi-roam/v1/web/coding";
import { isPinOf, pin, unpin } from "./arrangement.ts";
import { arrange, arrangement, ask, isArranging, isAtTop, isChat } from "./arranging.ts";
import { FolderIcon } from "./icons.tsx";
import { messages } from "./messages.ts";
import { sidebarPlugin } from "./plugin.ts";

const thingOf = (row: RailRow) => (row.kind === "thing" ? row.thing : undefined);
const mayPin = (row: RailRow) => isArranging() && (row.kind === "thing" || (isAtTop(row) && !isChat(row)));
const isPinned = (row: RailRow) => arrangement().pins.some((one) => isPinOf(one, row.path, thingOf(row)));

export const ROW_ACTIONS: readonly RailAction[] = [
	{
		id: sidebarPlugin.id("pin"),
		title: messages.message("pin"),
		order: 2,
		icon: KeepIcon,
		appliesTo: (row) => mayPin(row) && !isPinned(row),
		run: (row, ctx) => arrange((now) => pin(now, row.path, thingOf(row)), ctx),
	},
	{
		id: sidebarPlugin.id("unpin"),
		title: messages.message("unpin"),
		order: 2,
		icon: KeepOffIcon,
		appliesTo: (row) => mayPin(row) && isPinned(row),
		run: (row, ctx) => arrange((now) => unpin(now, row.path, thingOf(row)), ctx),
	},
	{
		id: sidebarPlugin.id("group"),
		title: messages.message("moveToGroup"),
		order: 41,
		icon: FolderIcon,
		appliesTo: (row) => isArranging() && isAtTop(row),
		run: async (row) => ask({ kind: "move", item: row.workspace }),
	},
];
