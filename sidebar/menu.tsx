// The menu on an empty part of the sidebar: what the sidebar shows, and below it what other plugins put there.

import { CheckIcon, ErrorLine, useAction, useMessages, useRegistry } from "@earendil-works/pi-roam/v1/web";
import { MeModalRoute } from "@earendil-works/pi-roam/v1/web/chrome";
import { openModalRoute } from "@earendil-works/pi-roam/v1/web/kit";
import { usePreference } from "@earendil-works/pi-roam/v1/web/preferences";
import { useEffect, useState, useSyncExternalStore } from "react";
import { isArranging, makeGroup } from "./arranging.ts";
import { BarMenu } from "../kit/bar-menu.tsx";
import { Options } from "../kit/choices.tsx";
import { BarRows, SIDEBAR } from "../kit/places.ts";
import { Instead, Opening } from "../kit/popup.tsx";
import styles from "../kit/settings.module.css";
import { messages } from "./messages.ts";
import { PersonShown, SECTION, SidebarGroups } from "./preference.ts";

export function SidebarMenu() {
	const { t } = useMessages(messages);
	return <BarMenu content={Rows} title={t("sidebar")} />;
}

function Rows({ isNarrow, onLeave }: { readonly isNarrow: boolean; readonly onLeave: () => void }) {
	const { t } = useMessages(messages);
	const rows = useRegistry(BarRows) ?? [];
	/** Shown in place of the menu where it is narrow. */
	const [shown, setShown] = useState<string>();
	const Shown = rows.find(({ piece }) => piece === shown)?.instead;
	const goBack = () => setShown(undefined);
	if (Shown) return <Shown onBack={goBack} onLeave={onLeave} />;
	if (shown === "things")
		return (
			<Instead onBack={goBack} piece="things" title={t("things")}>
				<ThingsList />
			</Instead>
		);
	const go = () => {
		onLeave();
		openModalRoute(MeModalRoute, [SECTION]);
	};
	return (
		<div className={styles.menu}>
			<CollapseRow onLeave={onLeave} />
			<PreferenceRow piece="person" preference={PersonShown} title={t("personShown")} />
			{/* UX-reframe's sidebar has groups of its own. */}
			{document.querySelector("[data-ia-group]") ? null : (
				<PreferenceRow piece="groups" preference={SidebarGroups} title={t("groups")} />
			)}
			<ThingsRow onShow={isNarrow ? () => setShown("things") : undefined} />
			<NewGroupRow onLeave={onLeave} />
			{rows.length > 0 ? <hr /> : null}
			{rows.map(({ piece, component: Row }) => (
				<Row key={piece} onLeave={onLeave} onShow={isNarrow ? () => setShown(piece) : undefined} />
			))}
			<hr />
			<button className={styles.entry} data-wizards-pick="sidebar" onClick={go} type="button">
				{t("all")}
			</button>
		</div>
	);
}

/** A new group of one's own, which is named in the sidebar right away. */
export function NewGroupRow({ item, onLeave }: { readonly item?: string; readonly onLeave: () => void }) {
	const { t } = useMessages(messages);
	const action = useAction();
	if (!isArranging()) return null;
	const make = () => {
		onLeave();
		void action.overlap((ctx) => makeGroup(t("newGroup"), ctx, item));
	};
	return (
		<button className={styles.entry} data-wizards-pick="new-group" onClick={make} type="button">
			{t("newGroup")}
		</button>
	);
}

export function CheckRow({
	piece,
	title,
	isOn,
	onTurn,
}: {
	readonly piece: string;
	readonly title: string;
	readonly isOn: boolean;
	readonly onTurn: () => void;
}) {
	return (
		<button
			aria-checked={isOn}
			className={styles.entry}
			data-wizards-pick={piece}
			onClick={onTurn}
			role="menuitemcheckbox"
			type="button"
		>
			<span>{title}</span>
			{isOn ? <CheckIcon /> : null}
		</button>
	);
}

function PreferenceRow({
	piece,
	title,
	preference,
}: {
	readonly piece: string;
	readonly title: string;
	readonly preference: typeof PersonShown;
}) {
	const [isOn, set] = usePreference(preference);
	const action = useAction();
	return (
		<>
			<CheckRow
				isOn={isOn}
				onTurn={() => void action.overlap((ctx) => set(!isOn, ctx))}
				piece={piece}
				title={title}
			/>
			<ErrorLine text={action.error} />
		</>
	);
}

/** Pi Roam's own buttons at the foot, by their names. A phone's sidebar has the first not, a collapsed one not the second. */
const COLLAPSE = `${SIDEBAR} [data-coding-rail-collapse]`;
const SWITCH = `${SIDEBAR} [data-coding-things-switch]`;
const press = (button: string) => document.querySelector<HTMLElement>(button)?.click();

/** What `read` finds in the sidebar, also once Pi Roam has changed it. */
const useSidebar = <Value extends string | boolean | undefined>(read: () => Value): Value =>
	useSyncExternalStore(watchSidebar, read);

function watchSidebar(onChange: () => void): () => void {
	const sidebar = document.querySelector(SIDEBAR);
	const watch = new MutationObserver(onChange);
	if (sidebar) watch.observe(sidebar, { attributes: true, childList: true, subtree: true });
	return () => watch.disconnect();
}

const readCollapsed = () =>
	document.querySelector(COLLAPSE) ? document.querySelector(SIDEBAR)?.hasAttribute("data-collapsed") : undefined;

/** Says what it does in Pi Roam's words. The sidebar is another one after it, so the menu goes. */
function CollapseRow({ onLeave }: { readonly onLeave: () => void }) {
	const { t } = useMessages(messages);
	const isCollapsed = useSidebar(readCollapsed);
	if (isCollapsed === undefined) return null;
	const turn = () => {
		onLeave();
		press(COLLAPSE);
	};
	return (
		<>
			<button className={styles.entry} data-wizards-pick="collapse" onClick={turn} type="button">
				{t(isCollapsed ? "expand" : "collapse")}
			</button>
			<hr />
		</>
	);
}

/** What Pi Roam's button for the things goes through, a press each. */
const THINGS = ["none", "content", "all"] as const;
type Things = (typeof THINGS)[number];

const readThings = () =>
	THINGS.find((one) => one === document.querySelector<HTMLElement>(SWITCH)?.dataset.codingThingsSwitch);

/** Which things the sidebar lists: files, boards and the like. */
export function ThingsRow({ onShow }: { readonly onShow?: (() => void) | undefined }) {
	const { t } = useMessages(messages);
	const shown = useSidebar(readThings);
	return shown === undefined ? null : (
		<Opening
			content={<ThingsList />}
			onShow={onShow}
			piece="things"
			title={t("things")}
			value={t(`things_${shown}`)}
		/>
	);
}

export function ThingsList() {
	const { t } = useMessages(messages);
	const shown = useSidebar(readThings);
	/** What the button is on its way to. */
	const [wanted, setWanted] = useState<Things>();
	useEffect(() => {
		if (wanted === undefined || shown === undefined) return;
		if (shown === wanted) setWanted(undefined);
		else press(SWITCH);
	}, [wanted, shown]);
	return shown === undefined ? null : (
		<Options
			chosen={wanted ?? shown}
			label={(value) => t(`things_${value}`)}
			layout="list"
			name="sidebar-things"
			onPick={setWanted}
			options={THINGS}
			title={t("things")}
		/>
	);
}
