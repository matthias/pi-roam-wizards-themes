// Snow on the field: a cap that the mouse brushes off and new flakes fill up, icicles, and frost in two corners.

import { alpha } from "../../kit/tokens.ts";
import { chance } from "../play/stage.ts";
import { eased, type Pen, random, TURN } from "../scenes/kit.ts";
import {
	edgeAt,
	type Field,
	inField,
	keeper,
	type Picture,
	type Pointer,
	pictureOf,
	type Show,
	uneven,
} from "./kit.ts";

const HEAD = 100;
const STEP = 4;
/** How far the frost reaches into the field. */
const FROST = 84;

type Flake = { x: number; y: number; across: number; down: number; size: number; sway: number; isPowder: boolean };

export function snow(field: Field): Show {
	const { width, radius, isDark } = field;
	const places = Math.ceil(width / STEP) + 1;
	const full = Array.from({ length: places }, (_, n) => {
		const x = n * STEP;
		const inward = Math.min(x, width - x);
		return eased(inward, radius * 0.2, radius * 0.2 + 22) * (7.5 + 3 * uneven(11, x));
	});
	const depth = [...full];
	const at = (x: number) => Math.min(places - 1, Math.max(0, Math.round(x / STEP)));
	const fresh = (y = -HEAD): Flake => ({
		x: chance(-20, width + 20),
		y,
		across: 0,
		down: 0,
		size: 0.6 + Math.random() ** 3 * 1.5,
		sway: Math.random() * TURN,
		isPowder: false,
	});
	const flakes = Array.from({ length: Math.round(width / 10) }, () => fresh(chance(-HEAD, 0)));
	const icicles = Array.from({ length: Math.round(width / 26) }, (_, n) => {
		const x = random(5, n) * width;
		const near = 1 - eased(Math.min(x, width - x), 20, width * 0.22);
		return { x, long: (3 + random(5, n, 1) * 12) * near, wide: 1.2 + random(5, n, 2) * 1.6 };
	}).filter(({ x, long }) => long > 2.5 && x > radius * 0.5 && x < width - radius * 0.5);
	const frost = keeper<Picture>();
	let time = 0;

	return {
		step(seconds, _, pointer) {
			time += seconds;
			for (let n = 0; n < places; n++) depth[n]! += (full[n]! - depth[n]!) * Math.min(1, seconds * 0.1);
			const speed = pointer ? Math.hypot(pointer.across, pointer.down) : 0;
			if (pointer && speed > 40 && pointer.y > -18 && pointer.y < 9) brush(pointer, seconds);
			for (let n = flakes.length - 1; n >= 0; n--) {
				const flake = flakes[n]!;
				if (pointer) {
					const [away, below] = [flake.x - pointer.x, flake.y - pointer.y];
					const near = 1 - Math.hypot(away, below) / 70;
					if (near > 0) {
						flake.across += (pointer.across * 0.9 + away * 3) * near * seconds * 3;
						flake.down += (pointer.down * 0.9 + below * 3) * near * seconds * 3;
					}
				}
				const calm = Math.exp(-seconds * 1.6);
				flake.across *= calm;
				flake.down = flake.isPowder ? flake.down + 190 * seconds : flake.down * calm;
				flake.x += (flake.across + Math.sin(time * 0.9 + flake.sway) * 7) * seconds;
				flake.y += (flake.down + (flake.isPowder ? 0 : 10 + flake.size * 11)) * seconds;
				const isOver = flake.x > 0 && flake.x < width;
				const hasLanded = isOver && flake.y > edgeAt(field, flake.x) - depth[at(flake.x)]!;
				if (!hasLanded && flake.y < 34 && flake.y > -HEAD - 60) continue;
				if (hasLanded) {
					const place = at(flake.x);
					depth[place] = Math.min(full[place]! * 1.15, depth[place]! + 0.3);
				}
				if (flake.isPowder) flakes.splice(n, 1);
				else flakes[n] = fresh();
			}
		},
		draw(pen, now, scale) {
			const picture = frost(`${now.height} ${scale}`, () => frostOf(now, scale));
			inField(pen, now, () => pen.drawImage(picture.canvas, 0, 0, picture.width, picture.height));
			for (const { x, long, wide } of icicles) {
				const top = edgeAt(field, x);
				const reach = long * Math.min(1, depth[at(x)]! / 5);
				const ice = pen.createLinearGradient(0, top, 0, top + reach);
				ice.addColorStop(0, isDark ? "rgb(214 230 250 / 0.95)" : "rgb(150 184 224 / 0.95)");
				ice.addColorStop(1, isDark ? "rgb(150 190 235 / 0.25)" : "rgb(120 165 215 / 0.4)");
				pen.fillStyle = ice;
				pen.beginPath();
				pen.moveTo(x - wide, top);
				pen.quadraticCurveTo(x - wide * 0.3, top + reach * 0.5, x, top + reach);
				pen.quadraticCurveTo(x + wide * 0.3, top + reach * 0.5, x + wide, top);
				pen.fill();
			}
			drawCap(pen);
			for (const { x, y, size, isPowder } of flakes) {
				const seen = isPowder ? 0.9 : eased(y, -HEAD, -HEAD + 50) * (1 - eased(y, 6, 32)) * (0.35 + size * 0.28);
				pen.fillStyle = alpha(isDark ? "#f4f8ff" : "#8aa6cb", Math.min(1, seen));
				pen.beginPath();
				pen.arc(x, y, size, 0, TURN);
				pen.fill();
			}
		},
	};

	function brush(pointer: Pointer, seconds: number): void {
		for (let n = at(pointer.x - 14); n <= at(pointer.x + 14); n++) {
			const near = 1 - Math.abs(n * STEP - pointer.x) / 16;
			if (near <= 0 || depth[n]! < 0.8) continue;
			const gone = depth[n]! * Math.min(0.8, near * seconds * 14);
			depth[n]! -= gone;
			if (gone < 0.3 || flakes.length > 260) continue;
			flakes.push({
				...fresh(edgeAt(field, n * STEP) - depth[n]! - 2),
				x: n * STEP,
				across: pointer.across * chance(0.1, 0.35) + chance(-25, 25),
				down: -chance(20, 85),
				size: chance(0.7, 1.7),
				isPowder: true,
			});
		}
	}

	function drawCap(pen: Pen): void {
		const outline = () => {
			for (let n = 0; n < places; n++) {
				const x = Math.min(width, n * STEP);
				pen.lineTo(x, edgeAt(field, x) - depth[n]!);
			}
		};
		pen.beginPath();
		outline();
		for (let n = places - 1; n >= 0; n--) {
			const x = Math.min(width, n * STEP);
			pen.lineTo(x, edgeAt(field, x) + Math.min(1, depth[n]! / 5) * (1.6 + uneven(23, x * 1.6)));
		}
		pen.closePath();
		const white = pen.createLinearGradient(0, -11, 0, 5);
		white.addColorStop(0, "#ffffff");
		white.addColorStop(0.45, isDark ? "#eef4ff" : "#f3f8ff");
		white.addColorStop(1, isDark ? "#a9c3e6" : "#a5c1e4");
		pen.fillStyle = white;
		pen.fill();
		if (isDark) return;
		// White on a light page needs a line.
		pen.beginPath();
		outline();
		pen.strokeStyle = "rgb(120 152 196 / 0.6)";
		pen.lineWidth = 0.8;
		pen.stroke();
	}
}

/** Ferns of ice that grow from the lower left and the upper right corner. */
function frostOf({ width, height, radius, isDark }: Field, scale: number): Picture {
	return pictureOf(width, height, scale, (pen) => {
		pen.strokeStyle = isDark ? "#d9e8ff" : "#7ba0d0";
		pen.lineCap = "round";
		const reach = Math.min(FROST, width * 0.2);
		const grow = (x: number, y: number, angle: number, long: number, seed: number, level: number) => {
			const [toX, toY] = [x + Math.cos(angle) * long, y + Math.sin(angle) * long];
			pen.globalAlpha = 0.42 - level * 0.1;
			pen.lineWidth = 0.75 - level * 0.17;
			pen.beginPath();
			pen.moveTo(x, y);
			pen.lineTo(toX, toY);
			pen.stroke();
			if (level === 2) return;
			const twigs = Math.floor(long / (level === 0 ? 3.4 : 2.4));
			for (let n = 1; n < twigs; n++) {
				const share = n / twigs;
				const [fromX, fromY] = [x + (toX - x) * share, y + (toY - y) * share];
				const side = n % 2 === 0 ? 1 : -1;
				const length = long * (1 - share) * (0.3 + random(seed, n, 3) * 0.25);
				grow(fromX, fromY, angle + side * (0.85 + random(seed, n, 4) * 0.3), length, seed * 7 + n, level + 1);
			}
		};
		for (const [corner, x, y, inward] of [
			[1, width, 0, Math.PI * 0.75],
			[2, 0, height, -Math.PI * 0.25],
		] as const) {
			for (let n = 0; n < 13; n++) {
				const along = (random(corner, n) - 0.5) * 1.7;
				// Along the one side or the other, so from the frame and not from a point.
				const [startX, startY] = [
					x + (along < 0 ? Math.sign(width / 2 - x) * -along * reach : 0),
					y + (along > 0 ? Math.sign(height / 2 - y) * along * Math.min(reach, height * 0.8) : 0),
				];
				const angle = inward + (random(corner, n, 1) - 0.5) * 1.3;
				grow(startX, startY, angle, 9 + random(corner, n, 2) * (reach * 0.34), corner * 31 + n, 0);
			}
			pen.fillStyle = pen.strokeStyle;
			for (let n = 0; n < 130; n++) {
				pen.globalAlpha = 0.15 + random(corner, n, 7) * 0.4;
				const far = random(corner, n, 5) ** 1.5 * reach * 1.5;
				const angle = inward + (random(corner, n, 6) - 0.5) * 1.9;
				pen.fillRect(x + Math.cos(angle) * (far + radius * 0.3), y + Math.sin(angle) * far, 0.9, 0.9);
			}
		}
		pen.globalAlpha = 1;
		pen.globalCompositeOperation = "destination-in";
		const kept = pictureOf(width, height, scale, (mask) => {
			for (const [x, y] of [
				[width, 0],
				[0, height],
			] as const) {
				const fade = mask.createRadialGradient(x, y, radius * 0.4, x, y, reach * 1.25);
				fade.addColorStop(0, "rgb(0 0 0 / 0.95)");
				fade.addColorStop(0.55, "rgb(0 0 0 / 0.5)");
				fade.addColorStop(1, "rgb(0 0 0 / 0)");
				mask.fillStyle = fade;
				mask.fillRect(0, 0, width, height);
			}
		});
		pen.drawImage(kept.canvas, 0, 0, width, height);
	});
}
