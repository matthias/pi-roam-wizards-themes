// The space arcade to play: a ship under the mouse fires at whatever is clicked, and a fleet comes in from above. With
// the keys it is steered too, and fires straight up.

import { alpha } from "../../kit/tokens.ts";
import { FLEET, FOE, SAUCER, SHIP } from "../scenes/arcade.ts";
import { blend } from "../scenes/kit.ts";
import { pixels, write } from "../scenes/pixel.ts";
import { type Box, chance, type Held, type Play, sift, wayOf } from "./stage.ts";

/** Pixels of the window in one of the game's. */
const PIXEL = 3;
const LIVES = 3;
/** With the keys: how far it goes in a second, and the seconds between two shots, held and pressed one by one. */
const PACE = 190;
const HELD = 0.28;
const TAPPED = 0.13;
/** The large one, every third wave. */
const PI = [
	[
		"..################",
		".#################",
		"####ee#####ee#####",
		"##.#we#####we###..",
		"#..#############..",
		"....###....###....",
		"....###....###....",
		"....###....###....",
		"...###.....###....",
		"...###.....####..#",
		"..###.......#####.",
		"..##.........###..",
	],
	[
		"..################",
		".#################",
		"####ee#####ee#####",
		"##.#we#####we###..",
		"#..#############..",
		"....###....###....",
		"....###....###....",
		"...###.....###....",
		"...###......###...",
		"..###.......###..#",
		"..###.......#####.",
		".###.........###..",
	],
] as const;
type Foe = {
	readonly kind: number;
	readonly place: number;
	health: number;
	x: number;
	y: number;
	hurt: number;
};
type Bolt = { x: number; y: number; readonly toX: number; readonly toY: number; readonly on?: Box; isSpent?: boolean };
type Falling = { x: number; y: number };
type Bit = { x: number; y: number; dx: number; dy: number; age: number; readonly life: number; readonly color: number };
type Burst = { readonly points: readonly (readonly [x: number, y: number, dx: number, dy: number])[]; age: number };
type Word = { readonly text: string; readonly x: number; y: number; age: number };

/** The most points of this session. */
let best = 0;

export function arcade(): Play {
	let [mouse, ship, time] = [Number.NaN, Number.NaN, 0];
	let [score, lives, wave] = [0, LIVES, 0];
	let [safe, over, calm, born, nextBomb] = [0, 0, 1.2, 0, 2];
	let saucer: { x: number; readonly way: number } | undefined;
	let [across, down] = [0, 0];
	const held: Held = { left: false, right: false, space: false };
	let since = 1;
	const foes: Foe[] = [];
	const bolts: Bolt[] = [];
	const bombs: Falling[] = [];
	const bits: Bit[] = [];
	const bursts: Burst[] = [];
	const words: Word[] = [];

	const shipY = () => down - 15;
	const sizeOf = (foe: Foe) => (foe.kind === 3 ? ([18, 12] as const) : FOE);
	const spray = (x: number, y: number, count: number, color: number, power = 26) => {
		for (let n = 0; n < count; n++) {
			const way = chance(0, 6.283);
			const speed = chance(0.2, 1) * power;
			bits.push({
				x,
				y,
				dx: Math.cos(way) * speed,
				dy: Math.sin(way) * speed,
				age: 0,
				life: chance(0.35, 0.8),
				color: n % 3 === 0 ? 3 : color,
			});
		}
	};
	const earn = (points: number, x: number, y: number) => {
		score += points;
		best = Math.max(best, score);
		words.push({ text: `+${points}`, x, y, age: 0 });
	};
	const enter = () => {
		wave++;
		born = time;
		if (wave % 3 === 0) foes.push({ kind: 3, place: 0, health: 6 + wave, x: across / 2, y: -20, hurt: 0 });
		else
			for (let place = 0; place < Math.min(4 + wave * 2, 14); place++)
				foes.push({ kind: (wave + (place % 2)) % 3, place, health: 1, x: -20, y: -20, hurt: 0 });
	};
	/** They come in on a curve, one after the other, and then drift from side to side. */
	const fly = (foe: Foe) => {
		const age = time - born - foe.place * 0.16;
		if (foe.kind === 3) {
			foe.x = across / 2 - 9 + Math.sin(age * 0.45) * across * 0.3;
			foe.y = Math.min(1, age / 2.5) * down * 0.24 - 14 + Math.sin(age * 1.1) * 5;
			return;
		}
		const row = foes.length > 0 ? Math.floor(foe.place / 7) : 0;
		const side = foe.place % 2 === 0 ? -1 : 1;
		const home = across / 2 + ((foe.place % 7) - 3) * 19 - 5 + Math.sin(age * 0.5) * across * 0.16;
		const high = down * 0.17 + row * 14 + Math.sin(age * 0.23) * down * 0.09 + (foe.place % 7) * 0.6;
		const share = Math.min(1, Math.max(0, age / 2.2));
		const rest = (1 - share) ** 2;
		foe.x = home + side * rest * (across * 0.5 + 20) + Math.sin(share * Math.PI * 2) * 26 * side;
		foe.y = high - rest * (down * 0.17 + 40) + Math.sin(share * Math.PI) * down * 0.16;
	};
	const strike = (foe: Foe) => {
		foe.health--;
		foe.hurt = 0.12;
		const [wide, tall] = sizeOf(foe);
		const [x, y] = [foe.x + wide / 2, foe.y + tall / 2];
		if (foe.health > 0) return spray(x, y, 6, foe.kind);
		spray(x, y, foe.kind === 3 ? 90 : 22, foe.kind, foe.kind === 3 ? 60 : 30);
		earn(foe.kind === 3 ? 314 : (foe.kind + 1) * 10, x, y);
	};
	const isAt = (foe: Foe, x: number, y: number, near: number) => {
		const [wide, tall] = sizeOf(foe);
		return x > foe.x - near && x < foe.x + wide + near && y > foe.y - near && y < foe.y + tall + near;
	};
	const hit = () => {
		spray(ship, shipY() + 5, 34, 0, 38);
		lives--;
		safe = 2.4;
		if (lives > 0) return;
		over = 0.01;
		bombs.length = 0;
	};
	const restart = () => {
		[score, lives, wave, over, calm, safe] = [0, LIVES, 0, 0, 0.8, 1.5];
		foes.length = bombs.length = 0;
	};
	/** The outline of what was hit comes off in pieces, and goes back to its place. */
	const crumble = ({ x, y, width, height }: Box) => {
		const [left, top, wide, tall] = [x / PIXEL, y / PIXEL, width / PIXEL, height / PIXEL];
		const round = 2 * (wide + tall);
		if (wide < 2 || tall < 2 || wide > across * 0.7 || tall > down * 0.6) return;
		const count = Math.min(170, Math.floor(round / 1.6));
		bursts.push({
			age: 0,
			points: Array.from({ length: count }, (_, n) => {
				const at = (n / count) * round;
				const [px, py, ox, oy] =
					at < wide
						? [at, 0, 0, -1]
						: at < wide + tall
							? [wide, at - wide, 1, 0]
							: at < 2 * wide + tall
								? [2 * wide + tall - at, tall, 0, 1]
								: [0, round - at, -1, 0];
				const out = chance(3, 13);
				return [left + px, top + py, ox * out + chance(-4, 4), oy * out + chance(-4, 4)] as const;
			}),
		});
	};

	const fire = () => {
		since = 0;
		// From where it is seen, up and out of the window.
		bolts.push({ x: ship, y: shipY() - 2, toX: ship, toY: -8 });
	};

	return {
		pixel: PIXEL,
		move({ x }) {
			mouse = x / PIXEL;
		},
		press(x, y, on) {
			mouse = x / PIXEL;
			if (over > 1.5) return restart();
			if (over > 0) return;
			if (Number.isNaN(ship)) ship = mouse;
			bolts.push({ x: ship, y: shipY() - 2, toX: x / PIXEL, toY: y / PIXEL, on });
		},
		key(key, isDown) {
			held[key] = isDown;
			// It goes on from where it is, not from where the mouse was.
			if (key !== "space") mouse = ship;
			else if (isDown && over > 1.5) restart();
			else if (isDown && over === 0 && since > TAPPED && !Number.isNaN(ship)) fire();
		},
		step(seconds, { width, height }) {
			[across, down] = [Math.ceil(width / PIXEL), Math.ceil(height / PIXEL)];
			time += seconds;
			if (Number.isNaN(mouse)) mouse = across / 2;
			if (Number.isNaN(ship)) ship = mouse;
			mouse = Math.min(across - 8, Math.max(8, mouse + wayOf(held) * PACE * seconds));
			ship += (Math.min(across - 8, Math.max(8, mouse)) - ship) * (1 - Math.exp(-seconds * 14));
			safe = Math.max(0, safe - seconds);
			since += seconds;
			if (held.space && over === 0 && since > HELD) fire();
			if (over > 0) over += seconds;
			else if (foes.length === 0) {
				calm -= seconds;
				if (calm <= 0) enter();
			}
			for (const foe of foes) {
				foe.hurt = Math.max(0, foe.hurt - seconds);
				if (over > 0) foe.y -= seconds * 60;
				else fly(foe);
			}
			sift(bolts, (bolt) => {
				const [dx, dy] = [bolt.toX - bolt.x, bolt.toY - bolt.y];
				const far = Math.hypot(dx, dy);
				const reach = seconds * 620;
				const go = far === 0 ? 0 : Math.min(1, reach / far);
				// In small steps, so none of the fleet is flown through.
				for (let part = 1; part <= 4; part++) {
					const [x, y] = [bolt.x + dx * go * (part / 4), bolt.y + dy * go * (part / 4)];
					for (const foe of foes) {
						if (bolt.isSpent || foe.health <= 0 || !isAt(foe, x, y, 1)) continue;
						strike(foe);
						// Only one that was aimed goes through.
						bolt.isSpent = bolt.on === undefined;
					}
					if (saucer && Math.abs(saucer.x + 8 - x) < 9 && Math.abs(y - down * 0.07 - 3) < 5) {
						spray(x, y, 30, 1, 40);
						earn(100, x, y);
						saucer = undefined;
					}
				}
				bolt.x += dx * go;
				bolt.y += dy * go;
				if (bolt.isSpent) return false;
				if (go < 1) return true;
				if (bolt.on === undefined) return false;
				spray(bolt.toX, bolt.toY, 12, 1);
				for (const foe of foes) if (foe.health > 0 && isAt(foe, bolt.toX, bolt.toY, 4)) strike(foe);
				crumble(bolt.on);
				return false;
			});
			const before = foes.length;
			sift(foes, ({ health }) => health > 0);
			if (before > 0 && foes.length === 0) calm = 1.6;
			nextBomb -= seconds;
			if (nextBomb <= 0 && foes.length > 0 && over === 0) {
				const foe = foes[Math.floor(Math.random() * foes.length)]!;
				const [wide, tall] = sizeOf(foe);
				if (foe.y > 0) bombs.push({ x: foe.x + wide / 2, y: foe.y + tall });
				nextBomb = Math.max(0.55, chance(1.4, 2.6) - wave * 0.12);
			}
			sift(bombs, (bomb) => {
				bomb.y += seconds * (48 + wave * 3);
				if (safe === 0 && over === 0 && Math.abs(bomb.x - ship) < 6 && bomb.y > shipY() + 2 && bomb.y < down - 4) {
					hit();
					return false;
				}
				return bomb.y < down;
			});
			if (saucer) {
				saucer.x += saucer.way * seconds * 34;
				if (saucer.x < -20 || saucer.x > across + 4) saucer = undefined;
			} else if (over === 0 && Math.random() < seconds / 22) {
				const way = Math.random() < 0.5 ? 1 : -1;
				saucer = { x: way > 0 ? -18 : across + 2, way };
			}
			sift(bits, (bit) => {
				bit.age += seconds / bit.life;
				bit.x += bit.dx * seconds;
				bit.y += bit.dy * seconds;
				bit.dx *= 1 - seconds * 2;
				bit.dy *= 1 - seconds * 2;
				return bit.age < 1;
			});
			for (const burst of bursts) burst.age += seconds / 0.7;
			sift(bursts, ({ age }) => age < 1);
			for (const word of words) {
				word.age += seconds / 0.9;
				word.y -= seconds * 9;
			}
			sift(words, ({ age }) => age < 1);
		},
		draw(pen, stage) {
			pen.save();
			pen.scale(PIXEL, PIXEL);
			const { isDark, inks, warm, deep, shine } = stage.palette;
			const [space, blue, pink] = inks;
			const strong = (color: string) => (isDark ? blend(color, shine, 0.2) : blend(color, deep, 0.35));
			const colors = [strong(pink), strong(warm), strong(blue), strong(blend(pink, blue, 0.4))];
			const paints = (color: string) => ({
				"#": color,
				o: blend(color, shine, 0.5),
				"+": blend(color, deep, 0.45),
				e: deep,
				w: shine,
			});
			const at = (x: number, y: number, picture: readonly string[], paints: Readonly<Record<string, string>>) => {
				pen.save();
				pen.translate(Math.round(x), Math.round(y));
				pixels(pen, picture, paints);
				pen.restore();
			};
			const bitColors = [colors[0]!, colors[1]!, colors[2]!, isDark ? shine : colors[1]!];

			for (const { points, age } of bursts) {
				const out = Math.sin(Math.PI * Math.sqrt(age));
				points.forEach(([x, y, dx, dy], n) => {
					pen.fillStyle = alpha(bitColors[n % 3]!, 1 - age * 0.6);
					pen.fillRect(Math.round(x + dx * out), Math.round(y + dy * out), 1, 1);
				});
			}
			const pose = Math.floor(time * 2.5) % 2;
			for (const foe of foes) {
				const picture = foe.kind === 3 ? PI[pose]! : FLEET[foe.kind]![pose]!;
				const color = foe.hurt > 0 ? (isDark ? shine : warm) : colors[foe.kind]!;
				at(foe.x, foe.y, picture, paints(color));
			}
			if (saucer) at(saucer.x, down * 0.07, SAUCER, paints(colors[0]!));
			for (const { x, y } of bombs) {
				const bend = Math.floor(y / 3) % 2;
				pen.fillStyle = colors[0]!;
				pen.fillRect(Math.round(x) + bend, Math.round(y), 1, 2);
				pen.fillRect(Math.round(x) + 1 - bend, Math.round(y) + 2, 1, 2);
			}
			for (const { x, y, toX, toY } of bolts) {
				const far = Math.hypot(toX - x, toY - y) || 1;
				for (let n = 0; n < 9; n++) {
					pen.fillStyle = alpha(n < 6 ? colors[1]! : colors[0]!, 1 - n * 0.09);
					pen.fillRect(Math.round(x - ((toX - x) / far) * n), Math.round(y - ((toY - y) / far) * n), 1, 1);
				}
			}
			for (const { x, y, age, color } of bits) {
				pen.fillStyle = alpha(bitColors[color % 4]!, 1 - age);
				const size = age < 0.4 ? 2 : 1;
				pen.fillRect(Math.round(x), Math.round(y), size, size);
			}
			if (over === 0 && (safe === 0 || Math.floor(safe * 4) % 2 === 0)) {
				const flame = Math.floor(time * 8) % 3;
				pen.fillStyle = colors[1]!;
				pen.fillRect(Math.round(ship) - 1, shipY() + 11, 3, 1 + flame);
				at(ship - 7, shipY(), SHIP, {
					"#": isDark ? blend(space, shine, 0.85) : blend(blue, deep, 0.55),
					o: colors[0]!,
					"+": colors[1]!,
				});
			}
			const ink = isDark ? shine : deep;
			for (const { text, x, y, age } of words) write(pen, text, x - text.length * 2, y, alpha(ink, 1 - age ** 2));
			const plate = alpha(stage.palette.ground, 0.82);
			const points = String(score).padStart(6, "0");
			const high = `HI ${String(best).padStart(6, "0")}`;
			const left = across - 66;
			pen.fillStyle = plate;
			pen.fillRect(left - 3, down - 20, 67, 17);
			write(pen, high, left, down - 10, alpha(ink, 0.8));
			write(pen, points, left, down - 17, ink);
			for (let n = 0; n < lives; n++) {
				pen.fillStyle = colors[2]!;
				pen.fillRect(left + 41 + n * 7, down - 15, 5, 2);
				pen.fillRect(left + 43 + n * 7, down - 17, 1, 2);
			}
			if (over > 0) {
				const [x, y] = [Math.round(across / 2 - 36), Math.round(down * 0.4)];
				pen.fillStyle = plate;
				pen.fillRect(x - 6, y - 6, 84, 22);
				pen.save();
				pen.translate(x, y);
				pen.scale(2, 2);
				write(pen, "GAME OVER", 0, 0, colors[0]!);
				pen.restore();
			}
			pen.restore();
		},
	};
}
