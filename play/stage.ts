// What a game of the play mode has to work with. It is drawn on a layer in front of the page and only reads
// from the page where things are.

import type { Palette } from "../glass.ts";
import type { Pen } from "../scenes/kit.ts";

export type Box = { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
export type Pointer = {
	readonly x: number;
	readonly y: number;
	/** Pixels a second. */
	readonly speed: number;
};
export type Stage = { readonly width: number; readonly height: number; readonly palette: Palette };

/** What the keys of a game do: arrows or A and D, and space. */
export type Key = "left" | "right" | "space";

/** Which of the keys are held. */
export type Held = Record<Key, boolean>;
export const wayOf = ({ left, right }: Held): number => Number(right) - Number(left);

/** One game. All places are in pixels of the window. */
export type Play = {
	/** Drawn in squares of this many pixels; without it as sharp as the screen, up to a limit. */
	readonly pixel?: number | ((height: number) => number);
	move?(to: Pointer, from: Pointer): void;
	/** A click, and the outline of what it is on. */
	press?(x: number, y: number, on: Box): void;
	/** The button is let go. */
	release?(): void;
	/** Gives up what is being done with the mouse. Says whether there was anything; if so, Escape did only this. */
	cancel?(): boolean;
	/** A key goes down or up. A game that has this is told in the hint which keys there are. */
	key?(key: Key, isDown: boolean): void;
	step(seconds: number, stage: Stage): void;
	draw(pen: Pen, stage: Stage): void;
	end?(): void;
};

/** Reads from the page what lies under the game, which itself is in front of all of it. */
export function beneath<Read>(read: () => Read): Read {
	const cover = document.querySelector<HTMLElement>("[data-wizards-play]");
	if (cover === null) return read();
	cover.style.pointerEvents = "none";
	try {
		return read();
	} finally {
		cover.style.pointerEvents = "auto";
	}
}

export const chance = (from: number, to: number) => from + Math.random() * (to - from);

/** Keeps those of `all` for which `keep` holds, in place. */
export function sift<One>(all: One[], keep: (one: One) => boolean): void {
	let kept = 0;
	for (const one of all) if (keep(one)) all[kept++] = one;
	all.length = kept;
}
