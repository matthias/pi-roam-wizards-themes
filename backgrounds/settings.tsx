// The moving background in the settings: the ones that come with the plugin, a person's own, and the form to make one.

import { Button, Input } from "@earendil-works/elanor-react";
import { type Context, uuidv7 } from "@earendil-works/pi-roam/v1";
import {
	AddIcon,
	ConfirmPopover,
	EditIcon,
	ErrorLine,
	RefreshIcon,
	useAction,
	useMessages,
} from "@earendil-works/pi-roam/v1/web";
import { type PreferenceSectionProps, usePreference } from "@earendil-works/pi-roam/v1/web/preferences";
import { type CSSProperties, type ReactNode, useEffect, useEffectEvent, useId, useMemo, useRef, useState } from "react";
import {
	type BackgroundSettings,
	backgroundOf,
	LONGEST_NAME,
	MOST_BACKGROUNDS,
	newSeed,
	OWN_SCENES,
	type OwnBackground,
	offeredScenes,
	SHIPPED,
} from "./backgrounds.ts";
import { CityFields } from "./city/city-fields.tsx";
import { NO_CHOICE } from "./city/spot.ts";
import { type Palette, paletteOf, THROUGH } from "./glass.ts";
import { Choices, OnOff, Options } from "../kit/choices.tsx";
import { ColorField, type ColorWords } from "../kit/color-field.tsx";
import { Look, Own, STYLE_ATTRIBUTE, type StyleChoice, wholeLook } from "../kit/look.ts";
import { Preview } from "../kit/preview.tsx";
import { Fold } from "../kit/rows.tsx";
import { useAskedDark } from "../kit/scheme.ts";
import styles from "../kit/settings.module.css";
import { useSlowPreference } from "../kit/slow-set.ts";
import { messages } from "./messages.ts";
import {
	Background,
	CityChoice,
	MAKE,
	MessageField,
	OFF,
	OwnBackgrounds,
	PLACE,
	readableBackgrounds,
	ShowThrough,
} from "./preference.ts";
import { SceneCanvas } from "./scene.tsx";
import { DRESS_OF } from "./seasons/match.ts";

/** The style the page shows; without the plugin Themes it has none. */
const styleOfPage = () => (document.documentElement.getAttribute(STYLE_ATTRIBUTE) ?? "pi") as StyleChoice;

const useColorWords = (): ColorWords => {
	const { t } = useMessages(messages);
	return { pickColor: (name) => t("pickColor", name), badColor: t("badColor"), clearColor: t("clearColor") };
};

/** How wide the page is taken to be in a card and in the form. */
const SMALL = 380;
const CARD = 620;
const LARGE = 1100;

/** What a background is called, a person's own too. */
export function useBackgroundName(): (value: string) => string {
	const { t } = useMessages(messages);
	const [saved] = usePreference(OwnBackgrounds);
	return (value) =>
		readableBackgrounds(saved).find(({ id }) => id === value)?.name ??
		t(offeredScenes().find((name) => name === value) ?? "off");
}

/** Every background to choose from, as still pictures; `children` below them. */
export function BackgroundChoice({
	isDark,
	layout,
	children,
}: {
	readonly isDark: boolean;
	readonly layout: "six" | "small";
	readonly children: ReactNode;
}) {
	const { t } = useMessages(messages);
	const nameOf = useBackgroundName();
	const [look] = usePreference(Look);
	const [colors] = usePreference(Own);
	const style = styleOfPage();
	const [saved] = usePreference(OwnBackgrounds);
	const [city] = usePreference(CityChoice);
	const own = useMemo(() => readableBackgrounds(saved), [saved]);
	const tokens = useMemo(() => wholeLook(look, colors, isDark), [look, colors, isDark]);
	return (
		<Choices
			label={nameOf}
			layout={layout}
			options={[OFF, ...offeredScenes(), ...own.map(({ id }) => id)]}
			picture={(value) => {
				const shown = backgroundOf(value, own, city);
				return shown === undefined ? (
					<Preview className={styles.picture} isDark={isDark} look={look} own={colors} style={style} />
				) : (
					<Picture
						across={layout === "small" ? SMALL : CARD}
						className={styles.picture}
						settings={shown}
						tokens={tokens}
					/>
				);
			}}
			preference={Background}
			title={t("background")}
		>
			{children}
		</Choices>
	);
}

/** The section of a person's settings for the background, and for what goes with it on the message field. */
export function BackgroundsSection(props: PreferenceSectionProps) {
	return (
		<div className={styles.section}>
			<BackgroundsPart {...props} isOpenFirst />
		</div>
	);
}

/** The same on the page of Themes. */
export function BackgroundsPart({
	piece,
	onPiece,
	isOpenFirst = false,
}: PreferenceSectionProps & { readonly isOpenFirst?: boolean }) {
	const isDark = useAskedDark();
	const place = useRef<HTMLDivElement>(null);
	const arrive = useEffectEvent(() => {
		place.current?.scrollIntoView({ block: "start" });
		onPiece([], "replace");
	});
	useEffect(() => {
		if (piece[0] === PLACE) arrive();
	}, [piece]);
	return (
		<div className={styles.goal} ref={place}>
			<BackgroundMaking
				isAsked={piece[0] === MAKE}
				isDark={isDark}
				isOpenFirst={isOpenFirst || piece.length > 0}
				onAnswered={() => onPiece([], "replace")}
			/>
		</div>
	);
}

/** `isAsked`: the menu on the sidebar sent the person here to make one. */
function BackgroundMaking({
	isDark,
	isAsked,
	isOpenFirst,
	onAnswered,
}: {
	readonly isDark: boolean;
	readonly isAsked: boolean;
	readonly isOpenFirst: boolean;
	readonly onAnswered: () => void;
}) {
	const { t } = useMessages(messages);
	const [look] = usePreference(Look);
	const [colors] = usePreference(Own);
	const [chosen, choose] = usePreference(Background);
	const [saved, setOwn] = usePreference(OwnBackgrounds);
	const [city, setCity, problem] = useSlowPreference(CityChoice);
	const own = useMemo(() => readableBackgrounds(saved), [saved]);
	/** What is being made or changed. */
	const [draft, setDraft] = useState<OwnBackground>();
	const tokens = useMemo(() => wholeLook(look, colors, isDark), [look, colors, isDark]);
	const nameOf = useBackgroundName();
	const thumb = `${styles.picture} ${styles.thumb}`;
	const settings = backgroundOf(chosen, own, city);
	const mine = own.find(({ id }) => id === chosen);
	const make = () => {
		const start = settings && OWN_SCENES.includes(settings.scene) ? settings : SHIPPED.drift;
		const { scene, speed, density, strength } = start;
		setDraft({
			id: uuidv7(),
			name: "",
			scene,
			colors: start.colors,
			speed,
			density,
			strength,
			seed: newSeed(),
			...(start.city && { city: start.city }),
		});
	};
	const answer = useEffectEvent(() => {
		if (own.length < MOST_BACKGROUNDS) make();
		onAnswered();
	});
	useEffect(() => {
		if (isAsked) answer();
	}, [isAsked]);
	const save = async (made: OwnBackground, ctx: Context) => {
		const isNew = own.every(({ id }) => id !== made.id);
		await setOwn(isNew ? [...own, made] : own.map((one) => (one.id === made.id ? made : one)), ctx);
		await choose(made.id, ctx);
		setDraft(undefined);
	};
	const remove = async (gone: OwnBackground, ctx: Context) => {
		if (chosen === gone.id) await choose(OFF, ctx);
		await setOwn(
			own.filter(({ id }) => id !== gone.id),
			ctx,
		);
		setDraft(undefined);
	};
	return (
		<>
			<Fold
				isOpenFirst={isOpenFirst}
				picture={
					settings ? (
						<Picture across={SMALL} className={thumb} settings={settings} tokens={tokens} />
					) : (
						<Preview className={thumb} isDark={isDark} look={look} own={colors} style={styleOfPage()} />
					)
				}
				piece="background"
				title={t("background")}
				value={nameOf(chosen)}
			>
				<BackgroundChoice isDark={isDark} layout="six">
					{draft === undefined ? (
						<div className={styles.actions}>
							<Button
								data-background-make=""
								disabled={own.length >= MOST_BACKGROUNDS}
								hierarchy="secondary"
								iconStart={<AddIcon />}
								onClick={make}
							>
								{t("make")}
							</Button>
							{mine ? (
								<Button
									data-background-edit=""
									hierarchy="secondary"
									iconStart={<EditIcon />}
									onClick={() => setDraft(mine)}
								>
									{t("edit")}
								</Button>
							) : null}
							{own.length >= MOST_BACKGROUNDS ? (
								<span className={styles.note}>{t("full", MOST_BACKGROUNDS)}</span>
							) : null}
						</div>
					) : (
						<Maker
							draft={draft}
							isNew={own.every(({ id }) => id !== draft.id)}
							onChange={setDraft}
							onClose={() => setDraft(undefined)}
							onRemove={remove}
							onSave={save}
							tokens={tokens}
						/>
					)}
				</BackgroundChoice>
			</Fold>
			{draft === undefined && chosen === "city" ? (
				<>
					<CityFields onChange={setCity} settings={city} />
					<ErrorLine text={problem} />
				</>
			) : null}
			{settings ? (
				<Choices label={(value) => t(value)} options={THROUGH} preference={ShowThrough} title={t("through")} />
			) : null}
			{settings && DRESS_OF[settings.scene] ? <OnOff preference={MessageField} title={t("messageField")} /> : null}
		</>
	);
}

type Tokens = Parameters<typeof paletteOf>[1];

/** A still picture; `isMoving` for the one being made. */
function Picture({
	settings,
	tokens,
	isMoving = false,
	across,
	className,
}: {
	readonly settings: BackgroundSettings;
	readonly tokens: Tokens;
	readonly isMoving?: boolean;
	readonly across: number;
	readonly className: string | undefined;
}) {
	const palette: Palette = useMemo(() => paletteOf(settings, tokens), [settings, tokens]);
	return (
		<SceneCanvas across={across} className={className} isMoving={isMoving} palette={palette} settings={settings} />
	);
}

const SLIDERS = ["speed", "density", "strength"] as const;

function Maker({
	draft,
	isNew,
	tokens,
	onChange,
	onClose,
	onSave,
	onRemove,
}: {
	readonly draft: OwnBackground;
	readonly isNew: boolean;
	readonly tokens: Tokens;
	readonly onChange: (draft: OwnBackground) => void;
	readonly onClose: () => void;
	readonly onSave: (draft: OwnBackground, ctx: Context) => Promise<void>;
	readonly onRemove: (draft: OwnBackground, ctx: Context) => Promise<void>;
}) {
	const { t } = useMessages(messages);
	const action = useAction();
	const id = useId();
	const place = useRef<HTMLDivElement>(null);
	useEffect(() => {
		place.current?.scrollIntoView({ block: "nearest" });
	}, []);
	const words = useColorWords();
	const isOwn = draft.colors.length === 3;
	const change = (more: Partial<OwnBackground>) => onChange({ ...draft, ...more });
	const named = draft.name.trim() || t(draft.scene);
	return (
		<div className={styles.maker} data-background-maker="" ref={place}>
			<Picture across={LARGE} className={styles.stage} isMoving settings={draft} tokens={tokens} />
			<Options
				chosen={draft.scene}
				label={(value) => t(value)}
				name="scene"
				onPick={(scene) => change({ scene })}
				options={OWN_SCENES}
				title={t("kind")}
			/>
			{draft.scene === "city" ? (
				<CityFields onChange={(city) => change({ city })} settings={draft.city ?? NO_CHOICE} />
			) : null}
			<Options
				chosen={isOwn ? "three" : "ofTheme"}
				label={(value) => t(value)}
				name="scene-colors"
				onPick={(value) =>
					change({ colors: value === "three" ? [...paletteOf({ ...draft, colors: [] }, tokens).inks] : [] })
				}
				options={["ofTheme", "three"] as const}
				title={t("sceneColors")}
			/>
			{isOwn ? (
				<div className={styles.fields}>
					{draft.colors.map((color, at) => (
						<ColorField
							// biome-ignore lint/suspicious/noArrayIndexKey: always the same three places
							key={at}
							label={t("colorNumber", at + 1)}
							onChange={(next) =>
								change({ colors: draft.colors.map((one, place) => (place === at ? next : one)) })
							}
							value={color}
							words={words}
						/>
					))}
				</div>
			) : null}
			{SLIDERS.map((name) => (
				<div className={styles.row} key={name}>
					<label className={styles.title} htmlFor={`${id}-${name}`}>
						{t(name)}
					</label>
					<input
						className={styles.slider}
						data-slider={name}
						id={`${id}-${name}`}
						max={100}
						min={0}
						onChange={({ target }) => change({ [name]: Number(target.value) })}
						step={5}
						style={{ "--at": `${draft[name]}%` } as CSSProperties}
						type="range"
						value={draft[name]}
					/>
				</div>
			))}
			<div className={styles.row}>
				<label className={styles.title} htmlFor={`${id}-name`}>
					{t("name")}
				</label>
				<Input
					id={`${id}-name`}
					maxLength={LONGEST_NAME}
					onValueChange={(name: string) => change({ name })}
					placeholder={t(draft.scene)}
					value={draft.name}
				/>
			</div>
			<div className={styles.actions}>
				<Button
					data-background-save=""
					hierarchy="primary"
					onClick={() => void action.run((ctx) => onSave({ ...draft, name: named }, ctx))}
					pending={action.pending}
				>
					{t("save")}
				</Button>
				<Button
					data-background-shuffle=""
					hierarchy="secondary"
					iconStart={<RefreshIcon />}
					onClick={() => change({ seed: newSeed() })}
				>
					{t("shuffle")}
				</Button>
				<Button hierarchy="tertiary" onClick={onClose}>
					{t("cancel")}
				</Button>
				{isNew ? null : (
					<ConfirmPopover
						act={t("remove")}
						onConfirm={(ctx) => onRemove(draft, ctx)}
						text={t("removeWhat")}
						title={t("removeAsk", named)}
						trigger={
							<Button className={styles.last} data-background-remove="" hierarchy="tertiary" semantic="negative">
								{t("remove")}
							</Button>
						}
					/>
				)}
			</div>
			{action.error ? <div className={styles.problem}>{action.error}</div> : null}
		</div>
	);
}
