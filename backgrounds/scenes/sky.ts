// A summer sky with heaped clouds over green hills, soap bubbles that rise, and once in a while a small whale. At night
// a moon and stars.

import type { Palette } from "../glass.ts";
import { alpha } from "../../kit/tokens.ts";
import { drifting, shining, veil } from "./clouds.ts";
import { blend, disc, downward, eased, type Moment, type Pen, random, TURN, wrapped } from "./kit.ts";
import { type Color, colorOf, layer, layered, noiseOf, raster, type Work } from "./raster.ts";
import { terrain, type View } from "./terrain.ts";

/** Where the sun or the moon is, of the width and the height. */
const LIGHT = { x: 0.78, y: 0.17 };

/** Rolling hills with meadows and groups of trees. Lit from the left, so the picture is turned round for our sun. */
function* hills(pen: Pen, fine: number, { width, height, density, seed, palette }: Moment): Work {
	const { shine, inks, deep, warm, isDark } = palette;
	const [air, grass, pale] = inks;
	const noise = noiseOf(seed);
	const heightAt = (x: number, z: number) => {
		const [u, v] = [x + noise(x * 0.3, z * 0.3) * 0.7, z + noise(x * 0.3 + 9, z * 0.3) * 0.7];
		const roll = noise(u * 0.34 + 3, v * 0.42) * 0.62 + noise(u * 0.8 + 17, v * 0.9) * 0.14;
		return roll * (0.3 + eased(z, 1.5, 9) * 1.15) + eased(z, 4, 16) * 0.75 + noise(x * 3, z * 3) * 0.008;
	};
	const view: View = {
		width,
		height,
		detail: Math.min(1, 1300 / width) * fine,
		horizon: 0.66,
		near: 1.25,
		far: 24,
		eye: 0.52,
		sun: 0.62,
		haze: colorOf(isDark ? blend(air, pale, 0.3) : blend(pale, air, 0.3)),
	};
	const [bright, green, dark, straw] = [
		isDark ? blend(grass, pale, 0.42) : blend(blend(grass, shine, 0.22), warm, 0.14),
		isDark ? blend(grass, deep, 0.12) : grass,
		isDark ? blend(grass, deep, 0.75) : deep,
		isDark ? blend(grass, pale, 0.25) : blend(blend(grass, warm, 0.42), shine, 0.2),
	].map(colorOf) as unknown as readonly [Color, Color, Color, Color];
	const petal = colorOf(isDark ? blend(pale, shine, 0.4) : shine);
	const hazeAt = (z: number) => (1 - Math.exp(-Math.max(0, z - 1.6) * 0.085)) * (isDark ? 0.85 : 0.92);
	yield* terrain(
		pen,
		view,
		heightAt,
		(mix, { lit, open, x, z }) => {
			const light = eased(lit, 0.25, 1.02);
			// Blades up close, then tufts, then whole meadows.
			const near = 1 - eased(z, 1.4, 4.5);
			const blades = noise(x * 150, z * 34) * near + noise(x * 46, z * 15) * (1 - eased(z, 3, 9)) * 0.7;
			const meadow = layered(noise, x * 0.9 + 50, z * 0.6, 3);
			mix.set(dark)
				.to(green, 0.3 + light * 0.75 + blades * 0.22 + (open - 0.5) * 0.4)
				.to(bright, eased(light + blades * 0.24, 0.45, 1.25) * 0.85)
				.to(straw, eased(meadow, 0.02, 0.42) * 0.55 * (0.35 + light * 0.65));
			// Flowers, in patches.
			if (z < 4 && noise(x * 1.7 + 80, z * 1.7) > 0.12 && noise(x * 95, z * 50 + 7) > 0.8)
				mix.to(petal, 0.75 * near + 0.1);
		},
		hazeAt,
	);
	// The trees, from the back to the front, where no hill is before them.
	const project = (x: number, z: number, high: number) => ({
		x: (x / z / (width / height) + 0.5) * width,
		y: height * (view.horizon - (high - view.eye) / z),
	});
	const isSeen = (x: number, z: number, y: number) => {
		for (let n = 1; n < 40; n++) {
			const nearer = view.near + ((z - view.near) * n) / 40;
			if (project(0, nearer, heightAt((x / z) * nearer, nearer)).y < y - 1.5) return false;
		}
		return true;
	};
	const hazed = isDark ? blend(air, pale, 0.3) : blend(pale, air, 0.3);
	const woods = Array.from({ length: 34 + Math.round(density * 90) }, (_, n) => {
		const group = Math.floor(random(seed, n, 61) * 11);
		const z = 3.2 + random(seed, group, 62) ** 1.3 * 13 + (random(seed, n, 63) - 0.5) * 1.1;
		const aside = random(seed, group, 64) - 0.5 + (random(seed, n, 65) - 0.5) * 0.16;
		return { n, z, x: aside * (width / height) * z * 1.05 };
	}).toSorted((one, other) => other.z - one.z);
	for (const { n, z, x } of woods) {
		yield;
		const high = heightAt(x, z);
		const at = project(x, z, high);
		if (!isSeen(x, z, at.y)) continue;
		const size = (height * (0.17 + random(seed, n, 66) * 0.13)) / z;
		const far = hazeAt(z);
		const [shade, leaf, top] = [
			isDark ? blend(grass, deep, 0.8) : blend(deep, air, 0.06),
			isDark ? blend(grass, deep, 0.35) : blend(deep, grass, 0.5),
			isDark ? blend(grass, pale, 0.3) : blend(blend(grass, warm, 0.2), shine, 0.12),
		].map((color) => blend(color, hazed, far)) as [string, string, string];
		pen.fillStyle = alpha(blend(isDark ? deep : blend(deep, air, 0.1), hazed, far * 0.7), 0.5);
		pen.beginPath();
		pen.ellipse(at.x + size * 0.75, at.y + size * 0.03, size * 1.05, size * 0.15, 0, 0, TURN);
		pen.fill();
		pen.fillStyle = shade;
		pen.fillRect(at.x - size * 0.04, at.y - size * 0.5, size * 0.08, size * 0.52);
		// Tufts of leaves, each as light as the way it faces: from below to above, so that light ones lie on dark ones.
		const crowns = Array.from({ length: 5 }, (_, one) => ({
			x: (random(seed + n, one, 67) - 0.5) * 0.62,
			y: (random(seed + n, one, 68) - 0.55) * 0.62,
			size: 0.26 + random(seed + n, one, 69) * 0.14,
		}));
		const tufts = Math.max(40, Math.min(620, Math.round(size * size * 0.09)));
		const small = size * Math.max(0.03, 0.95 / Math.sqrt(tufts)) * 0.62;
		const all = Array.from({ length: tufts }, (_, tuft) => {
			const crown = crowns[tuft % crowns.length]!;
			const turn = random(seed + n, tuft, 70) * TURN;
			const out = Math.sqrt(random(seed + n, tuft, 71));
			const [dx, dy] = [Math.cos(turn) * out, Math.sin(turn) * out];
			const [px, py] = [crown.x + dx * crown.size, crown.y + dy * crown.size];
			const light = 0.46 - dx * 0.24 - dy * 0.34 - px * 0.3 - py * 0.42 + (random(seed + n, tuft, 72) - 0.5) * 0.34;
			return { px, py, light };
		}).toSorted((one, other) => one.light - other.light);
		const steps = 7;
		for (let step = 0; step < steps; step++) {
			const share = step / (steps - 1);
			pen.fillStyle = share < 0.5 ? blend(shade, leaf, share * 2) : blend(leaf, top, share * 2 - 1);
			pen.beginPath();
			for (const { px, py, light } of all) {
				if (Math.max(0, Math.min(steps - 1, Math.floor(light * steps))) !== step) continue;
				const [cx, cy] = [at.x + px * size, at.y + (py * 0.95 - 0.78) * size];
				pen.moveTo(cx + small, cy);
				pen.ellipse(cx, cy, small * 1.15, small * 0.85, -0.5, 0, TURN);
			}
			pen.fill();
		}
	}
}

/** A soap bubble: clear in the middle, colors that run over its skin, and the sky and the sun mirrored in it twice. */
export function* bubble(
	pen: Pen,
	fine: number,
	n: number,
	wide: number,
	soft: number,
	{ seed, palette }: Moment,
): Work {
	const { shine, inks, warm, deep, isDark } = palette;
	const noise = noiseOf(seed + n);
	const [white, sky, meadow, rose, pale, dark] = [
		shine,
		inks[0],
		inks[1],
		blend(warm, shine, 0.25),
		inks[2],
		isDark ? inks[0] : blend(inks[0], deep, 0.35),
	].map(colorOf) as unknown as readonly [Color, Color, Color, Color, Color, Color];
	const films = [rose, pale, meadow, sky, white];
	yield* raster(pen, wide, wide, fine, (across) => (column, row, mix) => {
		const [x, y] = [((column + 0.5) / across) * 2.1 - 1.05, ((row + 0.5) / across) * 2.1 - 1.05];
		const away = Math.hypot(x, y);
		if (away > 1.04) return 0;
		const rim = eased(away, 0.35, 1) ** 3.2;
		// The skin is thicker below: bands that lie across it and swirl.
		const swirl = noise(x * 1.5 + 4, y * 1.5) * 1.6 + noise(x * 3.4, y * 3.4 + 8) * 0.5;
		const band = wrapped((y * 1.5 + 1.6) * (1.1 + away * 1.3) + swirl, films.length);
		const film = Math.floor(band);
		mix.set(films[film]!).to(films[(film + 1) % films.length]!, eased(band - film));
		let much = 0.05 + rim * (isDark ? 0.5 : 0.62);
		mix.to(white, 0.18 + rim * 0.22);
		mix.to(dark, eased(away, 0.93, 1) * 0.45);
		// Light on the side of the sun, bent along the edge, and once more small and upside down across from it.
		const mirror = (side: number, from: number, to: number, wideness: number, strength: number) => {
			const turn = Math.abs(Math.atan2(-y * side, x * side) - 0.85);
			const edge = soft + 0.05;
			const here =
				eased(away, from, from + edge) *
				(1 - eased(away, to - edge, to)) *
				(1 - eased(turn, wideness, wideness + edge * 1.7));
			// A window's bar, so faint that it only breaks the light.
			return here * strength * (1 - 0.35 * eased(0.05 - Math.abs(turn - 0.02), 0, 0.03));
		};
		const light =
			mirror(1, 0.6, 0.88, 0.36, isDark ? 0.75 : 0.98) + mirror(-1, 0.7, 0.86, 0.24, isDark ? 0.35 : 0.55);
		if (light > 0) {
			mix.to(white, light);
			much += (1 - much) * light;
		}
		return much * (1 - eased(away, 1 - soft - 0.03, 1 + soft * 0.4));
	});
}

/** A small whale that crosses the sky once in a while. */
function swimmer(pen: Pen, { width, height, time, seed, palette }: Moment): void {
	const every = 75;
	const way = ((time + 60) % every) / 26;
	if (way >= 1) return;
	const turn = Math.floor((time + 60) / every);
	const size = Math.min(width, height) * 0.075;
	pen.save();
	pen.translate(
		-size * 2 + way * (width + size * 4),
		height * (0.34 + random(seed, turn, 31) * 0.2) + Math.sin(time * 0.9) * size * 0.35,
	);
	pen.rotate(Math.cos(time * 0.9) * 0.1);
	whale(pen, palette, size, Math.sin(time * 2.4));
	pen.restore();
}

/** Its middle at 0, 0, looking to the right, from about -1.7 to 1.2 times `size`. `flap` is where its tail is, -1 to 1. */
export function whale(pen: Pen, { shine, inks, deep, isDark }: Palette, size: number, flap: number): void {
	const body = isDark ? blend(inks[0], inks[2], 0.35) : blend(inks[0], deep, 0.14);
	pen.save();
	pen.scale(size, size);
	pen.fillStyle = downward(pen, -0.62, 0.55, [
		blend(body, shine, isDark ? 0.3 : 0.45),
		body,
		blend(body, isDark ? deep : inks[0], 0.35),
	]);
	pen.beginPath();
	pen.moveTo(1.15, 0.05);
	pen.bezierCurveTo(1.05, -0.62, 0.1, -0.72, -0.55, -0.2);
	pen.quadraticCurveTo(-0.95, 0.05, -1.25, -0.08 + flap * 0.12);
	pen.quadraticCurveTo(-1.35, -0.42 + flap * 0.2, -1.7, -0.42 + flap * 0.24);
	pen.quadraticCurveTo(-1.62, -0.12 + flap * 0.2, -1.42, 0.02 + flap * 0.14);
	pen.quadraticCurveTo(-1.6, 0.16 + flap * 0.2, -1.62, 0.36 + flap * 0.24);
	pen.quadraticCurveTo(-1.28, 0.34 + flap * 0.16, -1.12, 0.14 + flap * 0.1);
	pen.bezierCurveTo(-0.5, 0.62, 0.95, 0.72, 1.15, 0.05);
	pen.fill();
	// The belly, with its folds.
	pen.fillStyle = downward(pen, 0.1, 0.6, [blend(body, shine, 0.85), blend(body, shine, 0.45)]);
	pen.beginPath();
	pen.moveTo(1.12, 0.12);
	pen.bezierCurveTo(0.85, 0.66, 0, 0.58, -0.45, 0.36);
	pen.quadraticCurveTo(0.4, 0.4, 1.12, 0.12);
	pen.fill();
	pen.strokeStyle = alpha(body, 0.5);
	pen.lineWidth = 0.018;
	for (const fold of [0.08, 0.15, 0.22]) {
		pen.beginPath();
		pen.moveTo(1.02 - fold, 0.17 + fold * 0.55);
		pen.quadraticCurveTo(0.45, 0.38 + fold * 0.6, 0.05 - fold, 0.41 + fold * 0.3);
		pen.stroke();
	}
	pen.fillStyle = isDark ? blend(body, deep, 0.3) : blend(body, deep, 0.22);
	pen.beginPath();
	pen.moveTo(0.42, 0.24);
	pen.quadraticCurveTo(0.3, 0.6 + flap * 0.08, -0.08, 0.72 + flap * 0.14);
	pen.quadraticCurveTo(-0.02, 0.42, 0.14, 0.2);
	pen.fill();
	pen.fillStyle = deep;
	disc(pen, 0.72, -0.06, 0.062);
	pen.fillStyle = shine;
	disc(pen, 0.742, -0.082, 0.024);
	pen.restore();
}

/** Bubbles there are in different skins; the last one is too near to be sharp. */
const SKINS = 3;

export const plainSky = ({ palette: { ground, inks, shine, isDark } }: Moment): readonly string[] => {
	const [air, , pale] = inks;
	return isDark
		? [blend(ground, air, 0.35), blend(ground, air, 0.75), air, blend(air, pale, 0.45)]
		: [air, blend(air, pale, 0.18), blend(air, pale, 0.6), blend(pale, shine, 0.3)];
};

export function sky(pen: Pen, moment: Moment): void {
	const { width, height, time, density, seed, palette, isPlayed } = moment;
	const { shine, warm, isDark } = palette;
	const [air, , pale] = palette.inks;
	const all = [width, height] as const;
	const sun = { x: width * LIGHT.x, y: height * LIGHT.y };
	layer(pen, moment, "sky", all, function* (own, fine) {
		own.fillStyle = downward(own, 0, height * (isDark ? 0.75 : 0.72), plainSky(moment));
		own.fillRect(0, 0, width, height);
		if (isDark)
			for (let n = 0; n < 190; n++) {
				own.fillStyle = alpha(shine, 0.2 + random(seed, n, 3) * 0.8);
				disc(
					own,
					random(seed, n, 1) * width,
					random(seed, n, 2) * height * 0.65,
					0.5 + random(seed, n, 4) ** 3 * 1.3,
				);
			}
		yield* veil(own, seed, width, height * 0.66, fine, shine, isDark ? 0.09 : 0.6);
		yield* shining(
			own,
			width,
			height,
			{ ...sun, size: height * 0.034 },
			isDark
				? { core: shine, around: blend(pale, shine, 0.2), much: 0.5 }
				: { core: shine, around: blend(shine, warm, 0.14), much: 1 },
		);
		own.fillStyle = shine;
		disc(own, sun.x, sun.y, height * (isDark ? 0.036 : 0.027));
		if (isDark) {
			own.fillStyle = alpha(air, 0.24);
			for (const [dx, dy, size] of [
				[-0.3, -0.2, 0.25],
				[0.25, 0.25, 0.32],
				[0.3, -0.4, 0.15],
			] as const)
				disc(own, sun.x + dx * height * 0.036, sun.y + dy * height * 0.036, size * height * 0.036);
		}
	});
	const clouds = isDark
		? { lit: blend(pale, shine, 0.3), shade: blend(air, pale, 0.2), sky: air, sun: 0.6 }
		: { lit: shine, shade: blend(blend(air, pale, 0.45), warm, 0.06), sky: pale, sun: 0.6 };
	const wide = Math.max(width * 0.3, 380);
	// The further away, the lower, smaller, paler and slower.
	for (const [n, foot, size, pace, opacity] of [
		[0, 0.62, 0.5, 1.1, 0.65],
		[1, 0.58, 0.68, 1.5, 0.8],
		[2, 0.47, 0.95, 2.4, 0.95],
		[3, 0.33, 1.35, 3.6, 1],
	] as const)
		drifting(pen, moment, clouds, {
			n,
			foot: height * foot,
			wide: wide * size,
			pace,
			opacity: opacity * (isDark ? 0.6 : 1),
		});
	if (!isPlayed) swimmer(pen, moment);
	layer(pen, moment, "hills", all, function* (own, fine) {
		own.translate(width, 0);
		own.scale(-1, 1);
		yield* hills(own, fine, moment);
	});
	if (isPlayed) return;
	const big = height * 0.17;
	const count = 6 + Math.round(density * 26);
	for (let n = 0; n < count; n++) {
		const near = random(seed, n, 21) ** 2.5;
		const isBlurred = n === 3 || n === 9;
		const radius = isBlurred ? height * 0.1 : 6 + near * height * 0.072;
		const way = height + radius * 4;
		const pace = isBlurred ? 26 : 8 + near * 16 + random(seed, n, 23) * 6;
		const y = height + radius * 2 - wrapped(random(seed, n, 22) * way + time * pace, way);
		const x = random(seed, n, 24) * width + Math.sin(time * 0.5 + n) * 14;
		// It gives a little in the air.
		const give = 1 + 0.025 * Math.sin(time * 1.7 + n * 2);
		const skin = isBlurred ? SKINS : n % SKINS;
		layer(
			pen,
			moment,
			`bubble ${skin}`,
			[big, big],
			(own, fine) => bubble(own, fine, skin, big, isBlurred ? 0.16 : 0.02, moment),
			{
				x: x - radius * give,
				y: y - radius / give,
				width: radius * 2 * give,
				height: (radius * 2) / give,
				opacity: isBlurred ? 0.5 : isDark ? 0.8 : 1,
			},
		);
	}
}
