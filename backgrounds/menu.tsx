// The background in the menu of Themes on the sidebar: a row that opens all of them beside it.

import { AddIcon, useMessages } from "@earendil-works/pi-roam/v1/web";
import { MeModalRoute } from "@earendil-works/pi-roam/v1/web/chrome";
import { openModalRoute } from "@earendil-works/pi-roam/v1/web/kit";
import { usePreference } from "@earendil-works/pi-roam/v1/web/preferences";
import { usePlaceName } from "./city/city-fields.tsx";
import { THEMES_PAGE } from "../kit/places.ts";
import { Instead, Opening } from "../kit/popup.tsx";
import { useAskedDark } from "../kit/scheme.ts";
import styles from "../kit/settings.module.css";
import { messages } from "./messages.ts";
import { Background, CityChoice, MAKE, PLACE } from "./preference.ts";
import { BackgroundChoice, useBackgroundName } from "./settings.tsx";

type Leave = { readonly onLeave: () => void };

function Content({ onLeave }: Leave) {
	const { t } = useMessages(messages);
	const isDark = useAskedDark();
	const [background] = usePreference(Background);
	const [city] = usePreference(CityChoice);
	const nameOfPlace = usePlaceName();
	const go = (piece: string) => {
		onLeave();
		openModalRoute(MeModalRoute, [THEMES_PAGE, piece]);
	};
	return (
		<BackgroundChoice isDark={isDark} layout="small">
			{background === "city" ? (
				<button className={styles.entry} data-wizards-pick="place" onClick={() => go(PLACE)} type="button">
					{t("place")}
					<span className={styles.value}>{nameOfPlace(city)}</span>
				</button>
			) : null}
			<button className={styles.entry} data-wizards-pick="make" onClick={() => go(MAKE)} type="button">
				{t("make")}
				<AddIcon />
			</button>
		</BackgroundChoice>
	);
}

export function BackgroundRow({ onLeave, onShow }: Leave & { readonly onShow?: (() => void) | undefined }) {
	const { t } = useMessages(messages);
	const [background] = usePreference(Background);
	const nameOf = useBackgroundName();
	return (
		<div className={styles.rows}>
			<Opening
				content={<Content onLeave={onLeave} />}
				onShow={onShow}
				piece="background"
				title={t("background")}
				value={nameOf(background)}
			/>
		</div>
	);
}

export function BackgroundInstead({ onLeave, onBack }: Leave & { readonly onBack: () => void }) {
	const { t } = useMessages(messages);
	return (
		<Instead onBack={onBack} piece="background" title={t("background")}>
			<Content onLeave={onLeave} />
		</Instead>
	);
}
