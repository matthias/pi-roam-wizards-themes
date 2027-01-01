// Snow from the mouse: it settles on whatever has an upper edge, a click throws a snowball, and a quick move shakes it off.

import { alpha } from "../../kit/tokens.ts";
import { blend, disc, eased, type Pen, TURN } from "../scenes/kit.ts";
import { type Edge, readEdges } from "./edges.ts";
import { chance, type Play, sift } from "./stage.ts";

/** Pixels a heap is measured in. */
const BIN = 4;
const HIGHEST = 13;
const MOST_FLAKES = 420;
const FLIGHT = 0.32;
/** Snowballs a snowman takes. */
const WHOLE = 8;

type Flake = {
	x: number;
	y: number;
	dx: number;
	dy: number;
	readonly size: number;
	readonly sway: number;
	/** Seconds before it settles anywhere. */
	loose: number;
};
type Heap = { readonly edge: Edge; readonly high: Float32Array };
type Ball = { readonly fromX: number; readonly fromY: number; readonly x: number; readonly y: number; age: number };
type Splat = { readonly x: number; y: number; readonly blobs: readonly (readonly number[])[]; age: number };

export function snow(): Play {
	const flakes: Flake[] = [];
	const balls: Ball[] = [];
	const splats: Splat[] = [];
	const isKnown = new WeakMap<Element, boolean>();
	let heaps = new Map<Element, Heap>();
	let floor = new Float32Array(0);
	let mouse: { x: number; y: number } | undefined;
	let [time, wind, owed, nextRead, built, cheer, leaving] = [0, 0, 0, 0, 0, 0, 0];
	let reading: number | undefined;
	let [across, down] = [0, 0];

	const drop = (x: number, y: number, dx: number, dy: number, size = chance(1.1, 3.1), loose = 0) => {
		if (flakes.length < MOST_FLAKES) flakes.push({ x, y, dx, dy, size, sway: chance(0, TURN), loose });
	};
	/** What lies on a heap between two places falls. */
	const shed = ({ edge: { box }, high }: Heap, from = 0, to = Number.POSITIVE_INFINITY) => {
		for (let n = 0; n < high.length; n++) {
			const x = box.x + n * BIN;
			if (high[n]! < 1 || x < from || x > to) continue;
			if (n % 2 === 0) drop(x, box.y - high[n]!, chance(-40, 40), chance(-50, 10), 1.4 + high[n]! * 0.2, 0.25);
			high[n] = 0;
		}
	};
	const read = () => {
		reading = undefined;
		const next = new Map<Element, Heap>();
		for (const edge of readEdges(isKnown)) {
			const before = heaps.get(edge.element);
			const count = Math.ceil(edge.box.width / BIN);
			const isSame = before && before.high.length === count && Math.abs(before.edge.box.y - edge.box.y) < 2;
			if (before && !isSame) shed(before);
			next.set(edge.element, { edge, high: isSame ? before.high : new Float32Array(count) });
		}
		for (const [element, heap] of heaps) if (!next.has(element)) shed(heap);
		heaps = next;
	};
	/** When the browser has time for it. */
	const readSoon = () => {
		if (reading !== undefined) return;
		reading = window.requestIdleCallback
			? window.requestIdleCallback(read, { timeout: 400 })
			: window.setTimeout(read, 60);
	};
	let scrolled = 0;
	const onScroll = () => {
		if (time - scrolled < 0.1) return;
		scrolled = time;
		for (const heap of heaps.values()) {
			const box = heap.edge.element.getBoundingClientRect();
			if (Math.abs(box.y - heap.edge.box.y) < 2 && Math.abs(box.x - heap.edge.box.x) < 2) continue;
			shed(heap);
			heap.edge.box = box;
		}
		nextRead = Math.min(nextRead, time + 0.35);
	};
	window.addEventListener("scroll", onScroll, { capture: true, passive: true });

	/** Lets steep places slide, so that heaps are round. */
	const settle = (high: Float32Array) => {
		for (let n = 1; n < high.length; n++) {
			const step = high[n]! - high[n - 1]!;
			if (Math.abs(step) < 1.6) continue;
			const moved = step * 0.25;
			high[n]! -= moved;
			high[n - 1]! += moved;
		}
	};
	const burst = (x: number, y: number) => {
		splats.push({
			x,
			y,
			age: 0,
			blobs: Array.from({ length: 13 }, (_, n) => {
				const way = (n / 13) * TURN + chance(-0.2, 0.2);
				const out = n === 0 ? 0 : chance(7, 21);
				return [Math.cos(way) * out, Math.sin(way) * out, n === 0 ? 11 : chance(2, 6.5)];
			}),
		});
		for (let n = 0; n < 22; n++) {
			const way = chance(0, TURN);
			const speed = chance(40, 230);
			drop(x, y, Math.cos(way) * speed, Math.sin(way) * speed - 60, chance(1, 3), 0.3);
		}
		for (const heap of heaps.values()) {
			const { box } = heap.edge;
			if (Math.abs(box.y - y) < 40 && x > box.x - 40 && x < box.x + box.width + 40) shed(heap, x - 45, x + 45);
		}
		if (built < WHOLE) built++;
		else cheer = 1;
	};

	return {
		move(to, from) {
			mouse = to;
			wind = Math.max(-260, Math.min(260, wind + (to.x - from.x) * 0.9));
			const way = Math.hypot(to.x - from.x, to.y - from.y);
			owed += Math.min(9, way * 0.05);
			if (to.speed < 1500) return;
			const [left, right] = [Math.min(to.x, from.x) - 18, Math.max(to.x, from.x) + 18];
			const [top, bottom] = [Math.min(to.y, from.y) - 22, Math.max(to.y, from.y) + 22];
			for (const heap of heaps.values()) {
				const { box } = heap.edge;
				if (box.y > top && box.y < bottom && box.x < right && box.x + box.width > left) shed(heap, left, right);
			}
		},
		press(x, y) {
			balls.push({ x, y, fromX: x + (across / 2 - x) * 0.35, fromY: down + 20, age: 0 });
			nextRead = Math.min(nextRead, time + 0.5);
		},
		step(seconds, { width, height }) {
			time += seconds;
			if (across !== width || down !== height) {
				[across, down] = [width, height];
				floor = new Float32Array(Math.ceil(width / BIN));
				nextRead = 0;
			}
			if (time >= nextRead) {
				nextRead = time + 2;
				readSoon();
			}
			wind *= Math.exp(-seconds * 1.6);
			if (mouse) {
				owed += seconds * 16;
				for (; owed >= 1; owed--)
					drop(mouse.x + chance(-16, 16), mouse.y + chance(4, 18), chance(-14, 14) + wind * 0.3, chance(10, 40));
			}
			const all = [...heaps.values()];
			sift(flakes, (flake) => {
				flake.loose -= seconds;
				const fall = 34 + flake.size * 17;
				flake.dy += (fall - flake.dy) * Math.min(1, seconds * 2.2);
				const drift = wind * 0.35 + Math.sin(time * 1.7 + flake.sway) * 16;
				flake.dx += (drift - flake.dx) * Math.min(1, seconds * 1.5);
				const before = flake.y;
				flake.x += flake.dx * seconds;
				flake.y += flake.dy * seconds;
				if (flake.x < -20 || flake.x > across + 20) return false;
				if (flake.loose <= 0)
					for (const { edge, high } of all) {
						const { box } = edge;
						const bin = Math.floor((flake.x - box.x) / BIN);
						if (bin < 0 || bin >= high.length) continue;
						const top = box.y - high[bin]!;
						if (before > top + 1 || flake.y < top) continue;
						const most =
							Math.min(HIGHEST, box.width / 7) * Math.min(1, (Math.min(bin, high.length - 1 - bin) + 0.6) / 4);
						if (high[bin]! < most) high[bin]! += flake.size * 0.62;
						return false;
					}
				const bin = Math.floor(flake.x / BIN);
				if (flake.y < down - (floor[bin] ?? 0)) return true;
				if (floor[bin] !== undefined && floor[bin]! < 20) floor[bin]! += flake.size * 0.6;
				return false;
			});
			for (const { high } of all) settle(high);
			settle(floor);
			sift(balls, (ball) => {
				ball.age += seconds / FLIGHT;
				if (ball.age < 1) return true;
				burst(ball.x, ball.y);
				return false;
			});
			for (const splat of splats) {
				splat.age += seconds / 2.6;
				splat.y += seconds * 7 * splat.age;
			}
			sift(splats, ({ age }) => age < 1);
			if (cheer > 0) {
				cheer -= seconds / 1.1;
				if (cheer <= 0) leaving = 0.001;
			}
			// A finished one goes its way, and the next can be built.
			if (leaving > 0) {
				leaving += seconds / 2.2;
				if (leaving >= 1) [leaving, built] = [0, 0];
			}
		},
		draw(pen, { palette }) {
			const { isDark, inks, warm, deep, shine } = palette;
			const white = isDark ? blend(shine, inks[0], 0.12) : "#ffffff";
			const shade = isDark ? blend(inks[0], shine, 0.45) : blend(inks[0], deep, 0.18);
			const cover = (x: number, y: number, high: Float32Array) => {
				let isOpen = false;
				pen.beginPath();
				for (let n = 0; n <= high.length; n++) {
					const tall = n < high.length ? high[n]! : 0;
					if (tall > 0.4 && !isOpen) pen.moveTo(x + n * BIN - 1, y + 1.5);
					if (tall > 0.4) pen.quadraticCurveTo(x + n * BIN, y - tall, x + (n + 0.5) * BIN, y - tall);
					else if (isOpen) pen.lineTo(x + n * BIN + 1, y + 1.5);
					isOpen = tall > 0.4;
				}
				pen.fillStyle = white;
				pen.fill();
				pen.strokeStyle = alpha(shade, 0.75);
				pen.lineWidth = 1;
				pen.stroke();
			};
			for (const { edge, high } of heaps.values()) cover(edge.box.x, edge.box.y, high);
			cover(0, down, floor);

			if (built > 0) snowman(pen, { white, shade, warm, deep, scarf: inks[2] });
			for (const { x, y, blobs, age } of splats) {
				const gone = eased(age, 0.45, 1);
				pen.globalAlpha = 1 - gone;
				for (const [color, more] of [
					[shade, 1],
					[white, 0],
				] as const) {
					pen.fillStyle = color;
					for (const [dx, dy, size] of blobs)
						disc(pen, x + dx!, y + dy! * (1 + age * 0.3), (size! + more) * (1 - gone * 0.4));
				}
				pen.globalAlpha = 1;
			}
			for (const [color, more] of [
				[alpha(shade, 0.7), 0.7],
				[white, 0],
			] as const) {
				pen.fillStyle = color;
				pen.beginPath();
				for (const { x, y, size } of flakes) {
					pen.moveTo(x + size + more, y);
					pen.arc(x, y, size + more, 0, TURN);
				}
				pen.fill();
			}
			for (const { fromX, fromY, x, y, age } of balls) {
				const size = 17 - age * 9;
				const [atX, atY] = [fromX + (x - fromX) * age, fromY + (y - fromY) * age - Math.sin(age * Math.PI) * 46];
				pen.fillStyle = shade;
				disc(pen, atX, atY, size + 1);
				pen.fillStyle = white;
				disc(pen, atX - 0.5, atY - 0.5, size);
			}
		},
		end() {
			window.removeEventListener("scroll", onScroll, { capture: true });
			if (reading === undefined) return;
			if (window.cancelIdleCallback) window.cancelIdleCallback(reading);
			else window.clearTimeout(reading);
		},
	};

	function snowman(pen: Pen, colors: Readonly<Record<"white" | "shade" | "warm" | "deep" | "scarf", string>>): void {
		const away = eased(leaving);
		const jump =
			cheer > 0
				? Math.abs(Math.sin(cheer * TURN)) * 20
				: Math.abs(Math.sin(leaving * 28)) * 7 * (leaving > 0 ? 1 : 0);
		pen.save();
		pen.translate(across - 74 + away * 150, down - 4 - jump);
		pen.lineCap = "round";
		const ball = (y: number, size: number, share: number) => {
			if (share <= 0) return;
			const radius = size * (0.55 + 0.45 * Math.min(1, share));
			pen.fillStyle = colors.shade;
			disc(pen, 0, y, radius + 1);
			pen.fillStyle = colors.white;
			disc(pen, -0.6, y - 0.6, radius);
		};
		const line = (color: string, wide: number, points: readonly number[]) => {
			pen.strokeStyle = color;
			pen.lineWidth = wide;
			pen.beginPath();
			for (let n = 0; n < points.length; n += 2) pen.lineTo(points[n]!, points[n + 1]!);
			pen.stroke();
		};
		if (built > 5) {
			const wave = cheer > 0 ? Math.sin(cheer * 14) * 8 : 0;
			line(colors.deep, 2, [14, -46, 32, -60 - wave, 37, -69 - wave]);
			line(colors.deep, 2, [32, -60 - wave, 40, -61 - wave]);
			line(colors.deep, 2, [-14, -46, -33, -52 + wave * 0.4, -39, -47]);
		}
		ball(-20, 23, built / 2);
		ball(-49, 17, (built - 2) / 2);
		ball(-73, 12.5, built - 4);
		if (built > 6) {
			line(colors.scarf, 5.5, [-10, -61, 0, -59, 10, -61]);
			line(colors.scarf, 5, [6, -59, 9, -44]);
		}
		if (built > 4) {
			pen.fillStyle = colors.deep;
			disc(pen, -4.5, -76, 1.6);
			disc(pen, 4, -76, 1.6);
			pen.fillStyle = colors.warm;
			pen.beginPath();
			pen.moveTo(-1, -74);
			pen.lineTo(-15, -70.5);
			pen.lineTo(-1, -70.5);
			pen.fill();
		}
		if (built > 5) {
			pen.fillStyle = colors.deep;
			for (const y of [-54, -46, -28]) disc(pen, -1, y, 1.6);
		}
		if (built >= WHOLE) {
			pen.fillStyle = colors.deep;
			pen.fillRect(-14, -85, 28, 3);
			pen.fillRect(-9, -100, 18, 16);
			pen.fillStyle = colors.scarf;
			pen.fillRect(-9, -89, 18, 3.5);
		}
		pen.restore();
	}
}
