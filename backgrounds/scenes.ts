// The moving scenes. Each draws one moment of itself from the time, a seed and a palette, and keeps nothing between two
// moments, so it can stand still, start anywhere and be drawn small. It paints with nothing but the palette's colors,
// more or less opaque: the page over it relies on that to stay readable (`glass.ts`).

import { alpha } from "../kit/tokens.ts";
import { arcade } from "./scenes/arcade.ts";
import { city, plainCity } from "./scenes/city.ts";
import {
	discs,
	fill,
	glow,
	inkOf,
	type Moment,
	type Pen,
	random,
	relief,
	type Scene,
	TURN,
	wrapped,
} from "./scenes/kit.ts";
import { mountains, plainMountains } from "./scenes/mountains.ts";
import { newYear, plainNewYear } from "./scenes/newyear.ts";
import { plainReef, reef } from "./scenes/reef.ts";
import { road } from "./scenes/road.ts";
import { plainSea, sea } from "./scenes/sea.ts";
import { plainSky, sky } from "./scenes/sky.ts";

/** Colors that drift through each other. */
function drift(pen: Pen, moment: Moment): void {
	const { width, height, time, density, seed, palette } = moment;
	fill(pen, moment, palette.ground);
	const count = 4 + Math.round(density * 6);
	for (let n = 0; n < count; n++) {
		const pace = 0.05 + random(seed, n, 1) * 0.07;
		const x = width * (0.5 + 0.55 * Math.sin(time * pace + random(seed, n, 2) * TURN));
		const y = height * (0.5 + 0.55 * Math.cos(time * pace * 1.3 + random(seed, n, 3) * TURN));
		glow(
			pen,
			x,
			y,
			Math.max(width, height) * (0.3 + random(seed, n, 4) * 0.25),
			palette.inks[(n % 3) as 0 | 1 | 2],
			0.85,
		);
	}
}

/** Lines that follow a slowly turning current. */
function lines(pen: Pen, moment: Moment): void {
	const { width, height, time, density, seed, palette } = moment;
	fill(pen, moment, palette.ground);
	const count = 40 + Math.round(density * 100);
	const step = 16;
	pen.lineCap = "round";
	for (let n = 0; n < count; n++) {
		let x = random(seed, n, 1) * (width + 200) - 200;
		let y = random(seed, n, 2) * height;
		pen.strokeStyle = alpha(inkOf(palette, random(seed, n, 3)), 0.35 + random(seed, n, 4) * 0.5);
		pen.lineWidth = 1 + random(seed, n, 5) * 1.75;
		pen.beginPath();
		pen.moveTo(x, y);
		for (let at = 0; at < 34; at++) {
			const angle = relief(seed % 97, x / 420, y / 420, time * 0.12) * 2.4;
			x += Math.cos(angle) * step;
			y += Math.sin(angle) * step;
			pen.lineTo(x, y);
		}
		pen.stroke();
	}
}

/** The lines of a map whose hills change. */
function contours(pen: Pen, moment: Moment): void {
	const { width, height, time, density, seed, palette } = moment;
	fill(pen, moment, palette.ground);
	const cell = 14;
	const [across, down] = [Math.ceil(width / cell), Math.ceil(height / cell)];
	const levels = 7 + density * 14;
	const land: number[] = [];
	for (let y = 0; y <= down; y++)
		for (let x = 0; x <= across; x++) {
			const [east, south] = [(x * cell) / 260, (y * cell) / 260];
			const hills = relief(seed % 97, east, south, time * 0.06);
			land.push((hills + 0.45 * relief((seed + 31) % 97, south * 2.1, east * 1.9, time * 0.09)) * levels * 0.5);
		}
	/** From, to: four numbers a line, by its color. */
	const drawn: readonly number[][] = [[], [], []];
	for (let y = 0; y < down; y++)
		for (let x = 0; x < across; x++) {
			const at = y * (across + 1) + x;
			const corners = [land[at]!, land[at + 1]!, land[at + across + 2]!, land[at + across + 1]!];
			const [low, high] = [Math.min(...corners), Math.max(...corners)];
			for (let level = Math.ceil(low); level < high; level++) {
				const to = drawn[wrapped(level, 3)]!;
				for (let side = 0; side < 4; side++) {
					const [from, next] = [corners[side]!, corners[(side + 1) % 4]!];
					if (from < level === next < level) continue;
					const share = (level - from) / (next - from);
					const [over, under] = [
						[share, 0],
						[1, share],
						[1 - share, 1],
						[0, 1 - share],
					][side]!;
					to.push((x + over!) * cell, (y + under!) * cell);
				}
			}
		}
	pen.lineWidth = 1.25;
	for (const [n, ends] of drawn.entries()) {
		pen.strokeStyle = alpha(palette.inks[n as 0 | 1 | 2], 0.8);
		pen.beginPath();
		for (let at = 0; at + 3 < ends.length; at += 4) {
			pen.moveTo(ends[at]!, ends[at + 1]!);
			pen.lineTo(ends[at + 2]!, ends[at + 3]!);
		}
		pen.stroke();
	}
}

/** Stars in three depths, and now and then one that falls. */
function stars(pen: Pen, moment: Moment): void {
	const { width, height, time, density, seed, palette } = moment;
	fill(pen, moment, palette.ground);
	glow(pen, width * random(seed, 1, 9), height * random(seed, 2, 9), width * 0.45, palette.inks[1], 0.4);
	glow(pen, width * random(seed, 3, 9), height * random(seed, 4, 9), width * 0.4, palette.inks[2], 0.35);
	const count = Math.round((width * height * (0.3 + density * 1.4)) / 4200);
	/** Three numbers a star, by its color. */
	const shown = new Map<string, number[]>();
	for (let n = 0; n < count; n++) {
		const depth = random(seed, n, 1);
		const x = wrapped(random(seed, n, 2) * width - time * (1.5 + depth * 7), width);
		const twinkle = 0.65 + 0.35 * Math.sin(time * (0.6 + random(seed, n, 4) * 1.4) + n);
		const color = random(seed, n, 5) < 0.6 && palette.isDark ? palette.shine : inkOf(palette, random(seed, n, 6));
		const style = alpha(color, Math.round(twinkle * 20) / 20);
		const alike = shown.get(style) ?? [];
		shown.set(style, alike);
		alike.push(x, random(seed, n, 3) * height, 1 + depth * depth * 2.4);
	}
	for (const [style, alike] of shown) {
		pen.fillStyle = style;
		discs(pen, alike);
	}
	const every = 9;
	const turn = Math.floor(time / every);
	const gone = (time % every) / 0.9;
	if (gone < 1) {
		const x = width * (0.3 + random(seed, turn, 7) * 0.7) - gone * width * 0.3;
		const y = height * random(seed, turn, 8) * 0.5 + gone * width * 0.13;
		const trail = pen.createLinearGradient(x, y, x + 130, y - 56);
		trail.addColorStop(0, alpha(palette.inks[0], 1 - gone));
		trail.addColorStop(1, alpha(palette.inks[0], 0));
		pen.strokeStyle = trail;
		pen.lineWidth = 2;
		pen.beginPath();
		pen.moveTo(x, y);
		pen.lineTo(x + 130, y - 56);
		pen.stroke();
	}
}

/** Waves behind waves. */
function waves(pen: Pen, moment: Moment): void {
	const { width, height, time, density, seed, palette } = moment;
	fill(pen, moment, palette.ground);
	const count = 3 + Math.round(density * 5);
	for (let n = 0; n < count; n++) {
		const base = height * (0.22 + (0.72 * n) / count);
		const swell = height * (0.035 + random(seed, n, 1) * 0.05);
		const length = width * (0.35 + random(seed, n, 2) * 0.5);
		const pace = (0.16 + random(seed, n, 3) * 0.22) * (random(seed, n, 4) < 0.5 ? -1 : 1);
		pen.fillStyle = alpha(palette.inks[(n % 3) as 0 | 1 | 2], 0.42);
		pen.beginPath();
		pen.moveTo(0, height);
		for (let x = 0; x <= width + 12; x += 12) {
			const at = (x / length) * TURN + random(seed, n, 5) * TURN;
			pen.lineTo(x, base + swell * (Math.sin(at + time * pace) + 0.45 * Math.sin(at * 2.1 - time * pace * 1.4)));
		}
		pen.lineTo(width, height);
		pen.fill();
	}
}

/** A grid of squares that light up in passing clouds. */
function pixels(pen: Pen, moment: Moment): void {
	const { width, height, time, density, seed, palette } = moment;
	fill(pen, moment, palette.ground);
	const cell = Math.round(38 - density * 20);
	const size = cell - 3;
	const levels = 5;
	for (let row = 0; row * cell < height; row++)
		for (let column = 0; column * cell < width; column++) {
			const cloud = relief(seed % 97, (column * cell) / 210, (row * cell) / 210, time * 0.35);
			const level = Math.ceil((cloud + random(seed, column, row) * 0.5 - 0.15) * levels);
			if (level <= 0) continue;
			pen.fillStyle = alpha(inkOf(palette, random(seed, row, column)), Math.min(1, level / levels));
			pen.fillRect(column * cell, row * cell, size, size);
		}
}

const LETTERS = "0123456789+-*/<>=abcdefhkmnprstxz";

/** Characters that fall in columns and leave a trail. */
function letters(pen: Pen, moment: Moment): void {
	const { width, height, time, density, seed, palette } = moment;
	fill(pen, moment, palette.ground);
	const size = 16;
	const across = 34 - density * 20;
	const rows = Math.ceil(height / size);
	pen.font = `500 ${size - 1}px "Geist Mono", ui-monospace, monospace`;
	pen.textAlign = "center";
	for (let column = 0; column * across < width; column++) {
		const trail = 7 + Math.floor(random(seed, column, 1) * 13);
		const way = rows + trail;
		const head = Math.floor(wrapped(time * (2.5 + random(seed, column, 2) * 5) + random(seed, column, 3) * way, way));
		const color = inkOf(palette, random(seed, column, 4));
		for (let behind = 0; behind < trail; behind++) {
			const row = head - behind;
			if (row < 0 || row > rows) continue;
			const turn = Math.floor(time * 0.4 + random(seed, column, row) * 9);
			pen.fillStyle = alpha(color, (1 - behind / trail) ** 1.4);
			pen.fillText(
				LETTERS[Math.floor(random(seed + turn, column, row) * LETTERS.length)]!,
				(column + 0.5) * across,
				row * size,
			);
		}
	}
}

export const SCENES = {
	sky: { rate: 10, detail: 0.7, still: 24, draw: sky, plain: plainSky },
	mountains: { rate: 10, detail: 0.8, still: 24, draw: mountains, plain: plainMountains },
	sea: { rate: 10, detail: 0.8, still: 24, draw: sea, plain: plainSea },
	reef: { rate: 10, detail: 0.8, still: 24, draw: reef, plain: plainReef },
	road: { rate: 16, played: 30, detail: 0.75, still: 24, draw: road },
	arcade: { rate: 12, detail: 1, still: 24, draw: arcade },
	city: { rate: 8, detail: 0.85, still: 24, draw: city, plain: plainCity },
	newyear: { rate: 16, detail: 0.8, still: 24, draw: newYear, plain: plainNewYear },
	drift: { rate: 10, detail: 0.1, still: 20, draw: drift },
	lines: { rate: 10, detail: 1, still: 20, draw: lines },
	contours: { rate: 10, detail: 1, still: 20, draw: contours },
	stars: { rate: 8, detail: 1, still: 20, draw: stars },
	waves: { rate: 10, detail: 0.6, still: 20, draw: waves },
	pixels: { rate: 8, detail: 1, still: 20, draw: pixels },
	letters: { rate: 8, detail: 1, still: 20, draw: letters },
} as const satisfies Readonly<Record<string, Scene>>;

export type SceneName = keyof typeof SCENES;
export const SCENE_NAMES = Object.keys(SCENES) as readonly SceneName[];

/** The time of a scene after `seconds`, at a speed of 0 to 100: 50 is its own, 0 stands still. */
export const timeOf = (scene: SceneName, seconds: number, speed: number): number =>
	SCENES[scene].still + seconds * (speed / 50) ** 1.5;
