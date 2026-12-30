// The games of the play mode by themselves: what the keys and the mouse do in them.

import assert from "node:assert/strict";
import { it } from "node:test";
import { SHIPPED } from "../plugins/themes/backgrounds.ts";
import { paletteOf } from "../plugins/themes/glass.ts";
import { arcade } from "../plugins/themes/play/arcade.ts";
import { along, leapFrom } from "../plugins/themes/play/leap.ts";
import { race } from "../plugins/themes/play/race.ts";
import { rockets } from "../plugins/themes/play/rockets.ts";
import type { Play } from "../plugins/themes/play/stage.ts";
import { Own } from "../plugins/themes/preference.ts";
import type { Pen } from "../plugins/themes/scenes/kit.ts";
import { course } from "../plugins/themes/scenes/road.ts";
import { wholeLook } from "../plugins/themes/sheet.ts";

const palette = paletteOf(SHIPPED.arcade, wholeLook("pi", Own.default, false));
const stage = { width: 1200, height: 750, palette };
/** In pixels of the arcade. */
const [ACROSS, FLOOR] = [400, 250 - 15];

const run = (game: Play, seconds: number, each?: () => void) => {
	for (let n = 0; n < seconds * 60; n++) {
		game.step(1 / 60, stage);
		each?.();
	}
};
/** What the arcade draws where: every picture is moved to its place first. */
const seen = (game: Play) => {
	const places: [number, number][] = [];
	const pen = new Proxy({} as Record<string, unknown>, {
		get: (all, name: string) =>
			name === "translate" ? (x: number, y: number) => places.push([x, y]) : (all[name] ?? (() => undefined)),
	}) as unknown as Pen;
	game.draw(pen, stage);
	const ship = places.find(([, y]) => y === FLOOR);
	return { ship: ship && ship[0] + 7, foes: places.filter(([, y]) => y < FLOOR - 40).length };
};

it("steers the ship with the keys and with the mouse, whichever was last", () => {
	const game = arcade();
	run(game, 0.1);
	assert.equal(seen(game).ship, ACROSS / 2);
	game.key!("right", true);
	run(game, 0.5);
	const right = seen(game).ship!;
	assert.ok(right > ACROSS / 2 + 60 && right < ACROSS - 20, `goes on while it is held: ${right}`);
	game.key!("right", false);
	run(game, 0.5);
	assert.ok(Math.abs(seen(game).ship! - right) <= 1, "and stays there");
	game.move!({ x: 300, y: 0, speed: 0 }, { x: 300, y: 0, speed: 0 });
	run(game, 1);
	assert.equal(seen(game).ship, 100, "the mouse");
	game.key!("left", true);
	run(game, 3);
	assert.equal(seen(game).ship, 8, "not out of the window");
});

it("fires straight up with space, again and again while it is held", () => {
	const game = arcade();
	run(game, 5);
	const { foes, ship } = seen(game);
	assert.ok(foes >= 6, "a fleet is there");
	assert.equal(ship, ACROSS / 2);
	game.key!("space", true);
	let least = foes;
	let isLeft = false;
	for (let turn = 0; turn < 12; turn++) {
		game.key!(isLeft ? "right" : "left", false);
		isLeft = !isLeft;
		game.key!(isLeft ? "left" : "right", true);
		run(game, 0.5, () => {
			least = Math.min(least, seen(game).foes);
		});
	}
	assert.ok(least < foes, `it hits: ${foes} before, then ${least}`);
});

it("steers the car with the keys", () => {
	const game = race();
	run(game, 0.5);
	const before = course.aside;
	game.key!("left", true);
	run(game, 0.6);
	assert.ok(course.aside < before - 0.5, "to the left");
	game.key!("left", false);
	game.key!("right", true);
	run(game, 1.2);
	assert.ok(course.aside > before + 0.5, "to the right");
});

it("leaps to the other side of the pull, where the line ends, and stays in the window", () => {
	const from = { x: 600, y: 400 };
	assert.equal(leapFrom(from, { x: 605, y: 400 }, 1200, 750), undefined, "no pull yet");
	for (const [x, y] of [
		[640, 420],
		[560, 460],
		[600, 300],
		[900, 900],
		[0, 0],
	] as const) {
		const leap = leapFrom(from, { x, y }, 1200, 750)!;
		assert.deepEqual(along(leap, 0), from);
		assert.deepEqual(along(leap, 1), leap.to);
		assert.ok(leap.to.x >= 0 && leap.to.x <= 1200 && leap.to.y >= 0 && leap.to.y <= 750);
		assert.equal(Math.sign(leap.to.x - from.x), Math.sign(from.x - x));
		assert.equal(Math.sign(leap.to.y - from.y), Math.sign(from.y - y));
		assert.ok(along(leap, 0.5).y < (from.y + leap.to.y) / 2, "in an arc");
	}
	const near = leapFrom(from, { x: 620, y: 400 }, 1200, 750)!;
	const far = leapFrom(from, { x: 680, y: 400 }, 1200, 750)!;
	assert.ok(from.x - far.to.x > 3 * (from.x - near.to.x), "further with a longer pull");
});

it("sets off the lanterns with rockets, by mouse and by keys, and strikes midnight at the twelfth", () => {
	const night = { ...stage, palette: paletteOf(SHIPPED.newyear, wholeLook("pi", Own.default, true)) };
	/** Where the lanterns are, and how many strokes the clock shows. */
	const look = (game: Play) => {
		const places: { x: number; y: number }[] = [];
		let strokes = 0;
		const pen = new Proxy({} as Record<string, unknown>, {
			get: (all, name: string) => {
				if (name.startsWith("create")) return () => ({ addColorStop: () => undefined });
				if (name === "translate") return (x: number, y: number) => places.push({ x, y });
				if (name === "arc")
					return (_x: number, _y: number, radius: number) => {
						if (radius === 3) strokes++;
					};
				return all[name] ?? (() => undefined);
			},
			set: () => true,
		}) as unknown as Pen;
		game.draw(pen, night);
		// After them come the bottle and the clock.
		return { lanterns: places.slice(0, -2), strokes };
	};
	const go = (game: Play, seconds: number) => {
		for (let n = 0; n < seconds * 60; n++) game.step(1 / 60, night);
	};
	const game = rockets(2027);
	go(game, 0.1);
	assert.ok(look(game).lanterns.length >= 6);
	assert.equal(look(game).strokes, 0);
	let most = 0;
	for (let n = 0; n < 60 && most < 12; n++) {
		const [one] = look(game).lanterns.filter(({ y }) => y > 60 && y < 640);
		if (one) game.press!(one.x, one.y, { x: 0, y: 0, width: 0, height: 0 });
		go(game, 1);
		most = Math.max(most, look(game).strokes);
	}
	assert.equal(most, 12, "all twelve");
	go(game, 14);
	assert.ok(look(game).strokes < 12, "and a new round after it");

	const keyed = rockets(2027);
	go(keyed, 0.1);
	const before = look(keyed).strokes;
	let isLeft = false;
	for (let n = 0; n < 40 && look(keyed).strokes === before; n++) {
		if (n % 5 === 0) isLeft = !isLeft;
		keyed.key!(isLeft ? "left" : "right", true);
		keyed.key!("space", true);
		go(keyed, 0.5);
		keyed.key!("space", false);
		go(keyed, 0.4);
		keyed.key!(isLeft ? "left" : "right", false);
	}
	assert.ok(look(keyed).strokes > before, "one can hit them with the keys");
});
