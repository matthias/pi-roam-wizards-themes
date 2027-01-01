// How a person arranged their sidebar: groups of their own, what is pinned, and the order. Kept by the ids of what is in
// it, so a name that changes stays Pi Roam's business. What is gone stays in here unseen.

import { arr, obj, oneOf, opt, type Static, str } from "@earendil-works/pi-roam/v1";
import { sidebarPlugin } from "./plugin.ts";

export const LONGEST_GROUP_NAME = 60;
export const MOST_GROUPS = 30;
const MOST = 500;

const id = str({ min: 1, max: 128 });
const Order = oneOf("name", "recent");

const ArrangementSchema = obj({
	/** In their order. What is at the top of Pi Roam's own tree, a project or a chat, can be in one. */
	groups: arr(
		obj({ id, name: str({ min: 1, max: LONGEST_GROUP_NAME }), order: Order, items: arr(id, { max: MOST }) }),
		{ max: MOST_GROUPS },
	),
	/** The workspaces from Pi down to the pinned project, or to the place of the pinned thing. Chats are pinned by Pi Roam. */
	pins: arr(obj({ path: arr(id, { min: 1, max: 32 }), thing: opt(id) }), { max: MOST }),
	/** The rest: as projects with their chats in them, or all chats in one list. */
	view: oneOf("projects", "chats"),
	order: Order,
});
export type Arrangement = Static<typeof ArrangementSchema>;
export type Group = Arrangement["groups"][number];
export type Pin = Arrangement["pins"][number];
export type GroupOrder = Group["order"];

export const AS_IN_PI: Arrangement = { groups: [], pins: [], view: "projects", order: "name" };

export const SidebarArrangement = sidebarPlugin.preference<Arrangement>("arrangement", {
	version: 1,
	schema: ArrangementSchema,
	default: AS_IN_PI,
});

export const isPinOf = (pin: Pin, path: readonly string[], thing?: string) =>
	pin.thing === thing && pin.path.at(-1) === path.at(-1);

export const pin = (now: Arrangement, path: readonly string[], thing?: string): Arrangement =>
	now.pins.some((one) => isPinOf(one, path, thing))
		? now
		: { ...now, pins: [...now.pins, thing === undefined ? { path: [...path] } : { path: [...path], thing }] };

export const unpin = (now: Arrangement, path: readonly string[], thing?: string): Arrangement => ({
	...now,
	pins: now.pins.filter((one) => !isPinOf(one, path, thing)),
});

export const groupOf = (now: Arrangement, item: string): Group | undefined =>
	now.groups.find(({ items }) => items.includes(item));

/** Into a group, or with `undefined` back to the rest. It is in one place only, so it is not pinned any more. */
export const move = (now: Arrangement, item: string, to: string | undefined): Arrangement => ({
	...now,
	pins: now.pins.filter((one) => !isPinOf(one, [item])),
	groups: now.groups.map((group) => {
		const others = group.items.filter((one) => one !== item);
		return { ...group, items: group.id === to ? [...others, item] : others };
	}),
});

export const addGroup = (now: Arrangement, group: Pick<Group, "id" | "name">): Arrangement =>
	now.groups.length >= MOST_GROUPS ? now : { ...now, groups: [...now.groups, { ...group, order: "name", items: [] }] };

export const changeGroup = (now: Arrangement, id: string, change: Partial<Omit<Group, "id">>): Arrangement => ({
	...now,
	groups: now.groups.map((group) => (group.id === id ? { ...group, ...change } : group)),
});

/** What was in it is among the rest again. */
export const removeGroup = (now: Arrangement, id: string): Arrangement => ({
	...now,
	groups: now.groups.filter((group) => group.id !== id),
});

/** One place up (-1) or down (1). */
export function shiftGroup(now: Arrangement, id: string, by: -1 | 1): Arrangement {
	const at = now.groups.findIndex((group) => group.id === id);
	const other = now.groups[at + by];
	const group = now.groups[at];
	if (!group || !other) return now;
	return { ...now, groups: now.groups.with(at, other).with(at + by, group) };
}
