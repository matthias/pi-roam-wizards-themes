// The field full of water: waves on it that the mouse stirs up, light that falls in, and a few small fish.

import { chance } from "../play/stage.ts";
import { eased, type Pen, TURN } from "../scenes/kit.ts";
import { edgeAt, type Field, inField, keeper, oval, type Picture, type Pointer, pictureOf, type Show } from "./kit.ts";

const HEAD = 116;
const STEP = 6;
/** How high the water stands over the edge. */
const RISE = 7;
/** Steps a second of the waves, which need even ones. */
const PACE = 1 / 120;

type Fish = { x: number; y: number; angle: number; pace: number; size: number; wag: number; scare: number };

/** Where the light falls in, how wide and how strong. */
const RAYS = [
	{ at: 0.45, wide: 34, light: 0.55 },
	{ at: 0.63, wide: 58, light: 1 },
	{ at: 0.74, wide: 42, light: 0.8 },
] as const;

export function water(field: Field): Show {
	const { width, radius, isDark } = field;
	const places = Math.ceil(width / STEP) + 1;
	const lift = new Array<number>(places).fill(0);
	const speed = new Array<number>(places).fill(0);
	/** The water ends in the round corners. */
	const taper = (x: number) => eased(Math.min(x, width - x), 0, radius + 16);
	const school: Fish[] = Array.from({ length: width > 420 ? 6 : 4 }, (_, n) => ({
		x: width * 0.5 + n * 17,
		y: field.height * (0.55 + (n % 3) * 0.1),
		angle: n % 2 === 0 ? 0 : 0.2,
		pace: chance(13, 20),
		size: chance(0.8, 1.15),
		wag: Math.random() * TURN,
		scare: 0,
	}));
	const rays = keeper<Picture>();
	let time = 0;
	let left = 0;
	/** Where the first of the fish swims to. */
	let goal = { x: width * 0.75, y: field.height * 0.6 };

	const wave = (x: number, layer: number) =>
		Math.sin(x * 0.021 + time * 0.9 + layer * 1.9) * 1.5 +
		Math.sin(x * 0.047 - time * 1.25 + layer * 4) * 0.9 +
		lift[Math.min(places - 1, Math.max(0, Math.round(x / STEP)))]! * (1 - layer * 0.35);
	const surface = (x: number, layer: number) =>
		edgeAt(field, x) - (RISE * (1 - layer * 0.5) - wave(x, layer)) * taper(x);

	return {
		step(seconds, now, pointer) {
			time += seconds;
			if (pointer && pointer.y > -22 && pointer.y < 20) {
				const push =
					Math.max(-1, Math.min(1, pointer.down / 500)) * 190 + Math.min(1, Math.abs(pointer.across) / 600) * 150;
				for (let n = 0; n < places; n++) {
					const near = 1 - Math.abs(n * STEP - pointer.x) / 26;
					if (near > 0) speed[n]! += push * near * seconds;
				}
			}
			for (left = Math.min(0.1, left + seconds); left >= PACE; left -= PACE) {
				for (let n = 0; n < places; n++) {
					const pull = (lift[n - 1] ?? lift[n]!) + (lift[n + 1] ?? lift[n]!) - 2 * lift[n]!;
					speed[n]! += (pull * 900 - lift[n]! * 9 - speed[n]! * 1.5) * PACE;
				}
				for (let n = 0; n < places; n++) lift[n] = Math.max(-7, Math.min(7, lift[n]! + speed[n]! * PACE));
			}
			swim(now, seconds, pointer);
		},
		draw(pen, now, scale) {
			const light = rays(String(scale), () => rayPicture(scale, isDark));
			drawRays(pen, light);
			drawSurface(pen, 0);
			inField(pen, now, () => {
				drawDepth(pen, now);
				for (const fish of school) drawFish(pen, fish);
			});
			drawSurface(pen, 1);
			drawGlints(pen);
		},
	};

	function drawRays(pen: Pen, light: Picture): void {
		for (const [n, { at, wide, light: strength }] of RAYS.entries()) {
			pen.save();
			pen.translate(width * at + Math.sin(time * 0.23 + n * 2) * 7, 0);
			// They come from the upper right.
			pen.transform(1, 0, -0.42, 1, 0, 0);
			pen.globalAlpha = strength * (0.72 + 0.28 * Math.sin(time * 0.5 + n * 1.7)) * (isDark ? 0.6 : 0.7);
			pen.drawImage(light.canvas, -wide / 2, -HEAD, wide, HEAD);
			pen.restore();
		}
	}

	/** `0`: the far edge of the water with what is seen of its surface, `1`: the line in front. */
	function drawSurface(pen: Pen, layer: 0 | 1): void {
		pen.beginPath();
		for (let x = 0; x <= width; x += 3) pen.lineTo(x, surface(x, layer));
		if (layer === 0) {
			for (let x = width; x >= 0; x -= 3) pen.lineTo(x, edgeAt(field, x) + 2.5 * taper(x));
			pen.closePath();
			const fill = pen.createLinearGradient(0, -RISE - 2, 0, 3);
			fill.addColorStop(0, isDark ? "rgb(84 130 148 / 0.75)" : "rgb(150 214 232 / 0.85)");
			fill.addColorStop(1, isDark ? "rgb(38 74 92 / 0.85)" : "rgb(92 178 206 / 0.8)");
			pen.fillStyle = fill;
			pen.fill();
			pen.beginPath();
			for (let x = 0; x <= width; x += 3) pen.lineTo(x, surface(x, 0));
			pen.strokeStyle = isDark ? "rgb(150 196 212 / 0.55)" : "rgb(60 150 184 / 0.6)";
			pen.lineWidth = 0.9;
			pen.stroke();
			return;
		}
		pen.strokeStyle = isDark ? "rgb(186 226 238 / 0.9)" : "rgb(255 255 255 / 0.95)";
		pen.lineWidth = 1.3;
		pen.stroke();
	}

	function drawDepth(pen: Pen, { height }: Field): void {
		const deep = pen.createLinearGradient(0, 0, 0, height);
		deep.addColorStop(0, isDark ? "rgb(22 56 70 / 0.75)" : "rgb(146 214 234 / 0.6)");
		deep.addColorStop(0.45, isDark ? "rgb(18 42 56 / 0.6)" : "rgb(178 226 240 / 0.45)");
		deep.addColorStop(1, isDark ? "rgb(8 18 28 / 0.65)" : "rgb(156 208 230 / 0.5)");
		pen.fillStyle = deep;
		pen.fillRect(0, 0, width, height);
		// The light goes on in the water, wider and cooler.
		for (const [n, { at, wide, light }] of RAYS.entries()) {
			const x = width * at + Math.sin(time * 0.23 + n * 2) * 7;
			const fall = pen.createRadialGradient(x - 12, 0, 0, x - 12, 0, wide * 1.7);
			fall.addColorStop(0, isDark ? `rgb(150 200 200 / ${0.2 * light})` : `rgb(255 252 226 / ${0.55 * light})`);
			fall.addColorStop(1, "rgb(150 200 200 / 0)");
			pen.fillStyle = fall;
			pen.fillRect(x - 12 - wide * 1.7, 0, wide * 3.4, height);
		}
		// The net of light under waves.
		const reach = Math.min(height, 74);
		const net = pen.createLinearGradient(0, 0, 0, reach);
		net.addColorStop(0, isDark ? "rgb(170 222 230 / 0.13)" : "rgb(255 255 255 / 0.6)");
		net.addColorStop(1, "rgb(200 235 240 / 0)");
		pen.strokeStyle = net;
		pen.lineWidth = 1.1;
		pen.beginPath();
		for (let strand = 0; strand * 47 < width + 80; strand++)
			for (const way of [-1, 1]) {
				for (let y = 0; y <= reach; y += 6) {
					const x =
						strand * 47 -
						20 +
						way * y * 0.7 +
						Math.sin(y * 0.09 + time * 0.7 + strand * 2.3) * 8 +
						Math.sin(time * 0.4 + strand * way * 1.7) * 17;
					if (y === 0) pen.moveTo(x, y);
					else pen.lineTo(x, y);
				}
			}
		pen.stroke();
	}

	/** Where the light meets the water. */
	function drawGlints(pen: Pen): void {
		for (const [n, { at, wide, light }] of RAYS.entries()) {
			const x = width * at + Math.sin(time * 0.23 + n * 2) * 7;
			const y = (surface(x, 0) + surface(x, 1)) / 2;
			pen.save();
			pen.translate(x, y);
			pen.scale(1, 0.09);
			const long = wide * 1.35;
			const gold = pen.createRadialGradient(0, 0, 0, 0, 0, long);
			gold.addColorStop(0, isDark ? `rgb(255 236 178 / ${0.95 * light})` : `rgb(255 246 200 / ${light})`);
			gold.addColorStop(0.5, isDark ? `rgb(236 204 128 / ${0.4 * light})` : `rgb(255 226 140 / ${0.55 * light})`);
			gold.addColorStop(1, "rgb(236 204 128 / 0)");
			pen.fillStyle = gold;
			pen.fillRect(-long, -long, long * 2, long * 2);
			pen.restore();
		}
	}

	function swim({ height }: Field, seconds: number, pointer: Pointer | undefined): void {
		const [top, bottom] = [Math.min(height * 0.42, 34), height - 11];
		const lead = school[0]!;
		if (Math.hypot(goal.x - lead.x, goal.y - lead.y) < 24)
			goal = { x: chance(width * 0.12, width * 0.88), y: chance(top + 4, bottom - 4) };
		for (const [n, fish] of school.entries()) {
			const ahead = n === 0 ? goal : { x: lead.x - Math.cos(lead.angle) * n * 15, y: lead.y + ((n % 3) - 1) * 11 };
			let want = Math.atan2(ahead.y - fish.y, ahead.x - fish.x);
			const far = Math.hypot(ahead.x - fish.x, ahead.y - fish.y);
			if (pointer && Math.hypot(pointer.x - fish.x, pointer.y - fish.y) < 46) fish.scare = 1;
			if (fish.scare > 0.35 && pointer) want = Math.atan2((fish.y - pointer.y) * 0.5, fish.x - pointer.x);
			fish.scare *= Math.exp(-seconds * 1.7);
			const off = Math.atan2(Math.sin(want - fish.angle), Math.cos(want - fish.angle));
			fish.angle += off * Math.min(1, seconds * (1.8 + fish.scare * 9));
			const pace = fish.pace * (n === 0 ? 1 : 0.7 + Math.min(0.9, far / 40)) + fish.scare * 130;
			fish.wag += seconds * (5 + pace * 0.22);
			fish.x = Math.min(width - 12, Math.max(12, fish.x + Math.cos(fish.angle) * pace * seconds));
			// Flat: they are seen from the side.
			fish.y = Math.min(
				bottom,
				Math.max(Math.min(top, bottom), fish.y + Math.sin(fish.angle) * pace * 0.6 * seconds),
			);
		}
	}

	function drawFish(pen: Pen, { x, y, angle, size, wag }: Fish): void {
		const facing = Math.cos(angle);
		// It gets narrow while it turns around, and is never gone.
		const across = Math.sign(facing || 1) * Math.max(0.35, Math.abs(facing));
		pen.save();
		pen.translate(x, y);
		pen.scale(across * size, size);
		pen.rotate(Math.sin(angle) * 0.35);
		pen.fillStyle = isDark ? "#7fb0b4" : "#3f8fae";
		pen.beginPath();
		pen.moveTo(6.5, 0);
		pen.quadraticCurveTo(1.5, -3.1, -4, -0.3);
		pen.quadraticCurveTo(1.5, 3, 6.5, 0);
		const swing = Math.sin(wag) * 1.4;
		pen.moveTo(-3.4, 0);
		pen.lineTo(-7.2, -2.4 + swing);
		pen.lineTo(-6.1, swing * 0.7);
		pen.lineTo(-7.2, 2.2 + swing);
		pen.fill();
		pen.fillStyle = isDark ? "rgb(222 244 240 / 0.75)" : "rgb(222 246 252 / 0.85)";
		oval(pen, 0.8, 0.75, 3.6, 0.7, 0.04);
		pen.fillStyle = isDark ? "#0d1b22" : "#123c4e";
		oval(pen, 4.2, -0.4, 0.55, 0.55);
		pen.restore();
	}
}

/** One ray, straight: soft at its sides and lost toward the top. */
function rayPicture(scale: number, isDark: boolean): Picture {
	return pictureOf(64, HEAD, scale / 2, (pen) => {
		const color = isDark ? "226 192 128" : "255 208 104";
		const sides = pen.createLinearGradient(0, 0, 64, 0);
		for (const [at, light] of [
			[0, 0],
			[0.22, 0.2],
			[0.45, 0.75],
			[0.58, 0.8],
			[0.8, 0.22],
			[1, 0],
		] as const)
			sides.addColorStop(at, `rgb(${color} / ${light})`);
		pen.fillStyle = sides;
		pen.fillRect(0, 0, 64, HEAD);
		pen.globalCompositeOperation = "destination-in";
		const down = pen.createLinearGradient(0, 0, 0, HEAD);
		down.addColorStop(0, "rgb(0 0 0 / 0)");
		down.addColorStop(0.45, "rgb(0 0 0 / 0.28)");
		down.addColorStop(1, "rgb(0 0 0 / 0.95)");
		pen.fillStyle = down;
		pen.fillRect(0, 0, 64, HEAD);
	});
}
