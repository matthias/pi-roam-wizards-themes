// The avatar on the person's profile in the settings: a row that unfolds to the figure and every trait to choose. Each
// choice is saved at once.

import { Button } from "@earendil-works/elanor-react";
import {
	ErrorLine,
	KeyboardArrowDownIcon,
	PersonIcon,
	RefreshIcon,
	useMessages,
	ValueRow,
} from "@earendil-works/pi-roam/v1/web";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { OnOff, Options } from "../choices.tsx";
import { messages } from "../messages.ts";
import { AvatarShown, MyAvatar } from "../preference.ts";
import settings from "../settings.module.css";
import { useSlowPreference } from "../slow-set.ts";
import styles from "./avatar.module.css";
import { Figure } from "./figure-view.tsx";
import { GARMENT, HAIR, SKIN } from "./palette.ts";
import type { View } from "./stack.ts";
import { StillFigure } from "./still.tsx";
import { type Avatar, TRAITS } from "./traits.ts";

const GROUPS = ["head", "clothes", "extras"] as const;

const css = (color: number) => `#${color.toString(16).padStart(6, "0")}`;
const names = <Name extends string>(all: Readonly<Record<Name, number>>) => Object.keys(all) as Name[];
const anyOf = <Value,>(all: readonly Value[]) => all[Math.floor(Math.random() * all.length)]!;

/** Someone new. Hats, glasses and beards now and then only. */
function anyone(): Avatar {
	const color = () => anyOf(names(GARMENT));
	const sometimes = <Value extends string>(all: readonly Value[]) => (Math.random() < 0.3 ? anyOf(all) : all[0]!);
	return {
		skin: anyOf(TRAITS.skin),
		hair: { style: anyOf(TRAITS.hair), color: anyOf(names(HAIR)) },
		glasses: sometimes(TRAITS.glasses),
		beard: sometimes(TRAITS.beard),
		hat: { style: sometimes(TRAITS.hat), color: color() },
		top: { style: anyOf(TRAITS.top), color: color() },
		bottom: { style: anyOf(TRAITS.bottom), color: color() },
		shoes: { style: anyOf(TRAITS.shoes), color: color() },
		accessory: { style: sometimes(TRAITS.accessory), color: color() },
	};
}

/** Whether the next look at the profile finds the avatar unfolded: the avatar's own menu sends people there to change it. */
let isAskedFor = false;
export function askForAvatar(): void {
	isAskedFor = true;
}

/** The row on the profile, folded until someone wants to change the avatar. */
export function AvatarRow() {
	const { t } = useMessages(messages);
	const [avatar] = useSlowPreference(MyAvatar);
	const [isOpen, setOpen] = useState(() => isAskedFor);
	const editor = useRef<HTMLLIElement>(null);
	const id = useId();
	useEffect(() => {
		if (isAskedFor) editor.current?.scrollIntoView({ block: "nearest" });
		isAskedFor = false;
	}, []);
	return (
		<>
			<ValueRow
				control={
					<button
						aria-controls={id}
						aria-expanded={isOpen}
						aria-label={t("avatarChange")}
						className={styles.fold}
						data-wizards-avatar-fold=""
						onClick={() => setOpen(!isOpen)}
						type="button"
					>
						<Figure avatar={avatar} className={styles.tile} size={1} view="head" />
						<KeyboardArrowDownIcon />
					</button>
				}
				label={t("avatar")}
			/>
			{isOpen ? (
				<li className={styles.unfolded} id={id} ref={editor}>
					<AvatarEditor />
				</li>
			) : null}
		</>
	);
}

function AvatarEditor() {
	const { t } = useMessages(messages);
	const [avatar, set, problem] = useSlowPreference(MyAvatar);
	const [group, setGroup] = useState<(typeof GROUPS)[number]>("head");
	/** A trait that is something worn: its look, and its color once there is something to see. */
	const worn = (trait: "top" | "bottom" | "shoes" | "hat" | "accessory", view: View) => {
		const { style, color } = avatar[trait];
		return (
			<Trait title={t(`avatar.${trait}`)}>
				<Looks
					chosen={style}
					draw={(style) => ({ ...avatar, [trait]: { style, color } })}
					label={(style) => t(`avatar.${trait}.${style}` as "avatar.top.tee")}
					onPick={(style) => set({ ...avatar, [trait]: { style, color } })}
					options={TRAITS[trait] as readonly string[]}
					title={t(`avatar.${trait}`)}
					view={view}
				/>
				{style === "none" ? null : (
					<Colors
						chosen={color}
						colors={GARMENT}
						label={(color) => t(`avatar.color.${color}`)}
						onPick={(color) => set({ ...avatar, [trait]: { style, color } })}
						title={t("colorOf", t(`avatar.${trait}`))}
					/>
				)}
			</Trait>
		);
	};
	return (
		<div className={settings.section} data-wizards-avatar-section="">
			<OnOff icon={<PersonIcon />} preference={AvatarShown} title={t("avatarPlace")} />
			<div className={styles.maker}>
				<div className={styles.stage}>
					<Figure avatar={avatar} className={styles.body} follows size={2} turns={t("avatarTurn")} view="body" />
					<Button
						data-wizards-avatar-any=""
						hierarchy="tertiary"
						iconStart={<RefreshIcon />}
						onClick={() => set(anyone())}
					>
						{t("avatarAny")}
					</Button>
				</div>
				<div className={styles.traits}>
					<Options
						chosen={group}
						label={(value) => t(value)}
						name="avatar-group"
						onPick={setGroup}
						options={GROUPS}
						title={t("avatar")}
					/>
					{group === "head" ? (
						<>
							<Trait title={t("avatar.skin")}>
								<Colors
									chosen={avatar.skin}
									colors={SKIN}
									label={(skin) => t(`avatar.skin.${skin}`)}
									onPick={(skin) => set({ ...avatar, skin })}
									title={t("avatar.skin")}
								/>
							</Trait>
							<Trait title={t("avatar.hair")}>
								<Looks
									chosen={avatar.hair.style}
									// Without the hat, which would cover it.
									draw={(style) => ({
										...avatar,
										hair: { ...avatar.hair, style },
										hat: { ...avatar.hat, style: "none" },
									})}
									label={(style) => t(`avatar.hair.${style}`)}
									onPick={(style) => set({ ...avatar, hair: { ...avatar.hair, style } })}
									options={TRAITS.hair}
									title={t("avatar.hair")}
									view="head"
								/>
								{avatar.hair.style === "bald" && avatar.beard === "none" ? null : (
									<Colors
										chosen={avatar.hair.color}
										colors={HAIR}
										label={(color) => t(`avatar.color.${color}`)}
										onPick={(color) => set({ ...avatar, hair: { ...avatar.hair, color } })}
										title={t("colorOf", t("avatar.hair"))}
									/>
								)}
							</Trait>
							<Trait title={t("avatar.beard")}>
								<Looks
									chosen={avatar.beard}
									draw={(beard) => ({ ...avatar, beard })}
									label={(beard) => t(`avatar.beard.${beard}`)}
									onPick={(beard) => set({ ...avatar, beard })}
									options={TRAITS.beard}
									title={t("avatar.beard")}
									view="head"
								/>
							</Trait>
						</>
					) : group === "clothes" ? (
						<>
							{worn("top", "body")}
							{worn("bottom", "body")}
							{worn("shoes", "body")}
						</>
					) : (
						<>
							<Trait title={t("avatar.glasses")}>
								<Looks
									chosen={avatar.glasses}
									draw={(glasses) => ({ ...avatar, glasses })}
									label={(glasses) => t(`avatar.glasses.${glasses}`)}
									onPick={(glasses) => set({ ...avatar, glasses })}
									options={TRAITS.glasses}
									title={t("avatar.glasses")}
									view="head"
								/>
							</Trait>
							{worn("hat", "head")}
							{worn("accessory", "body")}
						</>
					)}
				</div>
			</div>
			<ErrorLine text={problem} />
		</div>
	);
}

function Trait({ title, children }: { readonly title: string; readonly children: ReactNode }) {
	return (
		<div className={styles.trait}>
			<span aria-hidden="true" className={styles.traitTitle}>
				{title}
			</span>
			{children}
		</div>
	);
}

type Pick<Value> = {
	readonly title: string;
	readonly chosen: Value;
	readonly label: (value: Value) => string;
	readonly onPick: (value: Value) => void;
};

/** Options as the person's own figure with each. */
function Looks<Value extends string>({
	options,
	draw,
	view,
	...pick
}: Pick<Value> & {
	readonly options: readonly Value[];
	readonly draw: (value: Value) => Avatar;
	readonly view: View;
}) {
	return (
		<Radios {...pick} className={view === "head" ? styles.head : styles.figure} options={options}>
			{(value) => <StillFigure avatar={draw(value)} view={view} />}
		</Radios>
	);
}

function Colors<Value extends string>({
	colors,
	...pick
}: Pick<Value> & { readonly colors: Readonly<Record<Value, number>> }) {
	return (
		<Radios {...pick} className={styles.color} options={names(colors)}>
			{(value) => <span style={{ background: css(colors[value]) }} />}
		</Radios>
	);
}

function Radios<Value extends string>({
	title,
	chosen,
	label,
	onPick,
	options,
	className,
	children,
}: Pick<Value> & {
	readonly options: readonly Value[];
	readonly className: string | undefined;
	readonly children: (value: Value) => ReactNode;
}) {
	const name = useId();
	return (
		<div aria-label={title} className={styles.options} role="radiogroup">
			{options.map((value) => (
				<label className={`${styles.option} ${className}`} key={value} title={label(value)}>
					<input
						aria-label={label(value)}
						checked={value === chosen}
						className={settings.input}
						name={name}
						onChange={() => onPick(value)}
						type="radio"
						value={value}
					/>
					{children(value)}
				</label>
			))}
		</div>
	);
}
