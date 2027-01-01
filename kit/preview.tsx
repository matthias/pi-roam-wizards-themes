// Pi Roam's page drawn small, in the colors a theme gives it.

import { type CSSProperties, useMemo } from "react";
import { type Choice, lookOf, RAIL, type StyleChoice } from "./look.ts";
import type { OwnColors } from "./own.ts";

const color = (token: string) => `var(--semantic-color-${token})`;
const CANVAS = color("background-canvas");
const INK = color("text-primary");
const LINE = color("border-secondary");

/** The colors of `look`, for a picture to draw with. */
function useTokens(look: Choice, own: OwnColors, isDark: boolean): CSSProperties {
	return useMemo(() => {
		const sheet = lookOf(look, own).sheets[isDark ? 1 : 0];
		return Object.fromEntries(Object.entries(sheet).map(([name, value]) => [`--${name}`, value])) as CSSProperties;
	}, [look, own, isDark]);
}

/** Only the colors: the sidebar, the page, its text, and what stands out. */
export function Swatch({
	look,
	own,
	isDark,
	className,
}: {
	readonly look: Choice;
	readonly own: OwnColors;
	readonly isDark: boolean;
	readonly className: string | undefined;
}) {
	return (
		<svg
			aria-hidden="true"
			className={className}
			focusable="false"
			style={useTokens(look, own, isDark)}
			viewBox="0 0 90 40"
		>
			<rect fill={CANVAS} height="40" width="90" />
			<rect fill={RAIL[look === "pi" ? "pi" : "theme"]} height="40" width="24" />
			<g fill={INK}>
				<rect height="3" opacity="0.8" rx="1.5" width="24" x="33" y="13" />
				<rect height="3" opacity="0.35" rx="1.5" width="30" x="33" y="23" />
			</g>
			<circle cx="76" cy="20" fill={color("background-fill-primary")} r="5" />
		</svg>
	);
}

/** `look` in the light or the dark of it, its page set into the frame or not (`style`). */
export function Preview({
	look,
	own,
	style,
	isDark,
	className,
	letters,
}: {
	readonly look: Choice;
	readonly own: OwnColors;
	readonly style: StyleChoice;
	readonly isDark: boolean;
	readonly className: string | undefined;
	/** The font of a heading written out, in place of a line for it. */
	readonly letters?: string | undefined;
}) {
	const tokens = useTokens(look, own, isDark);
	const isRounded = style === "rounded";
	const corner = isRounded ? 5 : style === "pixel" ? 0 : 2;
	const line = look === "contrast" ? color("border-primary") : LINE;
	return (
		<svg aria-hidden="true" className={className} focusable="false" style={tokens} viewBox="0 0 180 112">
			<rect fill={isRounded ? RAIL[look === "pi" ? "pi" : "theme"] : CANVAS} height="112" width="180" />
			{isRounded ? (
				<rect
					fill={CANVAS}
					height="104"
					rx="6"
					stroke="rgb(0 0 0 / 0.06)"
					strokeWidth="0.75"
					width="127"
					x="49"
					y="4"
				/>
			) : (
				<path d="M49 0v112" stroke={LINE} strokeWidth="0.75" />
			)}
			<rect
				fill={isRounded ? CANVAS : INK}
				fillOpacity={isRounded ? 1 : 0.14}
				height="12"
				rx={isRounded ? 4 : corner}
				width="39"
				x="5"
				y="25"
			/>
			<g fill={INK}>
				<rect height="3" opacity="0.45" rx="1.5" width="20" x="10" y="12" />
				<rect fill={color("background-fill-selected")} height="3" rx="1.5" width="24" x="10" y="29.5" />
				<rect height="3" opacity="0.3" rx="1.5" width="28" x="10" y="43" />
				<rect height="3" opacity="0.3" rx="1.5" width="18" x="10" y="55" />
			</g>
			<rect
				fill={color("background-fill-secondary")}
				height="14"
				rx={corner}
				stroke={look === "contrast" ? line : "none"}
				strokeWidth="0.75"
				width="50"
				x="116"
				y="13"
			/>
			<g fill={INK}>
				<rect height="3" opacity="0.6" rx="1.5" width="36" x="123" y="18.5" />
				{letters === undefined ? (
					<rect height="4" opacity="0.8" rx="2" width="50" x="60" y="37" />
				) : (
					<text style={{ fontFamily: letters, fontSize: 17, fontWeight: 500 }} x="60" y="42">
						Aa
					</text>
				)}
				<rect height="3" opacity="0.35" rx="1.5" width="94" x="60" y="48" />
				<rect height="3" opacity="0.35" rx="1.5" width="80" x="60" y="56" />
				<rect height="3" opacity="0.35" rx="1.5" width="46" x="60" y="64" />
			</g>
			<rect
				fill={color("background-surface")}
				height="18"
				rx={corner}
				stroke={line}
				strokeWidth="0.75"
				width="106"
				x="60"
				y="83"
			/>
			<path d="M67 92h5m-2.5-2.5v5" opacity="0.6" stroke={INK} strokeLinecap="round" />
			<rect fill={color("background-fill-primary")} height="10" rx={corner} width="10" x="152" y="87" />
		</svg>
	);
}
