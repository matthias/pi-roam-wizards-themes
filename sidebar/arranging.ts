// Changes of the arrangement, from wherever they come: a menu, a row's menu, a drop. Pi Roam's row menus run outside the
// components, so what they have to know is kept here by `ArrangingHold`.

import type { Context } from "@earendil-works/pi-roam/v1";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import { useAction } from "@earendil-works/pi-roam/v1/web";
import type { RailRow } from "@earendil-works/pi-roam/v1/web/coding";
import { usePreference } from "@earendil-works/pi-roam/v1/web/preferences";
import { useLayoutEffect, useSyncExternalStore } from "react";
import { type Arrangement, AS_IN_PI, addGroup, move, SidebarArrangement } from "./arrangement.ts";
import { SidebarGroups } from "./preference.ts";

type Change = (now: Arrangement) => Arrangement;

const shared: {
	now: Arrangement;
	isOn: boolean;
	save: ((next: Arrangement, ctx: Context) => Promise<unknown>) | undefined;
} = { now: AS_IN_PI, isOn: false, save: undefined };

/** Beside UX-reframe's sidebar, which has groups of its own, ours are away. */
const isAlone = () => document.querySelector("[data-ia-group]") === null;

export const arrangement = () => shared.now;
export const isArranging = () => shared.isOn && isAlone();

/** Changes right after each other build on one another, also before the first is saved. */
export async function arrange(change: Change, ctx: Context): Promise<void> {
	const before = shared.now;
	const next = change(before);
	if (next === before || shared.save === undefined) return;
	shared.now = next;
	try {
		await shared.save(next, ctx);
	} catch (error) {
		if (shared.now === next) shared.now = before;
		throw error;
	}
}

export function useArrange() {
	const action = useAction();
	return {
		error: action.error,
		arrange: (change: Change) => void action.overlap((ctx) => arrange(change, ctx)),
	};
}

export function ArrangingHold() {
	const [now, save] = usePreference(SidebarArrangement);
	const [isOn] = usePreference(SidebarGroups);
	useLayoutEffect(() => {
		shared.now = now;
		shared.isOn = isOn;
		shared.save = save;
	}, [now, isOn, save]);
	return null;
}

export const isChat = (row: RailRow) => row.kind === "workspace" && row.workspaceKind === SessionWorkspace.name;
/** At the top of the tree, right below Pi: what a group can have. */
export const isAtTop = (row: RailRow) => row.kind === "workspace" && row.path.length === 2;

/** A new id, also where the page isn't served securely and the browser has no `randomUUID`. */
const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

/** What is asked for now: the name of a group, or where a row should go. From wherever it is asked, one at a time. */
export type Asked =
	| { readonly kind: "name"; readonly group: string }
	| { readonly kind: "move"; readonly item: string };
let asked: Asked | undefined;
const watchers = new Set<() => void>();

export function ask(next: Asked | undefined): void {
	asked = next;
	for (const tell of watchers) tell();
}

export const useAsked = () =>
	useSyncExternalStore(
		(tell) => {
			watchers.add(tell);
			return () => watchers.delete(tell);
		},
		() => asked,
	);

/** A new group, with `item` in it, whose name is asked for right away. */
export async function makeGroup(name: string, ctx: Context, item?: string): Promise<void> {
	const id = newId();
	await arrange((now) => {
		const more = addGroup(now, { id, name });
		return item === undefined || more === now ? more : move(more, item, id);
	}, ctx);
	ask({ kind: "name", group: id });
}
