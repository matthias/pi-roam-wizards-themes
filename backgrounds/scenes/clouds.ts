// Clouds with a lit and a shaded side, painted once and then only moved.

import { blend, eased, type Moment, type Pen, random, wrapped } from "./kit.ts";
import { colorOf, layer, layered, noiseOf, raster, type Work } from "./raster.ts";

export type Air = {
	readonly lit: string;
	readonly shade: string;
	/** What it takes on at its edges and in the distance. */
	readonly sky: string;
	/** Where the light comes from: -1 left to 1 right. */
	readonly sun: number;
};

/** A heap cloud: flat below, billowing above. Wide by `TALL` of that. */
const TALL = 0.46;
function* heap(pen: Pen, seed: number, wide: number, detail: number, { lit, shade, sky, sun }: Air): Work {
	const noise = noiseOf(seed);
	const [bright, dim, edge] = [colorOf(lit), colorOf(shade), colorOf(sky)];
	const towers = Array.from({ length: 5 }, (_, n) => ({
		x: 0.24 + (n / 4) * 0.52 + (random(seed, n, 1) - 0.5) * 0.1,
		wide: 0.1 + random(seed, n, 2) * 0.09,
		tall: (0.4 + random(seed, n, 3) * 0.6) * (1 - Math.abs(n - 2) * 0.2),
	}));
	yield* raster(pen, wide, wide * TALL, detail, (across, down) => {
		/** How thick it is there: over 0 inside. x 0 to 1, y 0 at the top to 1. */
		const thick = (x: number, y: number, steps: number) => {
			let body = -1;
			const up = 1 - y;
			for (const tower of towers) {
				const aside = (x - tower.x) / tower.wide;
				const round = 1 - aside * aside * 0.5 - ((up - 0.16) / (tower.tall * 0.72)) ** 2;
				body = body < -0.9 ? round : Math.max(body, round) + 0.12 * Math.max(0, Math.min(body, round));
			}
			const [u, v] = [x * 5.2, y * 5.2 * TALL];
			const billow = layered(noise, u + noise(u * 0.7, v * 0.7 + 9) * 0.5, v, steps);
			const fold = 0.5 - Math.abs(layered(noise, u * 1.6 + 31, v * 1.6, Math.min(3, steps)));
			const base = eased(up, 0.05, 0.2) * 1.4 - 1.4;
			const rim = eased(Math.min(x, 1 - x), 0, 0.12) * 1.2 - 1.2 + eased(y, 0, 0.1) - 1;
			return body * 0.62 + billow * 1.05 + fold * 0.42 + base + rim - 0.16;
		};
		return (column, row, mix) => {
			const [x, y] = [column / across, row / down];
			const here = thick(x, y, 6);
			if (here <= 0) return 0;
			// The more of it lies towards the light, the darker.
			const ahead =
				Math.max(0, thick(x + sun * 0.035, y - 0.07, 4)) + Math.max(0, thick(x + sun * 0.08, y - 0.17, 3));
			const light = Math.exp(-ahead * 1.15) * (0.62 + 0.38 * (1 - y)) + 0.1;
			mix.set(dim).to(bright, eased(light, 0.08, 0.72));
			mix.to(edge, eased(y, 0.6, 1) * 0.35);
			return eased(here, 0, 0.34);
		};
	});
}

/** Thin high streaks over a whole sky. */
export function* veil(
	pen: Pen,
	seed: number,
	width: number,
	height: number,
	fine: number,
	color: string,
	much: number,
): Work {
	const noise = noiseOf(seed + 5);
	const bright = colorOf(color);
	yield* raster(pen, width, height, 0.4 * fine, (across, down) => {
		const scale = 1 / down;
		return (column, row, mix) => {
			// Flatter towards the horizon, as they lie on a plane above.
			const away = 0.5 / (1.12 - row * scale);
			const x = (column - across / 2) * scale * away * 2.4;
			const y = away * 5.4;
			const bent = noise(x * 0.8, y * 0.5) * 1.3;
			const streak = layered(noise, x * 0.9 + y * 0.35 + bent, y * 2.6 - x * 0.7 + bent * 1.5, 6);
			const field = layered(noise, x * 0.6 + 40, y * 0.6, 2);
			mix.set(bright);
			return eased(streak + field * 0.9, 0.02, 0.8) * much * (1 - eased(row * scale, 0.72, 1));
		};
	});
}

export type Drifting = {
	readonly n: number;
	/** Its foot, and how wide it is, in pixels. */
	readonly foot: number;
	readonly wide: number;
	/** Pixels a second. */
	readonly pace: number;
	readonly opacity?: number;
	readonly flip?: boolean;
};

/** One cloud that crosses the picture again and again. */
export function drifting(pen: Pen, moment: Moment, air: Air, cloud: Drifting): void {
	const { width, time, seed } = moment;
	const { n, foot, wide, pace, opacity = 1 } = cloud;
	const way = width + wide * 1.1;
	const detail = Math.min(1, 620 / wide);
	layer(
		pen,
		moment,
		`heap ${n}`,
		[wide, wide * TALL],
		(own, fine) => heap(own, seed + n * 7, wide, detail * fine, air),
		{
			x: wrapped(random(seed, n, 95) * way + time * pace, way) - wide * 1.05,
			y: foot - wide * TALL,
			opacity,
		},
	);
}

/** A sun or a moon with its light in the air around it. */
export function* shining(
	pen: Pen,
	width: number,
	height: number,
	at: { readonly x: number; readonly y: number; readonly size: number },
	{ core, around, much }: { readonly core: string; readonly around: string; readonly much: number },
): Work {
	const [inner, outer] = [colorOf(core), colorOf(blend(around, core, 0.35))];
	const far = colorOf(around);
	yield* raster(pen, width, height, 0.5, (across) => {
		const scale = width / across;
		return (column, row, mix) => {
			const away = Math.hypot(column * scale - at.x, row * scale - at.y) / at.size;
			const near = Math.exp(-away * 0.55);
			mix.set(far)
				.to(outer, near * 1.6)
				.to(inner, eased(near, 0.35, 0.75));
			return much * (0.95 * Math.exp(-away * 0.42) + 0.42 * Math.exp(-away * 0.1));
		};
	});
}
