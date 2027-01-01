// The person at the top of Pi Roam's sidebar, with their name while it is open. A click opens a small menu: what other
// plugins put there (`kit/places.ts`), the person's settings, and signing out.

import {
	createPortal,
	ErrorLine,
	Popover,
	useAction,
	useMe,
	useMessages,
	usePopup,
	useRegistry,
} from "@earendil-works/pi-roam/v1/web";
import { HostKeepsSignIn, MeModalRoute } from "@earendil-works/pi-roam/v1/web/chrome";
import { openModalRoute } from "@earendil-works/pi-roam/v1/web/kit";
import { signOut } from "@earendil-works/pi-roam/v1/web/sign-in";
import { useEffect, useState } from "react";
import { PersonFace, PersonRows, SIDEBAR } from "../kit/places.ts";
import { walk } from "../kit/popup.tsx";
import settings from "../kit/settings.module.css";
import { LanguageRow } from "./language.tsx";
import { messages } from "./messages.ts";
import styles from "./person.module.css";
import { SIDEBAR_CAME } from "./sidebar-css.ts";

export function PersonSpot() {
	const place = usePlace();
	const me = useMe();
	const name = me?.kind === "person" ? me.name : undefined;
	return place && name !== undefined ? createPortal(<Person name={name} />, place) : null;
}

/** An element of our own in the sidebar, for as long as there is one. */
function usePlace(): HTMLElement | undefined {
	const [place, setPlace] = useState<HTMLElement>();
	useEffect(() => {
		const own = document.createElement("div");
		own.dataset.wizardsPerson = "";
		own.className = styles.spot ?? "";
		const settle = () => {
			const sidebar = document.querySelector(SIDEBAR);
			if (sidebar === null || own.parentElement === sidebar) return;
			// Below the room Pi Roam keeps for the buttons of a window.
			const room = sidebar.querySelector(":scope > [data-coding-title-row]");
			if (room) room.after(own);
			else sidebar.prepend(own);
			setPlace(own);
		};
		const came = ({ animationName }: AnimationEvent) => {
			if (animationName === SIDEBAR_CAME) settle();
		};
		settle();
		document.addEventListener("animationstart", came);
		return () => {
			document.removeEventListener("animationstart", came);
			setPlace(undefined);
			own.remove();
		};
	}, []);
	return place;
}

function Person({ name }: { readonly name: string }) {
	const Face = useRegistry(PersonFace);
	const popup = usePopup();
	const { t } = useMessages(messages);
	return (
		<Popover.Root modal={false} popup={popup}>
			<Popover.Trigger
				render={<button aria-label={t("person", name)} className={styles.person} title={name} type="button" />}
			>
				{Face ? (
					<Face />
				) : (
					<span aria-hidden="true" className={styles.letter}>
						{[...name][0]?.toLocaleUpperCase()}
					</span>
				)}
				<span className={styles.name} data-wizards-person-name="">
					{name}
				</span>
			</Popover.Trigger>
			<Popover.Portal>
				<Popover.Positioner
					align="start"
					collisionAvoidance={{ side: "shift", align: "shift", fallbackAxisSide: "none" }}
					collisionPadding={8}
					side="bottom"
					sideOffset={6}
				>
					<Popover.Popup aria-label={name} className={settings.popup} data-wizards-person-menu="" onKeyDown={walk}>
						<PersonMenu name={name} onLeave={() => popup.onOpenChange(false)} />
					</Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		</Popover.Root>
	);
}

function PersonMenu({ name, onLeave }: { readonly name: string; readonly onLeave: () => void }) {
	const { t } = useMessages(messages);
	const action = useAction();
	const isKept = useRegistry(HostKeepsSignIn) === true;
	const rows = useRegistry(PersonRows) ?? [];
	const rowsAt = (at: "top" | "settings") =>
		rows.filter(({ slot }) => slot === at).map(({ part, component: Row }) => <Row key={part} onLeave={onLeave} />);
	const top = rowsAt("top");
	const go = () => {
		onLeave();
		openModalRoute(MeModalRoute, []);
	};
	return (
		<div className={settings.menu}>
			<div className={styles.who}>{name}</div>
			<hr />
			{top}
			{top.length > 0 ? <hr /> : null}
			<button className={settings.entry} data-wizards-pick="me" onClick={go} type="button">
				{t("mySettings")}
			</button>
			{rowsAt("settings")}
			<LanguageRow />
			{isKept ? null : (
				<>
					<hr />
					<button
						className={settings.entry}
						data-wizards-pick="sign-out"
						disabled={action.pending}
						onClick={() => action.run((ctx) => signOut(ctx))}
						type="button"
					>
						{t("signOut")}
					</button>
					<ErrorLine text={action.error} />
				</>
			)}
		</div>
	);
}
