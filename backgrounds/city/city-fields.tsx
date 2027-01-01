// Where the city of the background lies, and which time it shows.

import { Button, Input } from "@earendil-works/elanor-react";
import { CheckIcon, useMessages } from "@earendil-works/pi-roam/v1/web";
import { type CSSProperties, useEffect, useId, useRef, useState } from "react";
import { Options } from "../../kit/choices.tsx";
import styles from "../../kit/settings.module.css";
import { messages } from "../messages.ts";
import { type City, citiesWith, cityOf, cityOfZone, keyOf, zoneHere } from "./places.ts";
import { type CitySettings, forgetHere, HERE, keepHere, NOW, spotFor, timeFor } from "./spot.ts";

/** Found cities that are shown at once. */
const MOST = 8;

function usePlaces() {
	const { t, locale = "en" } = useMessages(messages);
	const isGerman = locale.startsWith("de");
	const countries = new Intl.DisplayNames([locale], { type: "region" });
	const countryOf = (code: string) => countries.of(code) ?? code;
	const nameOf = (city: City) => (isGerman ? (city.german ?? city.name) : city.name);
	return { t, countryOf, nameOf, fullNameOf: (city: City) => `${nameOf(city)}, ${countryOf(city.country)}` };
}

/** What the place of a city is called. */
export function usePlaceName(): (settings: CitySettings) => string {
	const { t, nameOf } = usePlaces();
	return ({ place }) => (place === HERE ? t("here") : nameOf(cityOf(place) ?? cityOfZone(zoneHere())));
}

export function CityFields({
	settings,
	onChange,
}: {
	readonly settings: CitySettings;
	readonly onChange: (settings: CitySettings) => void;
}) {
	const { t } = usePlaces();
	const id = useId();
	const isNow = settings.hour === NOW;
	const clock = `${Math.floor(settings.hour)}:${settings.hour % 1 === 0 ? "00" : "30"}`;
	const fix = () => {
		const spot = spotFor(settings);
		const start = timeFor({ ...settings, hour: 0 }, spot, Date.now());
		const hours = Math.round(((Date.now() - start) / 3_600_000) * 2) / 2;
		onChange({ ...settings, hour: Math.min(23.5, Math.max(0, hours)) });
	};
	return (
		<>
			<PlaceField onPick={(place) => onChange({ ...settings, place })} settings={settings} />
			<Options
				chosen={isNow ? "clock" : "fixed"}
				label={(value) => t(value)}
				name="city-time"
				onPick={(value) => (value === "clock" ? onChange({ ...settings, hour: NOW }) : fix())}
				options={["clock", "fixed"] as const}
				title={t("time")}
			/>
			{isNow ? null : (
				<div className={styles.row}>
					<label className={styles.title} htmlFor={`${id}-hour`}>
						{t("hour", clock)}
					</label>
					<input
						aria-valuetext={clock}
						className={styles.slider}
						data-slider="hour"
						id={`${id}-hour`}
						max={23.5}
						min={0}
						onChange={({ target }) => onChange({ ...settings, hour: Number(target.value) })}
						step={0.5}
						style={{ "--at": `${(settings.hour / 23.5) * 100}%` } as CSSProperties}
						type="range"
						value={settings.hour}
					/>
				</div>
			)}
		</>
	);
}

/** A field that searches the cities. */
function PlaceField({
	settings,
	onPick,
}: {
	readonly settings: CitySettings;
	readonly onPick: (place: string) => void;
}) {
	const { t, countryOf, nameOf, fullNameOf } = usePlaces();
	const id = useId();
	const [text, setText] = useState<string>();
	const [at, setAt] = useState(0);
	const [finding, setFinding] = useState<"asked" | "refused">();
	const isGone = useRef(false);
	useEffect(() => {
		isGone.current = false;
		return () => {
			isGone.current = true;
		};
	}, []);
	const chosen = cityOf(settings.place);
	const zoned = cityOfZone(zoneHere());
	const shown = settings.place === HERE ? t("here") : fullNameOf(chosen ?? zoned);
	const found = text === undefined || text.trim() === "" ? [] : citiesWith(text, countryOf).slice(0, MOST);
	const pick = (place: string) => {
		if (place !== HERE) forgetHere();
		setText(undefined);
		setFinding(undefined);
		onPick(place);
	};
	// Asks the browser, which asks the person. Nothing of it leaves the browser.
	const find = () => {
		setFinding("asked");
		navigator.geolocation.getCurrentPosition(
			({ coords }) => {
				if (isGone.current) return;
				keepHere(coords.latitude, coords.longitude);
				pick(HERE);
			},
			() => setFinding("refused"),
			{ maximumAge: 3_600_000, timeout: 20_000 },
		);
	};
	return (
		<div className={styles.row} data-city-place="">
			<label className={styles.title} htmlFor={id}>
				{t("place")}
			</label>
			<Input
				aria-activedescendant={found.length > 0 ? `${id}-${at}` : undefined}
				aria-autocomplete="list"
				aria-controls={`${id}-found`}
				aria-expanded={found.length > 0}
				autoComplete="off"
				id={id}
				onBlur={() => setText(undefined)}
				onKeyDown={(event) => {
					if (event.key === "ArrowDown" || event.key === "ArrowUp") {
						if (found.length === 0) return;
						event.preventDefault();
						setAt((at + (event.key === "ArrowDown" ? 1 : found.length - 1)) % found.length);
					} else if (event.key === "Enter" && found[at]) {
						event.preventDefault();
						pick(keyOf(found[at]));
					} else if (event.key === "Escape" && text !== undefined) {
						event.preventDefault();
						event.stopPropagation();
						setText(undefined);
					}
				}}
				onValueChange={(next: string) => {
					setText(next);
					setAt(0);
				}}
				placeholder={shown}
				role="combobox"
				spellCheck={false}
				value={text ?? shown}
				onFocus={() => setText("")}
			/>
			<div aria-label={t("place")} className={styles.found} id={`${id}-found`} role="listbox">
				{found.map((city, n) => (
					// biome-ignore lint/a11y/useKeyWithClickEvents: the field has the keys
					<div
						aria-selected={n === at}
						className={styles.line}
						data-city={keyOf(city)}
						id={`${id}-${n}`}
						key={keyOf(city)}
						onClick={() => pick(keyOf(city))}
						onPointerDown={(event) => event.preventDefault()}
						role="option"
						tabIndex={-1}
					>
						{nameOf(city)}
						<span className={styles.value}>{countryOf(city.country)}</span>
						{city === chosen ? <CheckIcon /> : null}
					</div>
				))}
				{text?.trim() && found.length === 0 ? <span className={styles.note}>{t("noCity")}</span> : null}
			</div>
			<div className={styles.actions}>
				{settings.place === "" ? null : (
					<Button data-city-zone="" hierarchy="tertiary" onClick={() => pick("")}>
						{t("byZone", nameOf(zoned))}
					</Button>
				)}
				{"geolocation" in navigator && window.isSecureContext && settings.place !== HERE ? (
					<Button data-city-here="" hierarchy="tertiary" onClick={find} pending={finding === "asked"}>
						{t("useHere")}
					</Button>
				) : null}
				<span aria-live="polite" className={styles.note}>
					{finding === "refused" ? t("noHere") : settings.place === HERE ? t("hereStays") : null}
				</span>
			</div>
		</div>
	);
}
