// The sky to play: the small whale is pulled back like a stone in a slingshot, and leaps where the dotted line shows.
// It pops bubbles on its way, and opens a link or a tab it lands on.

import { alpha, readable } from "../../kit/tokens.ts";
import { blend, disc, eased, type Moment, type Pen, TURN } from "../scenes/kit.ts";
import { whale as body, bubble } from "../scenes/sky.ts";
import { along, headingOf, type Leap, leapFrom, type Spot } from "./leap.ts";
import { type Box, chance, type Play, sift } from "./stage.ts";
import { type Thing, thingAt } from "./things.ts";

/** Half its length without the tail, in pixels. */
const SIZE = 36;
/** How near one has to press to take it. */
const NEAR = 62;
const BUBBLES = 8;
const GOLDEN = 314;
/** One of so many is golden. */
const RARE = 14;
const SKINS = 3;
/** Pixels a bubble is painted large. */
const PICTURE = 128;

type Bubble = {
	x: number;
	y: number;
	readonly radius: number;
	readonly pace: number;
	readonly sway: number;
	readonly skin: number;
	readonly isGolden: boolean;
	isPopped: boolean;
};
type Drop = {
	x: number;
	y: number;
	dx: number;
	dy: number;
	age: number;
	readonly size: number;
	readonly isGold: boolean;
};
type Ring = { readonly x: number; readonly y: number; readonly size: number; age: number };
type Word = { readonly text: string; readonly x: number; y: number; age: number };
type Shaken = { readonly box: Box; age: number };

/** The most points of this session. */
let best = 0;

export function whale(open: (thing: Thing) => void): Play {
	const bubbles: Bubble[] = [];
	const drops: Drop[] = [];
	const rings: Ring[] = [];
	const words: Word[] = [];
	const shaken: Shaken[] = [];
	const pictures: HTMLCanvasElement[] = [];
	let [across, down, time] = [0, 0, 0];
	let [score, row] = [0, 0];
	let place = { x: -150, y: 0 };
	let home: Spot | undefined;
	let isLeft = false;
	/** Where the mouse is while it is pulled, and what the shot would hit. */
	let pulled: Spot | undefined;
	let aimed: { readonly leap: Leap; readonly thing: Thing | undefined; readonly isBubble: boolean } | undefined;
	let flight: { readonly leap: Leap; readonly thing: Thing | undefined; age: number } | undefined;
	let landed = 9;

	const splash = (x: number, y: number, much: number, isGold = false) => {
		rings.push({ x, y, size: 26 + much * 1.2, age: 0 });
		for (let n = 0; n < much; n++) {
			const way = chance(-Math.PI, 0);
			const speed = chance(70, 290);
			drops.push({
				x: x + chance(-14, 14),
				y,
				dx: Math.cos(way) * speed,
				dy: Math.sin(way) * speed,
				age: 0,
				size: chance(1.4, 4),
				isGold,
			});
		}
	};
	const enter = (isFirst: boolean) => {
		const radius = chance(17, 40);
		bubbles.push({
			x: chance(0.06, 0.94) * across,
			y: isFirst ? chance(0.1, 0.95) * down : down + radius,
			radius,
			pace: chance(14, 34),
			sway: chance(0, TURN),
			skin: Math.floor(Math.random() * SKINS),
			isGolden: !isFirst && Math.random() < 1 / RARE,
			isPopped: false,
		});
	};
	const sideOf = ({ x, sway }: Bubble) => x + Math.sin(time * 0.8 + sway) * 16;
	const isMet = (one: Bubble, { x, y }: Spot) => Math.hypot(sideOf(one) - x, one.y - y) < one.radius + SIZE * 0.6;
	const pop = (one: Bubble, leap: Leap) => {
		one.isPopped = true;
		row++;
		const [x, y] = [sideOf(one), one.y];
		// More for a far one, and for each more with the same leap.
		const far = Math.floor(Math.hypot(x - leap.from.x, y - leap.from.y) / 100);
		const points = one.isGolden ? GOLDEN : (10 + far * 5) * row;
		score += points;
		best = Math.max(best, score);
		words.push({
			text: row > 1 && !one.isGolden ? `+${points}  ×${row}` : `+${points}`,
			x,
			y: y - one.radius,
			age: 0,
		});
		splash(x, y, one.isGolden ? 34 : 13, one.isGolden);
	};
	const aim = () => {
		const leap = pulled && home && leapFrom(place, pulled, across, down);
		aimed = leap && {
			leap,
			thing: thingAt(leap.to.x, leap.to.y),
			isBubble: bubbles.some((one) => isMet(one, leap.to)),
		};
	};
	const land = ({ leap, thing }: NonNullable<typeof flight>) => {
		place = { ...leap.to };
		landed = 0;
		splash(place.x, place.y, 20);
		if (thing === undefined) {
			home = { x: place.x, y: place.y };
			return;
		}
		// Only what it was aimed at, if that is still there and still only shows something.
		const now = thingAt(place.x, place.y);
		if (now === undefined) return;
		shaken.push({ box: now.box, age: 0 });
		if (thing.opens && now.opens && now.element === thing.element) open(now);
	};

	return {
		move({ x, y }) {
			if (pulled) pulled = { x, y };
		},
		press(x, y) {
			if (flight || !home) return;
			if (Math.hypot(x - place.x, y - place.y) <= NEAR) pulled = { x, y };
		},
		release() {
			if (!pulled) return;
			aim();
			pulled = undefined;
			if (!aimed) return;
			flight = { leap: aimed.leap, thing: aimed.thing, age: 0 };
			aimed = undefined;
			row = 0;
			isLeft = flight.leap.to.x < flight.leap.from.x;
			splash(place.x, place.y + 12, 14);
		},
		cancel() {
			if (!pulled) return false;
			pulled = aimed = undefined;
			return true;
		},
		step(seconds, { width, height }) {
			if (across !== width || down !== height) {
				[across, down] = [width, height];
				if (bubbles.length === 0) {
					place.y = height * 0.62;
					for (let n = 0; n < BUBBLES; n++) enter(true);
				}
				home = { x: width / 2, y: height / 2 };
				if (flight) place = { ...along(flight.leap, flight.age) };
				pulled = aimed = flight = undefined;
			}
			time += seconds;
			landed += seconds;
			while (bubbles.length < BUBBLES) enter(false);
			for (const one of bubbles) one.y -= one.pace * seconds;
			if (flight) {
				// In small steps, so that no bubble is flown through.
				for (let part = 0; part < 4 && flight.age < 1; part++) {
					flight.age = Math.min(1, flight.age + seconds / flight.leap.lasts / 4);
					place = { ...along(flight.leap, flight.age) };
					for (const one of bubbles) if (!one.isPopped && isMet(one, place)) pop(one, flight.leap);
				}
				if (flight.age >= 1) {
					const over = flight;
					flight = undefined;
					land(over);
				}
			} else if (home && !pulled && landed > 0.45) {
				// Back to where it belongs, and never half out of the window.
				const to = {
					x: Math.min(across - 90, Math.max(90, home.x)),
					y: Math.min(down - 60, Math.max(70, home.y)),
				};
				const [dx, dy] = [to.x - place.x, to.y - place.y];
				const far = Math.hypot(dx, dy);
				if (far > 1) {
					const go = Math.min(1, (Math.min(620, far * 3.2 + 14) * seconds) / far);
					place = { x: place.x + dx * go, y: place.y + dy * go };
					if (Math.abs(dx) > 24) isLeft = dx < 0;
				}
			}
			if (pulled) aim();
			sift(bubbles, ({ isPopped, y, radius }) => !isPopped && y > -radius * 2);
			sift(drops, (one) => {
				one.age += seconds / 0.75;
				one.dy += 620 * seconds;
				one.x += one.dx * seconds;
				one.y += one.dy * seconds;
				return one.age < 1;
			});
			for (const [all, lasts] of [
				[rings, 0.6],
				[words, 1.2],
				[shaken, 0.6],
			] as const) {
				for (const one of all) one.age += seconds / lasts;
				sift<{ age: number }>(all as { age: number }[], ({ age }) => age < 1);
			}
			for (const word of words) word.y -= seconds * 26;
		},
		draw(pen, { width, height, palette }) {
			const { isDark, ground, shine, deep, warm, inks } = palette;
			const ink = readable(isDark ? shine : inks[0], ground, 7);
			const water = isDark ? blend(inks[2], shine, 0.35) : blend(inks[0], deep, 0.25);
			const good = readable(inks[1], ground, 4.5);
			const gold = readable(warm, ground, 3);
			const moment: Moment = { width, height, time: 0, density: 0.5, seed: 7, palette };

			while (pictures.length < SKINS) {
				const picture = document.createElement("canvas");
				picture.width = picture.height = PICTURE;
				for (const _ of bubble(picture.getContext("2d")!, 1, pictures.length, PICTURE, 0.02, moment));
				pictures.push(picture);
			}
			for (const one of bubbles) {
				const [x, give] = [sideOf(one), 1 + 0.03 * Math.sin(time * 1.9 + one.sway)];
				const [wide, tall] = [one.radius * give, one.radius / give];
				pen.fillStyle = alpha(one.isGolden ? warm : water, one.isGolden ? 0.4 : 0.1);
				pen.strokeStyle = alpha(one.isGolden ? gold : water, one.isGolden ? 1 : 0.65);
				pen.lineWidth = one.isGolden ? 2 : 1.2;
				pen.beginPath();
				pen.ellipse(x, one.y, wide * 0.95, tall * 0.95, 0, 0, TURN);
				pen.fill();
				pen.stroke();
				pen.drawImage(pictures[one.skin]!, x - wide, one.y - tall, wide * 2, tall * 2);
			}
			for (const { box, age } of shaken) {
				const [x, y] = [Math.sin(age * 26) * 5 * (1 - age), Math.sin(age * 19) * 2.5 * (1 - age)];
				const out = 3 + age * 5;
				pen.strokeStyle = alpha(water, 1 - age);
				pen.lineWidth = 2;
				pen.beginPath();
				pen.roundRect(box.x + x - out, box.y + y - out, box.width + out * 2, box.height + out * 2, 9);
				pen.stroke();
			}
			for (const { x, y, size, age } of rings) {
				pen.strokeStyle = alpha(water, (1 - age) * 0.8);
				pen.lineWidth = 2.5 * (1 - age) + 0.5;
				pen.beginPath();
				pen.ellipse(x, y, size * eased(age, -0.4, 1), size * 0.34 * eased(age, -0.4, 1), 0, 0, TURN);
				pen.stroke();
			}

			if (aimed) {
				const { leap, thing, isBubble } = aimed;
				const isHit = isBubble || thing?.opens === true;
				// Dots on the way, larger to its end.
				for (const [color, more] of [
					[ground, 1.5],
					[isHit ? good : ink, 0],
				] as const) {
					pen.fillStyle = color;
					const dots = Math.max(6, Math.round(Math.hypot(leap.to.x - leap.from.x, leap.to.y - leap.from.y) / 26));
					for (let dot = 2; dot < dots; dot++) {
						const { x, y } = along(leap, dot / dots);
						disc(pen, x, y, 1.8 + (dot / dots) * 1.4 + more);
					}
				}
				if (thing && !isBubble) {
					pen.strokeStyle = thing.opens ? good : alpha(ink, 0.55);
					pen.lineWidth = 2;
					pen.setLineDash(thing.opens ? [] : [4, 4]);
					pen.beginPath();
					const { x, y, width: wide, height: tall } = thing.box;
					pen.roundRect(x - 3, y - 3, wide + 6, tall + 6, 9);
					pen.stroke();
					pen.setLineDash([]);
				}
				reticle(pen, leap.to, isHit ? good : ink, ground, isHit);
			}

			// Long in the way it goes, and flat for a moment when it lands.
			pen.save();
			if (pulled) {
				const [dx, dy] = [place.x - pulled.x, place.y - pulled.y];
				const pull = Math.min(1, Math.hypot(dx, dy) / 260);
				// It is drawn back a little with the mouse.
				pen.translate(place.x - dx * 0.22, place.y - dy * 0.22);
				turned(pen, dx, dy, pull > 0.05);
				pen.scale(1 + pull * 0.24, 1 - pull * 0.16);
			} else if (flight) {
				pen.translate(place.x, place.y);
				const { x, y } = headingOf(flight.leap, flight.age);
				turned(pen, x, y, true);
				pen.scale(1.14, 0.9);
			} else {
				const flat = landed < 0.5 ? Math.exp(-landed * 7) * Math.cos(landed * 24) : 0;
				pen.translate(place.x, place.y + Math.sin(time * 1.6) * 5);
				pen.scale((isLeft ? -1 : 1) * (1 + flat * 0.28), 1 - flat * 0.32);
				pen.rotate(Math.cos(time * 1.6) * 0.06);
			}
			body(pen, palette, SIZE, Math.sin(time * (flight ? 17 : 4)));
			pen.restore();

			for (const { x, y, size, age, isGold } of drops) {
				pen.fillStyle = alpha(isGold ? gold : water, 1 - age);
				disc(pen, x, y, size * (1 - age * 0.4));
			}
			pen.textAlign = "center";
			pen.font = "700 15px ui-sans-serif, system-ui, sans-serif";
			for (const { text, x, y, age } of words) {
				const faint = 1 - eased(age, 0.55, 1);
				const wide = pen.measureText(text).width / 2 + 7;
				pen.fillStyle = alpha(ground, 0.88 * faint);
				pen.beginPath();
				pen.roundRect(Math.max(4, x - wide), y - 16, wide * 2, 22, 8);
				pen.fill();
				pen.fillStyle = alpha(ink, faint);
				pen.fillText(text, Math.max(4, x - wide) + wide, y);
			}
			const points = `${score}   HI ${best}`;
			pen.font = "600 14px ui-sans-serif, system-ui, sans-serif";
			const wide = pen.measureText(points).width + 24;
			pen.fillStyle = alpha(ground, 0.88);
			pen.beginPath();
			pen.roundRect(width - wide - 14, height - 46, wide, 32, 10);
			pen.fill();
			pen.fillStyle = ink;
			pen.fillText(points, width - wide / 2 - 14, height - 25);
			pen.textAlign = "start";
		},
	};
}

/** Turns it to where it heads, never on its back. */
function turned(pen: Pen, x: number, y: number, isMoving: boolean): void {
	if (!isMoving) return;
	pen.rotate(Math.atan2(y, x));
	if (x < 0) pen.scale(1, -1);
}

function reticle(pen: Pen, { x, y }: Spot, color: string, ground: string, isHit: boolean): void {
	for (const [paint, wide] of [
		[ground, 5],
		[color, 2],
	] as const) {
		pen.strokeStyle = paint;
		pen.lineWidth = wide;
		pen.beginPath();
		pen.arc(x, y, 13, 0, TURN);
		for (const turn of [0, 1, 2, 3]) {
			const [dx, dy] = [Math.cos((turn * TURN) / 4), Math.sin((turn * TURN) / 4)];
			pen.moveTo(x + dx * 9, y + dy * 9);
			pen.lineTo(x + dx * 19, y + dy * 19);
		}
		pen.stroke();
	}
	pen.fillStyle = color;
	if (isHit) disc(pen, x, y, 4);
}
