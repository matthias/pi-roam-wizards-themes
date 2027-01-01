// What a person makes of the themes themselves: colors, fonts, sizes and backgrounds, and that text stays readable on all.

import assert from "node:assert/strict";
import { it } from "node:test";
import { readPreferenceValue } from "@earendil-works/pi-roam/v1/preferences";
import { parseColor } from "../kit/color.ts";
import { CHOICES, Look, Own, Style, wholeLook } from "../kit/look.ts";
import { type OwnColors, ownSheets } from "../kit/own.ts";
import { contrast, type Tokens } from "../kit/tokens.ts";
import {
	type BackgroundSettings,
	backgroundOf,
	type OwnBackground,
	SHIPPED,
} from "../plugins/backgrounds/backgrounds.ts";
import { moonAt, sunAt } from "../plugins/backgrounds/city/heavens.ts";
import {
	CITIES,
	citiesWith,
	cityNear,
	cityOf,
	cityOfZone,
	hoursAhead,
	keyOf,
} from "../plugins/backgrounds/city/places.ts";
import { spotFor, timeFor } from "../plugins/backgrounds/city/spot.ts";
import { edgesOf, glassOf, paletteOf, THROUGH } from "../plugins/backgrounds/glass.ts";
import { Background, OFF, OwnBackgrounds, readableBackgrounds } from "../plugins/backgrounds/preference.ts";
import { LANDMARKS } from "../plugins/backgrounds/scenes/landmarks.ts";
import { SCENE_NAMES, SCENES } from "../plugins/backgrounds/scenes.ts";
import { sheetOf as glassSheetOf } from "../plugins/backgrounds/sheet.ts";
import { FONT_NAMES, SIZES } from "../plugins/themes/fonts.ts";
import { FontChoice, FontSize } from "../plugins/themes/preference.ts";
import { type Chosen, sheetOf } from "../plugins/themes/sheet.ts";

const DEFAULT: Chosen = {
	look: "pi",
	own: Own.default,
	style: Style.default,
	font: FontChoice.default,
	size: FontSize.default,
};

const PARTS = ["00", "40", "80", "c0", "ff"];
const COLORS = PARTS.flatMap((r) => PARTS.flatMap((g) => PARTS.map((b) => `#${r}${g}${b}`)));

/** The texts that stand on the page, not on a button. */
const ON_PAGE = /^semantic-color-text-(?!on-primary-fill)/;

function assertReads(what: string, tokens: Tokens, grounds: readonly string[]): void {
	for (const [name, color] of Object.entries(tokens))
		if (ON_PAGE.test(name))
			for (const ground of grounds) {
				const found = contrast(color, ground);
				assert.ok(found >= 4.5, `${what}: ${name} ${color} on ${ground} is ${found.toFixed(2)}`);
			}
}

it("reads a color as people write it", () => {
	const same = { "#c2410c": ["c2410c", " #C2410C ", "rgb(194, 65, 12)", "rgb(194 65 12)", "rgba(194, 65, 12, 1)"] };
	for (const [hex, texts] of Object.entries(same)) for (const text of texts) assert.equal(parseColor(text), hex, text);
	assert.equal(parseColor("#fa0"), "#ffaa00");
	assert.equal(parseColor("hsl(120, 100%, 50%)"), "#00ff00");
	assert.equal(parseColor("hsl(120deg 100% 50%)"), "#00ff00");
	assert.equal(parseColor("oklch(1 0 0)"), "#ffffff");
	assert.equal(parseColor("oklch(0% 0 0)"), "#000000");
	for (const text of ["", "#12", "#12345", "nonsense", "rgb(1, 2)", "rgb(0 0 0 / 50%)", "url(x)", "#c2410c80"])
		assert.equal(parseColor(text), undefined, text);
});

it("keeps text readable in whatever colors a person picks", () => {
	for (const [at, main] of COLORS.entries())
		for (const ground of ["", COLORS[(at * 7 + 31) % COLORS.length]!, COLORS[(at * 3 + 62) % COLORS.length]!])
			for (const text of ["", COLORS[(at * 11 + 5) % COLORS.length]!])
				for (const [scheme, tokens] of ownSheets({ main, ground, text }).entries()) {
					const what = `${main} on "${ground}" with "${text}", ${scheme === 0 ? "light" : "dark"}`;
					const color = (name: string) => tokens[`semantic-color-${name}`]!;
					assertReads(
						what,
						tokens,
						["canvas", "surface", "fill-secondary"].map((one) => color(`background-${one}`)),
					);
					for (const state of ["", "-hover", "-active"])
						assert.ok(
							contrast(color("text-on-primary-fill"), color(`background-fill-primary${state}`)) >= 4.5,
							`${what}: the button${state}`,
						);
				}
});

it("keeps text readable over the brightest and the darkest of every background", () => {
	const loud: BackgroundSettings = { ...SHIPPED.lines, colors: ["#ffff00", "#0000ff", "#ff0000"], strength: 100 };
	const owns: readonly OwnColors[] = [
		Own.default,
		{ main: "#00c080", ground: "#808080", text: "" },
		{ main: "#ffee00", ground: "#ff0040", text: "#404040" },
	];
	const looks = CHOICES.flatMap((look) => (look === "own" ? owns : [Own.default]).map((own) => ({ look, own })));
	for (const { look, own } of looks)
		for (const isDark of [false, true]) {
			const tokens = wholeLook(look, own, isDark);
			for (const settings of [...Object.values(SHIPPED), loud])
				for (const through of THROUGH) {
					const glass = glassOf(tokens, paletteOf(settings, tokens), through);
					const what = `${look} ${own.ground}, ${isDark ? "dark" : "light"}, ${settings.scene}, ${through}`;
					assertReads(what, { ...tokens, ...glass.tokens }, glass.grounds);
				}
		}
});

it("sets every text color it changes for the light and for the dark", () => {
	const names = (block: string) => [...block.matchAll(/--(semantic-color-[\w-]+):/g)].map(([, name]) => name).sort();
	for (const look of CHOICES)
		for (const background of SCENE_NAMES)
			for (const through of THROUGH) {
				const css = glassSheetOf({ look, own: Own.default, background, ownBackgrounds: [], through });
				const blocks = css.split("}").filter((block) => block.includes("--wizards-glass:"));
				assert.ok(blocks.length >= 2);
				for (const block of blocks)
					assert.deepEqual(names(block), names(blocks[0]!), `${look}, ${background}, ${through}`);
			}
});

const channels = (color: string) => [1, 3, 5].map((at) => Number.parseInt(color.slice(at, at + 2), 16));

/** Notes every color a scene paints with. */
function recorder() {
	const colors = new Set<string>();
	const note = (value: unknown) => {
		if (typeof value === "string") colors.add(value);
	};
	const gradient = { addColorStop: (_at: number, color: string) => note(color) };
	const pen = new Proxy({} as Record<string, unknown>, {
		get: (held, name: string) =>
			name.startsWith("create") ? () => gradient : name in held ? held[name] : () => undefined,
		set: (held, name: string, value) => {
			if (name === "fillStyle" || name === "strokeStyle") note(value);
			held[name] = value;
			return true;
		},
	});
	return { colors, pen: pen as unknown as CanvasRenderingContext2D };
}

it("paints every background with nothing but its palette, which is what the page counts on", () => {
	for (const isDark of [false, true]) {
		const tokens = wholeLook("pi", Own.default, isDark);
		for (const scene of SCENE_NAMES) {
			const palette = paletteOf(SHIPPED[scene], tokens);
			const all = [palette.ground, ...palette.inks, palette.shine, palette.warm, palette.deep].map(channels);
			const isMix = (color: string) =>
				channels(color).every(
					(part, at) =>
						part >= Math.min(...all.map((one) => one[at]!)) && part <= Math.max(...all.map((one) => one[at]!)),
				);
			const { colors, pen } = recorder();
			for (const time of [0, 20, 75])
				SCENES[scene].draw(pen, { width: 1200, height: 800, time, density: 0.5, seed: 7, palette });
			assert.ok(colors.size > 0, `${scene} paints`);
			for (const color of colors) assert.ok(isMix(color), `${scene} paints ${color}`);
			const light = (color: string) => contrast(color.slice(0, 7), "#000000");
			const edges = edgesOf(palette).map(light);
			for (const color of colors) {
				assert.ok(light(color) >= Math.min(...edges) - 0.01, `${scene}: ${color} is darker than counted on`);
				assert.ok(light(color) <= Math.max(...edges) + 0.01, `${scene}: ${color} is brighter than counted on`);
			}
		}
	}
});

it("knows the city of a time zone and what a place was called", () => {
	assert.equal(new Set(CITIES.map(keyOf)).size, CITIES.length);
	for (const { zone, latitude, longitude } of CITIES) {
		assert.equal(Number.isFinite(hoursAhead(zone, Date.UTC(2026, 0, 1))), true, zone);
		assert.ok(Math.abs(latitude) < 90 && Math.abs(longitude) <= 180, zone);
	}
	assert.equal(cityOfZone("Europe/Vienna").name, "Vienna");
	assert.equal(cityOfZone("Asia/Calcutta").name, "Mumbai", "by the name a zone had before");
	assert.equal(cityOfZone("Africa/Lome").country.length, 2, "a zone without a city has one nearby");
	const countryOf = (code: string) => (code === "BR" ? "Brazil" : code);
	assert.equal(citiesWith("wien", countryOf)[0]?.name, "Vienna");
	assert.equal(citiesWith("sao", countryOf)[0]?.name, "São Paulo");
	assert.ok(citiesWith("brazil", countryOf).length > 5);
	assert.equal(cityNear(48.3, 16.3).name, "Vienna");
	for (const known of Object.keys(LANDMARKS)) assert.ok(cityOf(known), known);
});

it("has the sun and the moon where they stand", () => {
	const minutes = 60_000;
	const crossing = (from: number, latitude: number, longitude: number, isUp: boolean) => {
		for (let at = from; ; at += minutes)
			if (sunAt(at, latitude, longitude).height < -0.83 !== isUp) return new Date(at).toISOString().slice(11, 16);
	};
	const near = (one: string, other: string) => {
		const [a, b] = [one, other].map((time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3)));
		assert.ok(Math.abs(a! - b!) <= 3, `${one}, not ${other}`);
	};
	// Vienna, at midsummer and at the end of December.
	near(crossing(Date.UTC(2026, 5, 21), 48.21, 16.37, true), "02:54");
	near(crossing(Date.UTC(2026, 5, 21, 12), 48.21, 16.37, false), "18:58");
	near(crossing(Date.UTC(2026, 11, 28), 48.21, 16.37, true), "06:45");
	// Sydney, where the sun stands in the north.
	const noon = sunAt(Date.UTC(2026, 11, 21, 2), -33.87, 151.21);
	assert.ok(noon.height > 78 && (noon.way < 30 || noon.way > 330));
	for (const [full, age] of [
		[Date.UTC(2026, 11, 24, 1, 28), 0.5],
		[Date.UTC(2026, 7, 12, 17, 37), 1],
	] as const) {
		const away = Math.abs(moonAt(full, 48, 16).age - age);
		assert.ok(Math.min(away, 1 - away) < 0.01, `${full}`);
	}
	const spot = spotFor({ place: "Tokyo, JP", hour: 7.5 });
	const shown = timeFor({ place: "Tokyo, JP", hour: 7.5 }, spot, Date.UTC(2026, 5, 1, 20));
	assert.equal(new Date(shown).toISOString(), "2026-06-01T22:30:00.000Z", "a fixed hour is that of the place");
});

it("paints a city at every hour with nothing but its palette", () => {
	for (const isDark of [false, true]) {
		const palette = paletteOf(SHIPPED.city, wholeLook("pi", Own.default, isDark));
		const light = (color: string) => contrast(color.slice(0, 7), "#000000");
		const edges = edgesOf(palette).map(light);
		for (const place of ["Vienna, AT", "Paris, FR", "New York, US", "Tokyo, JP", "Cairo, EG", "Madrid, ES"])
			for (let hour = 0; hour < 24; hour += 3) {
				const settings = { place, hour };
				const spot = spotFor(settings);
				const now = timeFor(settings, spot, Date.UTC(2026, 11, 28));
				const { colors, pen } = recorder();
				SCENES.city.draw(pen, { width: 1200, height: 800, time: 24, density: 0.5, seed: 7, palette, spot, now });
				for (const color of colors) {
					assert.match(color, /^#[0-9a-f]{6}([0-9a-f]{2})?$/, `${place}, ${hour}`);
					assert.ok(light(color) >= Math.min(...edges) - 0.01, `${place}, ${hour}: ${color} is too dark`);
					assert.ok(light(color) <= Math.max(...edges) + 0.01, `${place}, ${hour}: ${color} is too bright`);
				}
			}
	}
});

it("changes nothing until a person chooses something", () => {
	assert.equal(sheetOf(DEFAULT), "");
	assert.equal(backgroundOf(Background.default, []), undefined);
	assert.equal(Background.default, OFF);
	for (const size of SIZES) assert.equal(sheetOf({ ...DEFAULT, size }) === "", size === 100, `${size} %`);
	for (const font of FONT_NAMES) assert.equal(sheetOf({ ...DEFAULT, font }) === "", font === "style", font);
});

it("keeps what people had chosen before", () => {
	for (const value of ["pi", "cobalt", "violet", "berry", "petrol", "brick", "forest", "ocean"])
		assert.equal(readPreferenceValue(Look, { version: 1, value }), value);
	for (const value of ["pi", "rounded"]) assert.equal(readPreferenceValue(Style, { version: 1, value }), value);
});

it("keeps a background as plain settings, and none that is broken", () => {
	const mine: OwnBackground = { ...SHIPPED.waves, id: "one", name: "Mine", colors: ["#102030", "#405060", "#708090"] };
	const read = (value: unknown) =>
		readableBackgrounds(readPreferenceValue(OwnBackgrounds, { version: 1, value: value as never }));
	for (const scene of SCENE_NAMES) assert.deepEqual(read([{ ...mine, scene }]), [{ ...mine, scene }], scene);
	assert.deepEqual(read([mine]), [mine]);
	const tokyo: OwnBackground = { ...mine, scene: "city", city: { place: "Tokyo, JP", hour: 21.5 } };
	assert.deepEqual(read([tokyo]), [tokyo], "a city keeps its place and time");
	assert.equal(backgroundOf("one", [mine]), mine);
	assert.equal(backgroundOf("gone", [mine]), undefined, "off, once it is deleted");
	for (const broken of [{ scene: "toString" }, { colors: ["red"] }, { speed: 1e9 }, { name: "x".repeat(400) }])
		assert.deepEqual(
			read([{ ...mine, ...broken }, mine]),
			[mine],
			`${JSON.stringify(broken)} takes no other with it`,
		);
});
