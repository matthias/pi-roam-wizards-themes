// Land seen from the ground: heights that are looked at column by column, with light, shadow, rock, snow and haze.

import { eased, type Pen } from "./kit.ts";
import { type Color, type Mix, raster, type Work } from "./raster.ts";

export type Ground = {
	readonly lit: number;
	/** 0 to 1: how steep. */
	readonly steep: number;
	readonly high: number;
	/** 0 in a hollow, 1 on a ridge. */
	readonly open: number;
	readonly x: number;
	readonly z: number;
};

export type View = {
	readonly width: number;
	readonly height: number;
	readonly detail: number;
	/** Of the height: where the horizon is. */
	readonly horizon: number;
	readonly near: number;
	readonly far: number;
	/** Height of the eye. */
	readonly eye: number;
	/** How far the light rises for each step aside; from the left. */
	readonly sun: number;
	readonly haze: Color;
};

const DEPTHS = 420;

/** Paints the land from `heightAt`; `colorAt` says what is there, and `hazeAt` how much of it the air takes. */
export function* terrain(
	pen: Pen,
	{ width, height, detail, horizon, near, far, eye, sun, haze }: View,
	heightAt: (x: number, z: number) => number,
	colorAt: (mix: Mix, ground: Ground) => void,
	hazeAt: (z: number, high: number) => number,
): Work {
	yield* raster(pen, width, height, detail, function* (across, down) {
		const ratio = across / down;
		const depths = Math.max(60, Math.min(DEPTHS, Math.round(across * 0.4)));
		const zs = Array.from({ length: depths }, (_, n) => near * (far / near) ** (n / (depths - 1)));
		// A little wider than the picture, for the shadow of what stands beside it.
		const extra = Math.round(across * 0.12);
		const columns = across + extra;
		const heights = new Float32Array(columns * depths);
		const shadows = new Float32Array(columns * depths);
		const xOf = (column: number, z: number) => ((column - extra) / across - 0.5) * ratio * z;
		for (const [depth, z] of zs.entries()) {
			yield;
			const step = (ratio * z) / across;
			let shadow = Number.NEGATIVE_INFINITY;
			for (let column = 0; column < columns; column++) {
				const high = heightAt(xOf(column, z), z);
				const at = depth * columns + column;
				heights[at] = high;
				shadow = Math.max(shadow - sun * step, high);
				shadows[at] = shadow - high;
			}
		}
		const lit = new Float32Array(columns * depths);
		const steep = new Float32Array(columns * depths);
		const open = new Float32Array(columns * depths);
		for (let depth = 0; depth < depths; depth++) {
			yield;
			const [before, after] = [Math.max(0, depth - 1), Math.min(depths - 1, depth + 1)];
			const step = (ratio * zs[depth]!) / across;
			const deep = zs[after]! - zs[before]!;
			for (let column = extra; column < columns; column++) {
				const at = depth * columns + column;
				const [left, right] = [Math.max(0, column - 1), Math.min(columns - 1, column + 1)];
				const slopeX =
					(heights[depth * columns + right]! - heights[depth * columns + left]!) / ((right - left) * step);
				const slopeZ = (heights[after * columns + column]! - heights[before * columns + column]!) / deep;
				const long = Math.sqrt(1 + slopeX * slopeX + slopeZ * slopeZ);
				// From the left, a little from the front.
				const light = (slopeX * 0.78 + slopeZ * 0.3 + sun * 0.95) / (long * Math.sqrt(0.7 + sun * sun * 0.9));
				const shade = 1 - eased(shadows[at]! / (step * 14));
				lit[at] = Math.max(0, light) * (0.12 + 0.88 * shade);
				steep[at] = 1 - 1 / long;
				const wide = Math.max(3, Math.round(across * 0.012));
				const [west, east] = [Math.max(0, column - wide), Math.min(columns - 1, column + wide)];
				const around = (heights[depth * columns + west]! + heights[depth * columns + east]!) / 2;
				open[at] = 0.5 + Math.max(-0.5, Math.min(0.5, (heights[at]! - around) / (step * wide * 1.6)));
			}
		}
		/** For each pixel the place on the grid it shows, or -1. */
		const seen = new Float32Array(across * down).fill(-1);
		const [level, lens] = [horizon * down, down];
		for (let x = 0; x < across; x++) {
			let top = down;
			let beforeY = down + 1;
			for (let depth = 0; depth < depths && top > 0; depth++) {
				const y = level - ((heights[depth * columns + x + extra]! - eye) * lens) / zs[depth]!;
				if (y < top) {
					const from = Math.max(0, Math.ceil(y));
					for (let row = from; row < top; row++) {
						const share = beforeY > y ? Math.min(1, Math.max(0, (beforeY - row) / (beforeY - y))) : 1;
						seen[row * across + x] = Math.max(0, depth - 1 + share);
					}
					top = Math.min(top, from);
				}
				beforeY = y;
			}
		}
		const between = (of: Float32Array, column: number, depth: number, share: number) => {
			const one = of[depth * columns + column]!;
			return one + (of[Math.min(depths - 1, depth + 1) * columns + column]! - one) * share;
		};
		return (x, y, mix) => {
			const place = seen[y * across + x]!;
			if (place < 0) return 0;
			const depth = Math.floor(place);
			const share = place - depth;
			const column = x + extra;
			const z = zs[depth]! + (zs[Math.min(depths - 1, depth + 1)]! - zs[depth]!) * share;
			const high = between(heights, column, depth, share);
			colorAt(mix, {
				lit: between(lit, column, depth, share),
				steep: between(steep, column, depth, share),
				open: between(open, column, depth, share),
				high,
				x: xOf(column, z),
				z,
			});
			mix.to(haze, hazeAt(z, high));
			// Its outline against the sky is not a stair.
			return y > 0 && seen[(y - 1) * across + x]! < 0 ? 0.55 : 1;
		};
	});
}
