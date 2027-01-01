// The groups of the sidebar under their headings: Pinned, the person's own, Projects and More. A click folds what is below
// one. They are sections of Pi Roam's own sidebar like any plugin's. What they fold stays Pi Roam's, only hidden by the
// style sheet (`groups-css.ts`); where the person arranged something, Pi Roam's tree is drawn here (`tree.tsx`) in place of
// its own section. What is folded is kept on this device, as Pi Roam keeps its own folds.

import { SideNavigation } from "@earendil-works/elanor-react";
import type { WorkspaceId } from "@earendil-works/pi-roam/v1";
import { KeyboardArrowDownIcon, useMessages } from "@earendil-works/pi-roam/v1/web";
import type { RailModel } from "@earendil-works/pi-roam/v1/web/coding";
import { usePreference } from "@earendil-works/pi-roam/v1/web/preferences";
import { type ReactNode, useRef, useState } from "react";
import { type Arrangement, changeGroup, type Group, LONGEST_GROUP_NAME, SidebarArrangement } from "./arrangement.ts";
import { ask, useArrange, useAsked } from "./arranging.ts";
import { AddButton, ArrangeButton } from "./group-menu.tsx";
import styles from "./groups.module.css";
import { themesNames } from "../kit/names.ts";
import { useStayingPopup } from "../kit/popup.tsx";
import { messages } from "./messages.ts";
import { sidebarPlugin } from "./plugin.ts";
import { SidebarGroups } from "./preference.ts";
import { AllChats, GroupTree, PinnedThing, useRows } from "./tree.tsx";

type Part = { readonly root: WorkspaceId; readonly model: RailModel };

/** Named as when it was in Themes, so what was folded stays so. */
const keyOf = (group: string) => themesNames.id(`folded-${group}`);

function wasFolded(group: string): boolean {
	try {
		return localStorage.getItem(keyOf(group)) !== null;
	} catch {
		return false;
	}
}

function keep(group: string, isFolded: boolean): void {
	try {
		if (isFolded) localStorage.setItem(keyOf(group), "yes");
		else localStorage.removeItem(keyOf(group));
	} catch {
		// No storage here: the next page starts with all of them open.
	}
}

function useFold(group: string) {
	const [isFolded, setFolded] = useState(() => wasFolded(group));
	const turn = () => {
		keep(group, !isFolded);
		setFolded(!isFolded);
	};
	return [isFolded, turn] as const;
}

function Fold({
	group,
	title,
	isFolded,
	onTurn,
}: {
	readonly group: string;
	readonly title: string;
	readonly isFolded: boolean;
	readonly onTurn: () => void;
}) {
	return (
		<button
			aria-expanded={!isFolded}
			className={styles.fold}
			data-wizards-group={group}
			onClick={onTurn}
			type="button"
		>
			<span>{title}</span>
			<KeyboardArrowDownIcon />
		</button>
	);
}

function PlainHeading({ group }: { readonly group: "pinned" | "more" }) {
	const [isShown] = usePreference(SidebarGroups);
	const [isFolded, turn] = useFold(group);
	const { t } = useMessages(messages);
	return isShown ? (
		<h3 className={styles.heading}>
			<Fold group={group} isFolded={isFolded} onTurn={turn} title={t(`group_${group}`)} />
		</h3>
	) : null;
}

/** A heading with its two buttons. `own`: a group of the person's. */
function FullHeading({
	own,
	title,
	root,
	model,
	children,
}: Part & { readonly own?: Group; readonly title: string; readonly children: ReactNode }) {
	const popup = useStayingPopup();
	return (
		<h3
			className={styles.heading}
			data-wizards-heading-menu=""
			onContextMenu={(event) => {
				event.preventDefault();
				popup.onOpenChange(true);
			}}
		>
			{children}
			<span className={styles.actions}>
				<ArrangeButton group={own} popup={popup} title={title} />
				<AddButton group={own} model={model} root={root} title={title} />
			</span>
		</h3>
	);
}

function ProjectsHeading(part: Part) {
	const [isShown] = usePreference(SidebarGroups);
	const [{ view }] = usePreference(SidebarArrangement);
	const [isFolded, turn] = useFold("projects");
	const { t } = useMessages(messages);
	const title = t(view === "chats" ? "sessions" : "group_projects");
	return isShown ? (
		<FullHeading {...part} title={title}>
			<Fold group="projects" isFolded={isFolded} onTurn={turn} title={title} />
		</FullHeading>
	) : null;
}

/** What the person pinned beside Pi Roam's own pinned chats, which are right above. */
function Pins(part: Part) {
	const [isShown] = usePreference(SidebarGroups);
	const [{ pins }] = usePreference(SidebarArrangement);
	const things = pins.filter(({ thing }) => thing !== undefined);
	const { t } = useMessages(messages);
	if (!isShown || pins.length === 0) return null;
	return (
		<div data-wizards-pins="">
			{pins.length > things.length ? <GroupTree {...part} part="pinned" /> : null}
			{things.length > 0 ? (
				<SideNavigation.Root aria-label={t("group_pinned")}>
					<SideNavigation.List>
						{things.map((pin) => (
							<PinnedThing key={pin.thing} model={part.model} pin={pin} />
						))}
					</SideNavigation.List>
				</SideNavigation.Root>
			) : null}
		</div>
	);
}

function OwnGroups(part: Part) {
	const [isShown] = usePreference(SidebarGroups);
	const [{ groups }] = usePreference(SidebarArrangement);
	if (!isShown || groups.length === 0) return null;
	return (
		<div className={styles.own}>
			{groups.map((group) => (
				<OwnGroup group={group} key={group.id} {...part} />
			))}
		</div>
	);
}

function OwnGroup({ group, ...part }: Part & { readonly group: Group }) {
	const [isFolded, turn] = useFold(group.id);
	const asked = useAsked();
	const { t } = useMessages(messages);
	const rows = useRows(part.root, part.model, { group: group.id });
	return (
		<section aria-label={group.name} data-folded={isFolded || undefined} data-wizards-own={group.id}>
			<FullHeading {...part} own={group} title={group.name}>
				{asked?.kind === "name" && asked.group === group.id ? (
					<NameField group={group} />
				) : (
					<Fold group="own" isFolded={isFolded} onTurn={turn} title={group.name} />
				)}
			</FullHeading>
			<div data-wizards-own-rows="">
				{rows?.length === 0 ? (
					<div className={styles.note}>{t("emptyGroup")}</div>
				) : (
					<GroupTree {...part} part={{ group: group.id }} />
				)}
			</div>
		</section>
	);
}

/** In place of the heading. Enter or a click elsewhere keeps the name, Escape the old one. */
function NameField({ group }: { readonly group: Group }) {
	const { t } = useMessages(messages);
	const { arrange } = useArrange();
	/** Once: what takes the field away also takes the focus off it. */
	const isDone = useRef(false);
	const end = (written?: string) => {
		if (isDone.current) return;
		isDone.current = true;
		ask(undefined);
		const name = written?.trim();
		if (name && name !== group.name) arrange((now) => changeGroup(now, group.id, { name }));
	};
	return (
		<input
			aria-label={t("groupName")}
			className={styles.field}
			defaultValue={group.name}
			maxLength={LONGEST_GROUP_NAME}
			onBlur={({ currentTarget }) => end(currentTarget.value)}
			onKeyDown={(event) => {
				event.stopPropagation();
				if (event.key === "Enter") end(event.currentTarget.value);
				if (event.key === "Escape") {
					event.preventDefault();
					end();
				}
			}}
			ref={select}
		/>
	);
}

function select(field: HTMLInputElement | null): void {
	field?.scrollIntoView({ block: "nearest" });
	field?.focus();
	field?.select();
}

/** Whether Pi Roam's own section shows something else than what the person wants to see there. */
const isArranged = ({ view, order, groups, pins }: Arrangement) =>
	view !== "projects" ||
	order !== "name" ||
	groups.some(({ items }) => items.length > 0) ||
	pins.some(({ thing }) => thing === undefined);

function Rest(part: Part) {
	const [isShown] = usePreference(SidebarGroups);
	const [now] = usePreference(SidebarArrangement);
	if (!isShown || !isArranged(now)) return null;
	return (
		<div data-wizards-rest="">
			{now.view === "chats" ? <AllChats {...part} /> : <GroupTree {...part} part="rest" />}
		</div>
	);
}

/** Right above what each is for: Pi Roam has the pinned chats at 10, the projects at 50 and the archive at 90. */
export const GROUP_SECTIONS = [
	{ part: "group-pinned", order: 9, component: () => <PlainHeading group="pinned" /> },
	{ part: "pins", order: 11, component: Pins },
	{ part: "groups", order: 48, component: OwnGroups },
	{ part: "group-projects", order: 49, component: ProjectsHeading },
	{ part: "rest", order: 49.5, component: Rest },
	{ part: "group-more", order: 51, component: () => <PlainHeading group="more" /> },
].map(({ part, ...section }) => ({ slot: "body" as const, part: sidebarPlugin.id(part), ...section }));
