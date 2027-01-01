// The two buttons at the end of a heading in the sidebar: how the group is arranged, which a right click on the heading
// opens too, and what can be added to it. And where a row should go, asked from the row's own menu.

import type { WorkspaceId } from "@earendil-works/pi-roam/v1";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import { AddIcon, AddThing, Popover, useMessages, usePopup } from "@earendil-works/pi-roam/v1/web";
import type { RailModel } from "@earendil-works/pi-roam/v1/web/coding";
import { usePreference } from "@earendil-works/pi-roam/v1/web/preferences";
import { type ComponentProps, type ReactNode, useEffect, useState } from "react";
import {
	type Arrangement,
	AS_IN_PI,
	changeGroup,
	type Group,
	groupOf,
	move,
	removeGroup,
	SidebarArrangement,
	shiftGroup,
} from "./arrangement.ts";
import { ask, useArrange, useAsked } from "./arranging.ts";
import styles from "./groups.module.css";
import { ArrangeIcon } from "./icons.tsx";
import { Options } from "../kit/choices.tsx";
import { Instead, Opening, useStayingPopup, walk } from "../kit/popup.tsx";
import settings from "../kit/settings.module.css";
import { CheckRow, NewGroupRow, ThingsList, ThingsRow } from "./menu.tsx";
import { messages } from "./messages.ts";
import { useTop } from "./tree.tsx";

/** Too narrow for a second popup beside the menu. */
const NARROW = "(width < 40rem)";
const PROJECT = "pi.coding.project";

type Popup = ReturnType<typeof usePopup>;
type Added = Parameters<ComponentProps<typeof AddThing>["onAdded"]>[0];

/** A row of such a menu that opens a choice. */
type Choice = {
	readonly piece: string;
	readonly title: string;
	readonly value?: string;
	readonly content: ReactNode;
};

/** The rows, or in their place one's choice where there is no room beside the menu. */
function Menu({
	choices,
	children,
}: {
	readonly choices: readonly Choice[];
	readonly children: (show?: (piece: string) => void) => ReactNode;
}) {
	const [shown, setShown] = useState<string>();
	const isNarrow = window.matchMedia(NARROW).matches;
	const one = choices.find(({ piece }) => piece === shown);
	if (one)
		return (
			<Instead onBack={() => setShown(undefined)} piece={one.piece} title={one.title}>
				{one.content}
			</Instead>
		);
	return <div className={settings.menu}>{children(isNarrow ? setShown : undefined)}</div>;
}

function Surface({
	title,
	anchor,
	children,
}: {
	readonly title: string;
	readonly anchor?: { getBoundingClientRect(): DOMRect };
	readonly children: ReactNode;
}) {
	return (
		<Popover.Portal>
			<Popover.Positioner
				align="start"
				anchor={anchor}
				collisionAvoidance={{ side: "flip", align: "shift", fallbackAxisSide: "none" }}
				collisionPadding={8}
				side="bottom"
				sideOffset={4}
			>
				<Popover.Popup
					aria-label={title}
					className={settings.popup}
					data-wizards-group-menu=""
					// A new group asks for its name right away: the focus is there.
					finalFocus={(how) => how === "keyboard"}
					onKeyDown={walk}
				>
					{children}
				</Popover.Popup>
			</Popover.Positioner>
		</Popover.Portal>
	);
}

function HeadingButton({
	piece,
	title,
	icon,
	popup,
	children,
}: {
	readonly piece: string;
	readonly title: string;
	readonly icon: ReactNode;
	readonly popup: Popup;
	readonly children: ReactNode;
}) {
	return (
		<Popover.Root modal={false} popup={popup}>
			<Popover.Trigger
				render={
					<button
						aria-label={title}
						className={styles.action}
						data-wizards-heading-button={piece}
						title={title}
						type="button"
					/>
				}
			>
				{icon}
			</Popover.Trigger>
			<Surface title={title}>{children}</Surface>
		</Popover.Root>
	);
}

type Change = (now: Arrangement) => Arrangement;

/** `group`: one of the person's own, else the rest. */
export function ArrangeButton({
	group,
	title,
	popup,
}: {
	readonly group?: Group;
	readonly title: string;
	readonly popup: Popup;
}) {
	const { t } = useMessages(messages);
	return (
		<HeadingButton icon={<ArrangeIcon />} piece="arrange" popup={popup} title={t("arrange", title)}>
			{group ? (
				<GroupMenu group={group} onLeave={() => popup.onOpenChange(false)} />
			) : (
				<RestMenu onLeave={() => popup.onOpenChange(false)} />
			)}
		</HeadingButton>
	);
}

function useOrder(order: Group["order"], onPick: (order: Group["order"]) => void): Choice {
	const { t } = useMessages(messages);
	return {
		piece: "order",
		title: t("order"),
		value: t(`order_${order}`),
		content: (
			<Options
				chosen={order}
				label={(value) => t(`order_${value}`)}
				layout="list"
				name="sidebar-order"
				onPick={onPick}
				options={["name", "recent"]}
				title={t("order")}
			/>
		),
	};
}

const opening = (choice: Choice, show?: (piece: string) => void) => (
	<Opening key={choice.piece} {...choice} onShow={show && (() => show(choice.piece))} />
);

function RestMenu({ onLeave }: { readonly onLeave: () => void }) {
	const { t } = useMessages(messages);
	const [{ view, order }] = usePreference(SidebarArrangement);
	const { arrange } = useArrange();
	const byOrder = useOrder(order, (order) => arrange((now) => ({ ...now, order })));
	const byView: Choice = {
		piece: "view",
		title: t("view"),
		value: t(`view_${view}`),
		content: (
			<Options
				chosen={view}
				label={(value) => t(`view_${value}`)}
				layout="list"
				name="sidebar-view"
				onPick={(view) => arrange((now) => ({ ...now, view }))}
				options={["projects", "chats"]}
				title={t("view")}
			/>
		),
	};
	const things: Choice = { piece: "things", title: t("things"), content: <ThingsList /> };
	const isAsInPi = view === AS_IN_PI.view && order === AS_IN_PI.order;
	return (
		<Menu choices={[byView, byOrder, things]}>
			{(show) => (
				<>
					{opening(byView, show)}
					{/* All chats in one list are always the latest first. */}
					{view === "projects" ? opening(byOrder, show) : null}
					{view === "projects" ? <ThingsRow onShow={show && (() => show("things"))} /> : null}
					<hr />
					<NewGroupRow onLeave={onLeave} />
					<hr />
					<button
						className={settings.entry}
						data-wizards-pick="reset"
						disabled={isAsInPi}
						onClick={() => arrange((now) => ({ ...now, view: AS_IN_PI.view, order: AS_IN_PI.order }))}
						type="button"
					>
						{t("reset")}
					</button>
				</>
			)}
		</Menu>
	);
}

function GroupMenu({ group, onLeave }: { readonly group: Group; readonly onLeave: () => void }) {
	const { t } = useMessages(messages);
	const [{ groups }] = usePreference(SidebarArrangement);
	const { arrange } = useArrange();
	const byOrder = useOrder(group.order, (order) => arrange((now) => changeGroup(now, group.id, { order })));
	const row = (piece: string, title: string, run: () => void, isOff = false) => (
		<button className={settings.entry} data-wizards-pick={piece} disabled={isOff} onClick={run} type="button">
			{title}
		</button>
	);
	const change = (to: Change) => () => arrange(to);
	return (
		<Menu choices={[byOrder]}>
			{(show) => (
				<>
					{opening(byOrder, show)}
					<hr />
					{row("rename", t("rename"), () => {
						onLeave();
						ask({ kind: "name", group: group.id });
					})}
					{row(
						"up",
						t("moveUp"),
						change((now) => shiftGroup(now, group.id, -1)),
						groups[0]?.id === group.id,
					)}
					{row(
						"down",
						t("moveDown"),
						change((now) => shiftGroup(now, group.id, 1)),
						groups.at(-1)?.id === group.id,
					)}
					<hr />
					<NewGroupRow onLeave={onLeave} />
					{row("remove", t("removeGroup"), () => {
						onLeave();
						arrange((now) => removeGroup(now, group.id));
					})}
				</>
			)}
		</Menu>
	);
}

/** Pi Roam's own button for a new chat, wherever it is laid. */
const newChat = () => document.querySelector<HTMLElement>("[data-coding-new]")?.click();

/** What the person may make at the top, and for a group of their own what is there already. */
export function AddButton({
	group,
	title,
	root,
	model,
}: {
	readonly group?: Group;
	readonly title: string;
	readonly root: WorkspaceId;
	readonly model: RailModel;
}) {
	const { t } = useMessages(messages);
	const popup = useStayingPopup();
	const { arrange } = useArrange();
	const [isAdding, setAdding] = useState(false);
	const facts = model.source.useFacts(root);
	const makes = facts.kind === "ready" ? facts.value.makes : [];
	const project = makes.find((kind) => kind === PROJECT);
	const leave = () => popup.onOpenChange(false);
	const existing: Choice = {
		piece: "existing",
		title: t("addExisting"),
		content: group ? <Existing group={group} model={model} root={root} /> : null,
	};
	const added = (made: Added) => {
		setAdding(false);
		if (group && made.kind === "workspace") arrange((now) => move(now, made.workspace, group.id));
	};
	return (
		<>
			<HeadingButton icon={<AddIcon />} piece="add" popup={popup} title={t("add", title)}>
				<Menu choices={[existing]}>
					{(show) => (
						<>
							{group === undefined && makes.includes(SessionWorkspace.name) ? (
								<button
									className={settings.entry}
									data-wizards-pick="new-session"
									onClick={() => {
										leave();
										newChat();
									}}
									type="button"
								>
									{t("newSession")}
								</button>
							) : null}
							{project ? (
								<button
									className={settings.entry}
									data-wizards-pick="new-project"
									onClick={() => {
										leave();
										setAdding(true);
									}}
									type="button"
								>
									{t("newProject")}
								</button>
							) : null}
							{group ? opening(existing, show) : <NewGroupRow onLeave={leave} />}
						</>
					)}
				</Menu>
			</HeadingButton>
			{isAdding && project ? (
				<AddThing
					onAdded={added}
					onClose={() => setAdding(false)}
					opens
					start={{ kind: project }}
					workspace={root}
				/>
			) : null}
		</>
	);
}

/** All projects and chats at the top, with a check at those in the group. */
function Existing({
	group,
	root,
	model,
}: {
	readonly group: Group;
	readonly root: WorkspaceId;
	readonly model: RailModel;
}) {
	const { t } = useMessages(messages);
	const [now] = usePreference(SidebarArrangement);
	const { arrange } = useArrange();
	const rows = useTop(root, model) ?? [];
	if (rows.length === 0) return <div className={styles.note}>{t("nothingToAdd")}</div>;
	return (
		<div className={styles.choices}>
			{rows.map(({ workspace, name }) => {
				const isIn = groupOf(now, workspace)?.id === group.id;
				return (
					<CheckRow
						isOn={isIn}
						key={workspace}
						onTurn={() => arrange((now) => move(now, workspace, isIn ? undefined : group.id))}
						piece={workspace}
						title={name}
					/>
				);
			})}
		</div>
	);
}

/** Where a row should go: at the row, once its own menu asked. */
export function MoveMenu() {
	const { t } = useMessages(messages);
	const asked = useAsked();
	const popup = usePopup();
	const { onOpenChange } = popup;
	const item = asked?.kind === "move" ? asked.item : undefined;
	// Also when the same row is asked about again.
	useEffect(() => {
		if (asked?.kind === "move") onOpenChange(true);
	}, [asked, onOpenChange]);
	return (
		<Popover.Root modal={false} popup={popup}>
			<Surface anchor={{ getBoundingClientRect: () => lineOf(item) }} title={t("moveToGroup")}>
				{item === undefined ? null : <MoveTo item={item} onLeave={() => onOpenChange(false)} />}
			</Surface>
		</Popover.Root>
	);
}

/** An open project is as high as all in it: its own line is the first. */
function lineOf(item = ""): DOMRect {
	const rows = document.querySelectorAll(`[data-coding-item="${CSS.escape(item)}"]`);
	const box = [...rows].find((row) => row.checkVisibility())?.getBoundingClientRect() ?? new DOMRect(8, 80, 0, 0);
	return new DOMRect(box.x + 24, box.y, 0, Math.min(box.height, 32));
}

function MoveTo({ item, onLeave }: { readonly item: string; readonly onLeave: () => void }) {
	const { t } = useMessages(messages);
	const [now] = usePreference(SidebarArrangement);
	const { arrange } = useArrange();
	const current = groupOf(now, item)?.id;
	const go = (group?: string) => () => {
		onLeave();
		arrange((now) => move(now, item, group));
	};
	return (
		<div className={settings.menu}>
			<div className={styles.choices}>
				<CheckRow isOn={current === undefined} onTurn={go()} piece="none" title={t("noGroup")} />
				{now.groups.map(({ id, name }) => (
					<CheckRow isOn={current === id} key={id} onTurn={go(id)} piece={id} title={name} />
				))}
			</div>
			<hr />
			<NewGroupRow item={item} onLeave={onLeave} />
		</div>
	);
}
