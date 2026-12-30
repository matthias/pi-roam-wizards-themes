// Autumn leaves in heaps on the field. More fall, and the mouse sweeps them away.

import { chance } from "../play/stage.ts";
import { eased, glow, type Pen, random, TURN } from "../scenes/kit.ts";
import { edgeAt, type Field, inField, keeper, lay, type Picture, pictureOf, type Show, uneven } from "./kit.ts";

const HEAD = 105;
const SIZE = 12;
const COLORS = ["#c8442b", "#de6a2c", "#e88f35", "#efb84a", "#a83a2a", "#d9562c"] as const;
/** Of the heaps, in pixels. */
const STEP = 10;
/** Leaves that fall at a time. */
const FALLING = 11;

type Leaf = {
	x: number;
	y: number;
	across: number;
	down: number;
	turn: number;
	spin: number;
	/** Where it is in turning over. */
	flip: number;
	readonly size: number;
	readonly color: number;
	state: "lies" | "falls" | "goes";
	/** Seconds it still lies, for one that fell: it makes room for the next. */
	stays: number;
	/** 0 to 1. */
	seen: number;
};

export function leaves(field: Field): Show {
	const { width, radius, isDark } = field;
	const columns = Math.ceil(width / STEP);
	/** How high they lie at a place: a large heap on the right, a small one on the left, single ones between. */
	const heap = (x: number) => {
		const inside = eased(Math.min(x, width - x), radius * 0.2, radius * 0.2 + 26);
		const large = eased(x, width * 0.42, width * 0.62) * (1 - 0.65 * eased(x, width * 0.74, width));
		const small = eased(x, width * 0.07, width * 0.14) * (1 - eased(x, width * 0.23, width * 0.31)) * 0.42;
		return inside * Math.max(0, large * 23 + small * 23 + uneven(17, x) * 3 * (large + small) + 1.5);
	};
	const leaf = (more: Pick<Leaf, "x" | "y" | "state">, n: number): Leaf => ({
		across: 0,
		down: 0,
		turn: random(21, n) * TURN,
		spin: 0,
		flip: 0,
		size: 0.72 + random(21, n, 1) * 0.42,
		color: Math.floor(random(21, n, 2) * COLORS.length),
		stays: Number.POSITIVE_INFINITY,
		seen: 1,
		...more,
	});
	const all: Leaf[] = [];
	for (let column = 0; column < columns; column++) {
		const middle = (column + 0.5) * STEP;
		const high = heap(middle);
		const count = high < 2.4 ? Number(random(22, column) < 0.34) : Math.round(high * 0.62);
		for (let n = 0; n < count; n++) {
			const x = middle + (random(23, column, n) - 0.5) * STEP * 1.5;
			all.push(leaf({ x, y: edgeAt(field, x) - 1.5 - ((n + 0.4) / count) * high, state: "lies" }, column * 40 + n));
		}
	}
	const drop = (one: Leaf, y = -HEAD) => {
		one.x = width * (0.16 + Math.random() * 0.8);
		one.y = y;
		one.across = chance(-6, 6);
		one.down = chance(14, 26);
		one.spin = chance(-1.4, 1.4);
		one.flip = Math.random() * TURN;
		one.state = "falls";
		one.stays = chance(5, 14);
		one.seen = 1;
	};
	for (let n = 0; n < FALLING; n++) {
		const one = leaf({ x: 0, y: 0, state: "falls" }, 9000 + n);
		drop(one, -HEAD * Math.random());
		all.push(one);
	}
	/** How many lie at a place: what falls there comes to lie on them. */
	const lying = new Array<number>(columns).fill(0);
	const columnOf = (x: number) => Math.min(columns - 1, Math.max(0, Math.floor(x / STEP)));
	const pictures = keeper<readonly Picture[]>();
	let time = 0;

	return {
		step(seconds, _, pointer) {
			time += seconds;
			lying.fill(0);
			for (const { x, state } of all) if (state === "lies") lying[columnOf(x)]! += 1;
			const speed = pointer ? Math.hypot(pointer.across, pointer.down) : 0;
			for (const one of all) {
				if (pointer && speed > 50) {
					const near = 1 - Math.hypot(one.x - pointer.x, one.y - pointer.y) / 24;
					if (near > 0 && (one.state === "falls" || Math.random() < near * seconds * 26)) {
						const push = one.state === "lies" ? 1 : seconds * 9;
						one.across += (pointer.across * chance(0.12, 0.3) + (one.x - pointer.x) * 2) * push;
						one.down += (Math.min(0, pointer.down) * 0.15 - chance(35, 105)) * push;
						one.spin = chance(-6, 6);
						if (one.state === "lies") one.flip = chance(-0.4, 0.4);
						one.state = "falls";
					}
				}
				if (one.state === "goes") {
					one.seen -= seconds / 1.2;
					if (one.seen <= 0) drop(one);
					continue;
				}
				if (one.state === "lies") {
					if (Number.isFinite(one.stays)) {
						one.stays -= seconds;
						if (one.stays <= 0) one.state = "goes";
					}
					continue;
				}
				const calm = Math.exp(-seconds * 1.5);
				one.across = one.across * calm + Math.sin(time * 1.3 + one.color + one.size * 40) * 26 * seconds;
				one.down += (24 - one.down) * Math.min(1, seconds * 2.2);
				one.spin *= Math.exp(-seconds * 0.25);
				one.x += one.across * seconds;
				one.y += one.down * seconds;
				one.turn += one.spin * seconds;
				one.flip += (1.6 + Math.abs(one.spin)) * seconds;
				const isOver = one.x > 2 && one.x < width - 2;
				const ground = edgeAt(field, one.x) - 1.5 - Math.min(26, lying[columnOf(one.x)]! * 1.5);
				if (isOver && one.down > 0 && one.y >= ground) {
					one.y = Math.min(one.y, edgeAt(field, one.x) - 1.5);
					one.state = "lies";
					one.flip = 0;
					one.across = one.down = one.spin = 0;
					lying[columnOf(one.x)]! += 1;
				} else if (!isOver && one.y > 44) {
					// Swept off the side: it falls again from above, and one of the heap takes its old place.
					drop(one);
				}
			}
		},
		draw(pen, now, scale) {
			inField(pen, now, () => {
				const strength = isDark ? 0.13 : 0.2;
				glow(pen, width * 0.16, now.height * 0.75, 90, "#c9652a", strength * 0.8);
				glow(pen, width * 0.72, now.height * 0.15, 150, "#d9782c", strength);
				glow(pen, width * 0.95, now.height, 100, "#b5482a", strength * 0.8);
			});
			const shapes = pictures(String(scale), () => COLORS.map((color) => leafPicture(scale, color, isDark)));
			for (const one of all) if (one.state !== "falls") drawLeaf(pen, one, shapes);
			for (const one of all) if (one.state === "falls") drawLeaf(pen, one, shapes);
			pen.globalAlpha = 1;
		},
	};

	function drawLeaf(pen: Pen, one: Leaf, shapes: readonly Picture[]): void {
		const side = one.y > 0 && (one.x < 0 || one.x > width) ? 1 - eased(one.y, 8, 44) : 1;
		pen.globalAlpha = Math.max(0, one.seen * eased(one.y, -HEAD, -HEAD + 40) * side);
		const across = Math.cos(one.flip);
		lay(
			pen,
			shapes[one.color]!,
			one.x,
			one.y,
			one.turn,
			one.size,
			Math.sign(across || 1) * Math.max(0.16, Math.abs(across)),
		);
	}
}

/** Half of a maple leaf from its tip to its stalk; the other half mirrors it. In parts of its size. */
const HALF = [
	0, -0.5, 0.07, -0.3, 0.17, -0.35, 0.14, -0.13, 0.31, -0.27, 0.34, -0.19, 0.49, -0.17, 0.41, -0.05, 0.46, 0.02, 0.24,
	0.15, 0.27, 0.24, 0.05, 0.21,
] as const;

function leafPicture(scale: number, color: string, isDark: boolean): Picture {
	return pictureOf(SIZE + 2, SIZE + 2, scale * 1.2, (pen) => {
		pen.translate(SIZE / 2 + 1, SIZE / 2 + 1);
		pen.beginPath();
		for (let at = 0; at < HALF.length; at += 2) pen.lineTo(HALF[at]! * SIZE, HALF[at + 1]! * SIZE);
		for (let at = HALF.length - 2; at >= 0; at -= 2) pen.lineTo(-HALF[at]! * SIZE, HALF[at + 1]! * SIZE);
		pen.closePath();
		pen.fillStyle = color;
		pen.fill();
		// A darker line keeps them apart in a heap.
		pen.strokeStyle = isDark ? "rgb(50 14 6 / 0.55)" : "rgb(110 40 12 / 0.4)";
		pen.lineWidth = 0.55;
		pen.stroke();
		pen.beginPath();
		pen.moveTo(0, SIZE * 0.48);
		pen.lineTo(0, -SIZE * 0.34);
		pen.moveTo(0, SIZE * 0.12);
		pen.lineTo(SIZE * 0.3, -SIZE * 0.12);
		pen.moveTo(0, SIZE * 0.12);
		pen.lineTo(-SIZE * 0.3, -SIZE * 0.12);
		pen.strokeStyle = "rgb(255 226 150 / 0.5)";
		pen.stroke();
	});
}
