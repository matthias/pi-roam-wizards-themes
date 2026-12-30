// The avatar of the person at the top of Pi Roam's sidebar, with their name while it is open. A click opens a small
// menu: light and dark, the colors, the rest of the theme beside it, the avatar itself and the person's settings.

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
import { SIDEBAR, SIDEBAR_CAME } from "../frame.ts";
import { ColorDots, SchemeChoice, ThemesOpening, useSteadyZoom, walk } from "../menu.tsx";
import { messages } from "../messages.ts";
import { AVATAR, SECTION } from "../preference.ts";
import settings from "../settings.module.css";
import styles from "./avatar.module.css";
import { Figure } from "./figure-view.tsx";
import type { Avatar } from "./traits.ts";

export function AvatarSpot({ avatar }: { readonly avatar: Avatar }) {
	const place = usePlace();
	const me = useMe();
	const name = me?.kind === "person" ? me.name : undefined;
	return place && name !== undefined ? createPortal(<Person avatar={avatar} name={name} />, place) : null;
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

function Person({ avatar, name }: { readonly avatar: Avatar; readonly name: string }) {
	const popup = usePopup();
	const { t } = useMessages(messages);
	return (
		<Popover.Root modal={false} popup={popup}>
			<Popover.Trigger
				render={<button aria-label={t("person", name)} className={styles.person} title={name} type="button" />}
			>
				<Figure avatar={avatar} className={styles.tile} follows size={1} view="head" />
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
	const zoom = useSteadyZoom();
	const isKept = useRegistry(HostKeepsSignIn) === true;
	const go = (...piece: string[]) => {
		onLeave();
		openModalRoute(MeModalRoute, piece);
	};
	return (
		<div className={settings.menu} style={{ zoom }}>
			<div className={styles.who}>{name}</div>
			<SchemeChoice />
			<ColorDots />
			<ThemesOpening onLeave={onLeave} zoom={zoom} />
			<hr />
			<button
				className={settings.entry}
				data-wizards-pick="avatar"
				onClick={() => go(SECTION, AVATAR)}
				type="button"
			>
				{t("avatarChange")}
			</button>
			<button className={settings.entry} data-wizards-pick="me" onClick={() => go()} type="button">
				{t("mySettings")}
			</button>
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
