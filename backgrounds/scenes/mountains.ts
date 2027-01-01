// Snowy mountains: ranges behind each other with haze between them, clouds, a hut with a light on, and snow. At night
// a moon and northern lights.

import { alpha } from "../../kit/tokens.ts";
import { drifting, shining, veil } from "./clouds.ts";
import { chimneyTop, hut, hutGlow, hutLight, type Site, seen } from "./hut.ts";
import {
	blend,
	disc,
	downward,
	eased,
	glow,
	type Moment,
	type Pen,
	random,
	shape,
	stamp,
	TURN,
	wrapped,
} from "./kit.ts";
import { type Color, colorOf, layer, layered, noiseOf, raster, type Work } from "./raster.ts";
import { terrain } from "./terrain.ts";

/** The range: ridges that branch, white where snow holds, and rock where it is too steep. */
export function* massif(pen: Pen, fineness: number, { width, height, seed, palette }: Moment): Work {
	const { shine, inks, deep, warm, isDark } = palette;
	const [air, blue, haze] = inks;
	const noise = noiseOf(seed);
	const lean = random(seed, 5, 1) * 40;
	const summit = -0.42 + random(seed, 6, 1) * 0.3;
	const heightAt = (x: number, z: number) => {
		// Bent a little, so that no ridge runs straight.
		const wx = x + noise(x * 0.42 + 7, z * 0.42) * 0.5 + noise(x * 1.9, z * 1.9 + 3) * 0.07;
		const wz = z + noise(x * 0.42, z * 0.42 + 31) * 0.5 + noise(x * 1.9 + 5, z * 1.9) * 0.07;
		let [sum, much, keep] = [0, 0.6, 1];
		for (let n = 0, often = 0.36; n < 9; n++, often *= 2.05, much *= n < 2 ? 0.5 : 0.43) {
			const fold = 1 - Math.abs(noise(wx * often + lean + n * 11.7, wz * often * 1.15 + n * 5.3));
			const sharp = fold * fold;
			sum += sharp * much * keep;
			keep = Math.min(1, sharp * 1.25);
		}
		const away = x / z;
		const rise = eased(z, 2.4, 7);
		const middle = Math.exp(-(((away - summit) / 0.34) ** 2)) * eased(z, 3.6, 6.8);
		const beside = Math.exp(-(((away - summit - 0.85) / 0.26) ** 2)) * eased(z, 4.5, 8);
		return sum * (0.2 + rise * 1.3 + middle * 1.35 + beside * 0.8) - 0.24;
	};
	const of = (color: string) => colorOf(color);
	const white = of(isDark ? blend(blue, shine, 0.78) : blend(shine, warm, 0.05));
	const cool = of(isDark ? blend(air, blue, 0.55) : blend(blend(air, blue, 0.55), haze, 0.35));
	const dusk = of(isDark ? blend(deep, air, 0.6) : blend(blue, deep, 0.25));
	const rock = of(isDark ? blend(deep, blue, 0.28) : blend(blend(deep, warm, 0.22), blue, 0.18));
	const rockLit = of(isDark ? blend(blue, shine, 0.22) : blend(blend(warm, blue, 0.55), shine, 0.35));
	yield* terrain(
		pen,
		{
			width,
			height,
			detail: Math.min(1, 1300 / width) * fineness,
			horizon: 0.64,
			near: 1.9,
			far: 15,
			eye: 0.3,
			sun: 0.55,
			haze: of(isDark ? blend(air, blue, 0.42) : blend(haze, shine, 0.25)),
		},
		heightAt,
		(mix, { lit, steep, high, open, x, z }) => {
			const fine = noise(x * 46, z * 46 + high * 30);
			const holds = steep + fine * 0.07 + (0.5 - open) * -0.16 - high * 0.03;
			const bare = eased(holds + 0.05 * noise(x * 9, high * 14), 0.44, 0.6);
			const light = eased(lit, 0.02, 0.85);
			mix.set(dusk)
				.to(cool, eased(open, 0.05, 0.6) * 0.8 + light * 0.4)
				.to(white, light * 1.02 + 0.06);
			if (bare > 0) {
				const layer = 0.5 + 0.5 * Math.sin(high * 34 + x * 6 + noise(x * 5, z * 5) * 6);
				const stone = [rock[0], rock[1], rock[2]] as const;
				const much = light * (0.75 + layer * 0.25) + fine * 0.08;
				const mixed = [0, 1, 2].map((n) => stone[n]! + (rockLit[n]! - stone[n]!) * Math.min(1, Math.max(0, much)));
				mix.to(mixed as unknown as Color, bare * 0.92);
			}
		},
		(z, high) => {
			const air = 1 - Math.exp(-Math.max(0, z - 1.5) * 0.06);
			const valley = eased(0.55 - high, 0, 0.75) * eased(z, 2, 5) * 0.75;
			return 1 - (1 - air) * (1 - valley);
		},
	);
}

export type Needles = { readonly dark: string; readonly body: string; readonly snow: string; readonly dim: string };

/** A fir: rows of branches that hang, each with snow on it, lit from the left. */
export function fir(
	pen: Pen,
	seed: number,
	x: number,
	base: number,
	tall: number,
	{ dark, body, snow, dim }: Needles,
): void {
	const rows = Math.max(7, Math.min(17, Math.round(tall / 8)));
	const slim = 0.17 + random(seed, 1, 66) * 0.06;
	pen.fillStyle = dark;
	pen.fillRect(x - tall * 0.012, base - tall * 0.12, tall * 0.024, tall * 0.13);
	shape(pen, [x, base - tall, x + tall * 0.012, base - tall * 0.86, x - tall * 0.012, base - tall * 0.86]);
	for (let row = rows; row >= 0; row--) {
		const down = (row + 0.6) / (rows + 0.6);
		const y = base - tall * (1 - down * 0.93);
		const half = tall * slim * down ** 0.85 * (0.82 + random(seed, row, 67) * 0.3);
		const thick = tall * (0.05 + 0.035 * down);
		const twigs = Math.max(4, Math.round(5 + down * 7));
		for (const layer of [0, 1, 2]) {
			for (let twig = 0; twig <= twigs; twig++) {
				const side = (twig / twigs) * 2 - 1;
				const luck = random(seed + row * 7, twig, 68);
				const reach = half * side * (0.86 + luck * 0.24);
				const hang = thick * (0.55 + Math.abs(side) * 0.75 + luck * 0.35);
				const wide = (half / twigs) * 1.25 + thick * 0.12;
				if (layer === 0) {
					pen.fillStyle = side > 0.15 ? dark : body;
					shape(pen, [
						x + reach * 0.35,
						y - thick * 0.75,
						x + reach + wide,
						y + hang * 0.55,
						x + reach,
						y + hang,
						x + reach - wide,
						y + hang * 0.5,
					]);
				} else if (layer === 1) {
					if (luck < 0.42 - down * 0.1) continue;
					pen.fillStyle = side > 0.2 ? dim : snow;
					shape(pen, [
						x + reach * 0.42,
						y - thick * 0.8,
						x + reach + wide * 0.55,
						y + hang * 0.32,
						x + reach - wide * 0.1,
						y + hang * (0.4 + luck * 0.25),
						x + reach - wide * 0.7,
						y + hang * 0.22,
					]);
				}
			}
		}
	}
}

/** A slope of snow from edge to edge, and how high it is at x. */
const slope = (seed: number, n: number, width: number, height: number, base: number, swing: number) => (x: number) =>
	height *
	(base +
		swing * Math.sin((x / width) * TURN * (0.55 + n * 0.2) + random(seed, n, 31) * TURN) +
		swing * 0.3 * Math.sin((x / width) * TURN * 1.9 + random(seed, n, 32) * TURN));

/** Snow the wind has shaped: long soft waves, lit from the left, finer the further away. */
export function* drifts(
	pen: Pen,
	fine: number,
	{ width, height, seed, palette }: Moment,
	n: number,
	at: (x: number) => number,
	far: number,
	lit: Color,
	dim: Color,
): Work {
	const noise = noiseOf(seed + n);
	const sparkle = colorOf(palette.shine);
	yield* raster(pen, width, height, Math.min(0.75, 1000 / width) * fine, (across, down) => {
		const tops = Array.from({ length: across }, (_, x) => (at((x / across) * width) / height) * down);
		const level = down * 0.62;
		return (x, y, mix) => {
			const under = y - tops[x]!;
			if (under < -1) return 0;
			// On the ground: how far away, and how far aside.
			const away = (down * 0.42) / Math.max(4, y - level);
			const aside = ((x - across / 2) / down) * away;
			const wave = (step: number) =>
				layered(noise, (aside + step) * 1.5 + away * 0.8, away * 3.6, 3) +
				0.05 * noise((aside + step) * 9 + away * 5, away * 26);
			const rise = (wave(0.03) - wave(0)) / 0.03;
			const slant = (tops[Math.min(across - 1, x + 3)]! - tops[Math.max(0, x - 3)]!) / 6;
			const light = 0.72 + rise * 0.1 - slant * 1.7 - eased(under / (down * 0.16)) * 0.2 * (1 - far);
			mix.set(dim).to(lit, eased(light, 0, 1));
			if (far < 0.2 && noise(x * 1.7, y * 1.9) > 0.83) mix.to(sparkle, 0.6);
			return Math.min(1, under + 1);
		};
	});
}

/** Where the hut stands. */
function siteOf({ width, height, seed }: Moment): Site {
	const x = width * (0.6 + random(seed, 1, 41) * 0.2);
	const near = slope(seed, 5, width, height, 0.83, 0.035);
	return { x, y: near(x) + height * 0.012, size: Math.min(width * 0.1, height * 0.115) };
}

function* land(pen: Pen, fine: number, moment: Moment): Work {
	const { width, height, seed, density, palette } = moment;
	const { shine, inks, deep, warm, isDark } = palette;
	const [air, range, haze] = inks;
	const hazy = isDark ? blend(air, range, 0.35) : haze;
	yield* massif(pen, fine, moment);
	const snow = isDark ? blend(range, shine, 0.5) : blend(shine, warm, 0.03);
	const dim = isDark ? blend(air, range, 0.45) : blend(blend(haze, range, 0.3), air, 0.12);
	const home = siteOf(moment);
	const fields = [
		{ at: slope(seed, 4, width, height, 0.755, 0.03), far: 0.5, trees: 70, tall: 0.06 },
		{ at: slope(seed, 5, width, height, 0.83, 0.035), far: 0.14, trees: 34, tall: 0.13 },
		{ at: slope(seed, 6, width, height, 0.95, 0.025), far: 0, trees: 0, tall: 0 },
	];
	for (const [n, { at, far, trees, tall }] of fields.entries()) {
		yield* drifts(
			pen,
			fine,
			moment,
			n,
			at,
			far,
			colorOf(blend(snow, hazy, far * 0.8)),
			colorOf(blend(dim, hazy, far * 0.8)),
		);
		const count = Math.round((trees * (0.35 + density * 1.3) * width) / 1400);
		const all = Array.from({ length: count }, (_, tree) => {
			// In groups, with clearings between them.
			const group = Math.floor(random(seed + n, tree, 61) * 6);
			const x = width * (random(seed + n, group, 62) + (random(seed + n, tree, 63) - 0.5) * 0.22);
			const size = height * tall * (0.45 + random(seed + n, tree, 64) ** 1.4 * 0.95);
			return { tree, x, size, y: at(x) + size * 0.05 + random(seed, tree, 65) * height * 0.028 };
		})
			.filter(({ x }) => n !== 1 || Math.abs(x - home.x) > home.size * 1.15)
			.toSorted((one, other) => one.y - other.y);
		pen.fillStyle = alpha(isDark ? deep : blend(range, air, 0.4), (isDark ? 0.3 : 0.24) * (1 - far * 0.6));
		// The light comes from the left, and low.
		for (const { x, y, size } of all)
			shape(pen, [
				x - size * 0.05,
				y,
				x + size * 0.09,
				y - size * 0.02,
				x + size * 1.35,
				y + size * 0.27,
				x + size * 0.12,
				y + size * 0.1,
			]);
		const needles = {
			dark: blend(isDark ? deep : blend(deep, range, 0.12), hazy, far),
			body: blend(isDark ? blend(deep, range, 0.16) : blend(deep, warm, 0.16), hazy, far),
			snow: blend(isDark ? blend(range, shine, 0.42) : shine, hazy, far * 0.8),
			dim: blend(dim, hazy, far * 0.8),
		};
		for (const { x, y, size, tree } of all) {
			fir(pen, seed + tree * 13 + n, x, y, size, needles);
			yield;
		}
	}
	yield* hut(pen, moment, home, blend(snow, hazy, 0.11), blend(dim, hazy, 0.11));
	if (isDark) hutGlow(pen, home, warm);
}

/** Folds of light that sway over the ranges. */
function northernLights(pen: Pen, moment: Moment): void {
	const { width, height, time, seed, palette } = moment;
	const [, , green] = palette.inks;
	for (let band = 0; band < 3; band++) {
		const color =
			band === 1 ? blend(green, palette.shine, 0.35) : band === 2 ? blend(green, palette.inks[1], 0.5) : green;
		const step = 10;
		for (let x = -step; x < width + step; x += step) {
			const at = x / width;
			const phase = random(seed, band, 71) * TURN;
			const fold = Math.sin(at * 5 + time * 0.07 + phase) + 0.5 * Math.sin(at * 11 - time * 0.11 + phase * 2);
			const rays = 0.55 + 0.45 * Math.sin(at * 46 + 5 * Math.sin(at * 7 + time * 0.09) + phase);
			const strength = eased(Math.sin(at * 3.1 + time * 0.045 + phase * 3) * 0.5 + 0.62) * (0.35 + 0.65 * rays);
			const tall = height * (0.24 + 0.09 * rays + 0.04 * fold);
			const foot = height * (0.3 + band * 0.06) + fold * height * 0.055;
			stamp(
				pen,
				moment,
				`light ${band}`,
				[step * 2, 100],
				(own) => {
					// Soft to both sides, so that it runs into the next.
					for (let column = 0; column < step * 2; column++) {
						const share = 1 - Math.abs(column + 0.5 - step) / step;
						own.fillStyle = downward(
							own,
							0,
							100,
							[0, 0.25, 0.6, 1, 0].map((full) => alpha(color, full * share)),
						);
						own.fillRect(column, 0, 1, 100);
					}
				},
				{ x: x - step, y: foot - tall, width: step * 2, height: tall, opacity: strength },
			);
		}
	}
}

export const plainMountains = ({ palette: { ground, inks, isDark } }: Moment): readonly string[] => {
	const [air, range, haze] = inks;
	return isDark
		? [blend(ground, air, 0.3), air, blend(air, range, 0.6)]
		: [blend(air, range, 0.45), blend(air, range, 0.12), blend(air, haze, 0.6), haze];
};

export function mountains(pen: Pen, moment: Moment): void {
	const { width, height, time, density, seed, palette } = moment;
	const { shine, inks, isDark, warm } = palette;
	const [air, range, haze] = inks;
	const all = [width, height] as const;
	const moon = { x: width * (0.3 + random(seed, 2, 3) * 0.12), y: height * 0.15 };
	layer(pen, moment, "sky", all, function* (own, fine) {
		own.fillStyle = downward(own, 0, height * (isDark ? 0.8 : 0.75), plainMountains(moment));
		own.fillRect(0, 0, width, height);
		if (isDark)
			for (let n = 0; n < 170; n++) {
				own.fillStyle = alpha(shine, 0.25 + random(seed, n, 93) * 0.75);
				disc(
					own,
					random(seed, n, 91) * width,
					random(seed, n, 92) * height * 0.6,
					0.5 + random(seed, n, 94) ** 3 * 1.3,
				);
			}
		if (!isDark) yield* veil(own, seed, width, height * 0.62, fine, shine, 0.55);
		yield* shining(
			own,
			width,
			height,
			{ ...moon, size: height * 0.03 },
			isDark
				? { core: shine, around: blend(range, shine, 0.4), much: 0.5 }
				: { core: shine, around: blend(shine, warm, 0.22), much: 1 },
		);
		own.fillStyle = shine;
		disc(own, moon.x, moon.y, height * (isDark ? 0.034 : 0.021));
		if (isDark) {
			own.fillStyle = alpha(range, 0.3);
			for (const [dx, dy, size] of [
				[-0.3, -0.2, 0.25],
				[0.25, 0.25, 0.32],
				[0.3, -0.4, 0.15],
			] as const)
				disc(own, moon.x + dx * height * 0.034, moon.y + dy * height * 0.034, size * height * 0.034);
		}
	});
	if (isDark) northernLights(pen, moment);
	const clouds = isDark
		? { lit: blend(range, shine, 0.3), shade: blend(air, range, 0.35), sky: air, sun: -0.6 }
		: { lit: shine, shade: blend(blend(air, haze, 0.55), range, 0.3), sky: haze, sun: -0.6 };
	const wide = Math.max(width * 0.3, 360);
	const float = (n: number, up: number, size: number, pace: number, opacity = 1) =>
		drifting(pen, moment, clouds, { n, foot: height * up, wide: wide * size, pace, opacity });
	float(0, 0.24, 1.15, 2.6, isDark ? 0.6 : 0.95);
	float(1, 0.34, 0.8, 2.1, isDark ? 0.55 : 0.9);
	layer(pen, moment, "land", all, (own, fine) => land(own, fine, moment));
	// Mist in the valley.
	float(2, 0.72, 1.5, 4, isDark ? 0.3 : 0.5);
	float(3, 0.7, 1.2, 3, isDark ? 0.3 : 0.45);
	const home = siteOf(moment);
	const [fromX, fromY] = seen(home, chimneyTop);
	const smoke = isDark ? shine : blend(range, haze, 0.2);
	for (let puff = 0; puff < 14; puff++) {
		const age = wrapped(time / 11 + puff / 14, 1);
		const wide = home.size * (0.09 + age * 0.32) * 2;
		const place = {
			x: fromX + home.size * age * (0.8 + 0.25 * Math.sin(age * 5 + time * 0.3)) - wide / 2,
			y: fromY - home.size * age * 1.5 - wide / 2,
			width: wide,
			height: wide,
		};
		const opacity = (isDark ? 0.5 : 0.9) * (1 - age) * eased(age, 0, 0.08);
		// At night the lowest has some of the light of the windows.
		const warmed = isDark ? 0.5 * (1 - eased(age, 0, 0.35)) : 0;
		for (const [name, color, share] of [
			["smoke", smoke, 1 - warmed],
			["warm smoke", warm, warmed],
		] as const)
			stamp(pen, moment, name, [64, 64], (own) => glow(own, 32, 32, 32, color, 1), {
				...place,
				opacity: opacity * share,
			});
	}
	if (isDark) hutLight(pen, moment, home);
	const flakes = Math.round(((40 + density * 260) * width * height) / 1_300_000);
	pen.fillStyle = shine;
	for (let n = 0; n < flakes; n++) {
		const near = random(seed, n, 101) ** 2.2;
		const way = height + 30;
		const fall = 16 + near * 52;
		const x =
			random(seed, n, 102) * (width + 80) +
			time * (4 + near * 13) +
			Math.sin(time * (0.5 + near * 0.5) + n) * (5 + near * 16);
		pen.globalAlpha = isDark ? 0.45 + near * 0.4 : 0.75 + near * 0.25;
		disc(
			pen,
			wrapped(x, width + 40) - 20,
			wrapped(random(seed, n, 103) * way + time * fall, way) - 15,
			0.9 + near * 3.4,
		);
	}
	pen.globalAlpha = 1;
}
