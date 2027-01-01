// Pi Roam's own tree, once for every group: each shows the part of it that is in the group, in the group's order. What is
// drawn stays Pi Roam's, with its menus, its folds and its links: only the top level of its model answers less.

import { Button, SideNavigation } from "@earendil-works/elanor-react";
import type { WorkspaceId } from "@earendil-works/pi-roam/v1";
import { ErrorLine, useAction, useMessages, useSelection } from "@earendil-works/pi-roam/v1/web";
import { type RailModel, type RailRow, RailRowView } from "@earendil-works/pi-roam/v1/web/coding";
import { usePreference } from "@earendil-works/pi-roam/v1/web/preferences";
import { useMemo } from "react";
import { type Arrangement, type Pin, SidebarArrangement } from "./arrangement.ts";
import styles from "./groups.module.css";
import { messages } from "./messages.ts";
import { RecentChats } from "./recent.ts";

/** What a group has of the top level: pinned, in a group by its id, or the rest. */
export type Part = "pinned" | "rest" | { readonly group: string };

const PI_TREE = "pi.coding.places";
/** One list for all of the sidebar, whatever page is open. */
const SCREEN = { screen: "wizards.sidebar" } as const;

const isPinnedChat = (row: RailRow) =>
	row.kind === "workspace" && row.presence.kind === "present" && row.presence.marks["pi.coding.pinned"] === true;

/** Where a row at the top is. */
function partOf(row: RailRow, { pins, groups }: Arrangement): string {
	if (isPinnedChat(row) || pins.some(({ path, thing }) => thing === undefined && path.at(-1) === row.workspace))
		return "pinned";
	return groups.find(({ items }) => items.includes(row.workspace))?.id ?? "rest";
}

/** Where a chat is that is in one list with all others. */
function placeOf(row: RailRow, now: Arrangement): string {
	const own = partOf(row, now);
	return own === "rest" ? partOf({ ...row, workspace: row.path[0] ?? row.workspace } as RailRow, now) : own;
}

const idOf = (part: Part) => (typeof part === "string" ? part : part.group);

const touched = (row: RailRow) =>
	row.kind === "workspace" && row.presence.kind === "present" ? row.presence.touchedAt : 0;

export function GroupTree({ root, model, part }: { root: WorkspaceId; model: RailModel; part: Part }) {
	const [{ groups, order }] = usePreference(SidebarArrangement);
	const own = typeof part === "string" ? undefined : groups.find(({ id }) => id === part.group);
	const wanted = part === "rest" ? order : (own?.order ?? "name");
	return wanted === "recent" ? (
		<RecentTree model={model} part={part} root={root} />
	) : (
		<Tree model={model} part={part} root={root} />
	);
}

/** A project is as recent as the last chat right in it. */
function RecentTree(props: { root: WorkspaceId; model: RailModel; part: Part }) {
	const chats = useSelection(RecentChats, { workspace: props.root, ...SCREEN });
	const rows = chats.kind === "ready" ? chats.rows : undefined;
	const last = useMemo(() => {
		const found = new Map<string, number>();
		for (const { parent, touchedAt } of rows ?? []) if (!found.has(parent)) found.set(parent, touchedAt);
		return found;
	}, [rows]);
	return <Tree {...props} last={last} />;
}

function Tree({
	root,
	model,
	part,
	last,
}: {
	readonly root: WorkspaceId;
	readonly model: RailModel;
	readonly part: Part;
	/** By project, for the order by time. */
	readonly last?: ReadonlyMap<string, number>;
}) {
	const [now] = usePreference(SidebarArrangement);
	const ours = useMemo((): RailModel => {
		const isTop = (path: readonly WorkspaceId[]) => path.length === model.rootPath.length;
		return {
			...model,
			level: (held) => {
				const level = model.level(held);
				if (!isTop(held.path)) return level;
				const isHere = (row: RailRow) => partOf(row, now) === idOf(part);
				const places = level.places.filter(isHere);
				const at = (row: RailRow) => Math.max(touched(row), last?.get(row.workspace) ?? 0);
				return {
					...level,
					// Pi Roam has its pinned chats in a list of its own.
					sessions: part === "pinned" ? [] : level.sessions.filter(isHere),
					places: last ? places.sort((one, other) => at(other) - at(one)) : places,
				};
			},
			// What is in Pi itself is shown once, with the rest.
			things: (workspace, path, listed, grouping) => {
				const things = model.things(workspace, path, listed, grouping);
				return part === "rest" || !isTop(path) || things.kind !== "ready"
					? things
					: { ...things, content: [], here: [], above: [], aboveCount: 0, hidden: [] };
			},
		};
	}, [model, now, part, last]);
	const PiTree = model.sections.find(({ part }) => part === PI_TREE)?.component;
	return PiTree ? <PiTree model={ours} root={root} /> : null;
}

/** All projects and chats at the top. */
export function useTop(root: WorkspaceId, model: RailModel): readonly RailRow[] | undefined {
	const held = model.source.useLevel(root, model.rootPath);
	if (held.kind !== "ready" || held.value.children === undefined) return undefined;
	const { places, sessions } = model.level(held.value);
	return [...places, ...sessions];
}

/** The rows a group has now. */
export function useRows(root: WorkspaceId, model: RailModel, part: Part): readonly RailRow[] | undefined {
	const [now] = usePreference(SidebarArrangement);
	return useTop(root, model)?.filter((row) => partOf(row, now) === idOf(part));
}

/** Every chat in one list, but those that are pinned or in a group. */
export function AllChats({ root, model }: { readonly root: WorkspaceId; readonly model: RailModel }) {
	const { t } = useMessages(messages);
	const [now] = usePreference(SidebarArrangement);
	const chats = useSelection(RecentChats, { workspace: root, ...SCREEN });
	const action = useAction();
	const listed = chats.kind === "ready" ? chats.rows : undefined;
	const rows = useMemo(
		() =>
			listed
				?.map(
					({ row, kind, name, parent, touchedAt, attention, summary, marks }): RailRow => ({
						kind: "workspace",
						workspace: row,
						workspaceKind: kind,
						name,
						path: [parent, row],
						presence: { kind: "present", touchedAt, attention, summary, marks },
						access: undefined,
					}),
				)
				// Those of a project that is pinned or in a group are there.
				.filter((row) => placeOf(row, now) === "rest"),
		[listed, now],
	);
	if (chats.kind === "failed") return <ErrorLine text={chats.error} />;
	if (chats.kind !== "ready" || rows === undefined) return null;
	return (
		<SideNavigation.Root aria-label={t("sessions")} className={styles.list} data-wizards-chats="">
			<SideNavigation.List>
				{rows.map((row) => (
					<SideNavigation.Item data-coding-item={row.workspace} data-coding-item-of="session" key={row.workspace}>
						<RailRowView model={model} row={row} />
					</SideNavigation.Item>
				))}
				{chats.moreAfter ? (
					<SideNavigation.Item>
						<Button disabled={action.pending} hierarchy="tertiary" onClick={() => action.run(chats.more)}>
							{t("more")}
						</Button>
						<ErrorLine text={action.error} />
					</SideNavigation.Item>
				) : null}
			</SideNavigation.List>
		</SideNavigation.Root>
	);
}

/** A pinned file, board or the like, as its place lists it now: nothing when it is gone from there. */
export function PinnedThing({ pin, model }: { readonly pin: Pin; readonly model: RailModel }) {
	// What was kept came from a row of Pi Roam's.
	const path = pin.path as readonly string[] as readonly unknown[] as readonly WorkspaceId[];
	const place = path.at(-1) as WorkspaceId;
	const things = model.things(place, path, model.source.useThings(place), model.source.useGrouping());
	if (things.kind !== "ready") return null;
	const row = [...things.content, ...[...things.here, ...things.above].flatMap(({ rows }) => rows)].find(
		({ thing }) => thing === pin.thing,
	);
	return row ? (
		<SideNavigation.Item data-coding-item={row.thing}>
			<RailRowView model={model} row={row} />
		</SideNavigation.Item>
	) : null;
}
