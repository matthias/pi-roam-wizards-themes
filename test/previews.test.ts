// A background that stands still, small or behind the page, is the finished picture and not only its plain colors.

import { after, it } from "node:test";
import { DESKTOP } from "@earendil-works/pi-roam/v1/testing";
import { offeredScenes } from "../plugins/backgrounds/backgrounds.ts";
import { openWorld, type World } from "./world.ts";

let world: World | undefined;
after(() => world?.close());

/** Whether its rows are more than one color each: the plain colors only change from top to bottom. */
const PICTURED = `(canvas) => {
	const SIDE = 32;
	const small = Object.assign(document.createElement("canvas"), { width: SIDE, height: SIDE });
	const pen = small.getContext("2d");
	pen.drawImage(canvas, 0, 0, SIDE, SIDE);
	const { data } = pen.getImageData(0, 0, SIDE, SIDE);
	let spread = 0;
	for (let y = 0; y < SIDE; y++) {
		const row = Array.from({ length: SIDE }, (_, x) => data[(y * SIDE + x) * 4] + data[(y * SIDE + x) * 4 + 1]);
		spread += Math.max(...row) - Math.min(...row);
	}
	return spread / SIDE > 6;
}`;
/** The names of the previews that are only plain colors, or not there. */
const plain = (root: string) => `(() => {
	const isPictured = ${PICTURED};
	return ${JSON.stringify(offeredScenes())}.filter((name) => {
		const canvas = document.querySelector('${root} input[value="' + name + '"]')?.closest("label")?.querySelector("canvas");
		return !canvas?.width || !isPictured(canvas);
	}).join();
})()`;

it("shows every background as a finished picture, small and behind the page", async () => {
	world = await openWorld(DESKTOP);
	const { page } = world;
	const js = <T>(code: string) => page.browser.evaluate<T>(code);
	const once = async (what: string, code: string, found?: string) => {
		for (const end = Date.now() + 20_000; !(await js(code)); await new Promise((done) => setTimeout(done, 100)))
			if (Date.now() > end) throw new Error(`never: ${what} ${found === undefined ? "" : await js(found)}`);
	};
	const pictured = (where: string, root: string) =>
		once(`pictures in ${where}, still plain:`, `${plain(root)} === ""`, plain(root));
	const press = (mark: string) => once(mark, `(document.querySelector("[${mark}]")?.click(), true)`);
	const settings = `${world.path()}?modal=pi.chrome.me/wizards-backgrounds`;
	const cards = '[data-preference-choice="wizards.themes.background"]';

	await page.open(settings);
	await pictured("the settings", cards);
	await page.open(settings);
	await pictured("the settings after a reload", cards);

	// One of a person's own that stands still: nothing but its last part draws it again.
	await press("data-background-make");
	await once("the form", `document.querySelector("[data-background-maker]") !== null`);
	await js(`document.querySelector('[data-background-maker] input[value="mountains"]').click()`);
	await js(`(() => {
		const input = document.querySelector('[data-background-maker] [data-slider="speed"]');
		Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, "0");
		input.dispatchEvent(new Event("input", { bubbles: true }));
	})()`);
	const draft = `document.querySelector("[data-background-maker] canvas")`;
	await once("the finished draft", `${draft}?.width > 0 && (${PICTURED})(${draft})`);
	await press("data-background-save");
	await once("it behind the page", `document.querySelector('[data-wizards-scene="mountains"]') !== null`);
	await page.open(world.path());
	const scene = `document.querySelector('[data-wizards-scene="mountains"]')`;
	await once("the finished page", `${scene} !== null && ${scene}.width > 0 && (${PICTURED})(${scene})`);

	await page.browser.call("Input.dispatchMouseEvent", {
		type: "mousePressed",
		x: 60,
		y: 440,
		button: "right",
		clickCount: 1,
	});
	await once("the menu", `document.querySelector("[data-wizards-pick=themes]") !== null`);
	await press("data-wizards-pick=themes");
	await once("the themes", `document.querySelector("[data-wizards-pick=background]") !== null`);
	await press("data-wizards-pick=background");
	await pictured("the menu", "body");
});
