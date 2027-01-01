// The seasons on the message field: which one it gets with which background, and that they can be turned off.

import assert from "node:assert/strict";
import { after, it } from "node:test";
import { DESKTOP } from "@earendil-works/pi-roam/v1/testing";
import { isNewYearTime, OWN_SCENES, offeredScenes, SHIPPED } from "../plugins/backgrounds/backgrounds.ts";
import { MessageField } from "../plugins/backgrounds/preference.ts";
import { DRESS_OF } from "../plugins/backgrounds/seasons/match.ts";
import { yearOf } from "../plugins/backgrounds/seasons/newyear.ts";
import { openWorld, type World } from "./world.ts";

let world: World | undefined;
after(() => world?.close());

it("fits the background, and is on until a person turns it off", () => {
	assert.equal(MessageField.default, true);
	assert.equal(DRESS_OF[SHIPPED.mountains.scene], "snow");
	assert.equal(DRESS_OF[SHIPPED.newyear.scene], "newyear");
	assert.equal(DRESS_OF[SHIPPED.arcade.scene], undefined, "nothing fits space");
	assert.deepEqual([yearOf(new Date(2026, 11, 31)), yearOf(new Date(2027, 0, 1))], [2027, 2027]);
});

it("has New Year from a week before it to a week after", () => {
	const days: [number, number][] = [
		[11, 24],
		[11, 25],
		[11, 31],
		[0, 1],
		[0, 7],
		[0, 8],
		[6, 1],
	];
	const is = days.map(([month, day]) => isNewYearTime(new Date(2026, month, day)));
	assert.deepEqual(is, [false, true, true, true, true, false, false]);
	assert.ok(!offeredScenes(new Date(2026, 6, 1)).includes("newyear"));
	assert.ok(offeredScenes(new Date(2026, 11, 28)).includes("newyear"));
	assert.ok(!OWN_SCENES.includes("newyear"), "nor in one of a person's own, which would stay all year");
});

it("is on every message field with a background it fits, lets clicks through, and goes without a trace", async () => {
	world = await openWorld(DESKTOP);
	const { page } = world;
	const js = <T>(code: string) => page.browser.evaluate<T>(code);
	const once = async (what: string, code: string) => {
		for (const end = Date.now() + 20_000; !(await js(code)); await new Promise((done) => setTimeout(done, 100)))
			if (Date.now() > end) throw new Error(`never: ${what}`);
	};
	await page.open(`${world.path()}?modal=pi.chrome.me/wizards-backgrounds`);
	const pick = (background: string) =>
		once(
			`${background} picked`,
			`(() => {
				const input = document.querySelector('[data-preference-choice="wizards.themes.background"] input[value="${background}"]');
				if (input && !input.checked) input.click();
				return input?.checked === true;
			})()`,
		);
	const turn = (isOn: boolean) =>
		once(
			`turned ${isOn}`,
			`(() => {
				const button = document.querySelector('[data-preference-choice="wizards.themes.message-field"] [role=switch]');
				const is = button?.getAttribute("aria-checked") === "${isOn}";
				if (!is) button?.click();
				return is;
			})()`,
		);
	const add = (id: string) =>
		js(`(() => {
			const field = document.createElement("div");
			field.id = "${id}";
			field.dataset.composerField = "";
			field.style.cssText = "position:fixed;left:200px;top:300px;width:500px;height:80px;border:1px solid;border-radius:8px";
			document.body.append(field);
		})()`);
	const seasons = `[...document.querySelectorAll("canvas[data-wizards-season]")].map((one) => one.parentElement.id + one.dataset.wizardsSeason).join()`;
	await add("a");
	const choice = `document.querySelector('[data-preference-choice="wizards.themes.message-field"]')`;
	await pick("off");
	await once("no switch without a background", `${choice} === null`);
	assert.equal(await js(seasons), "", "nothing without a background");
	for (const background of offeredScenes()) {
		const season = DRESS_OF[background];
		if (season === undefined) continue;
		await pick(background);
		await once(season, `${seasons} === "a${season}"`);
		await once(
			`${season} is drawn`,
			`(() => {
				const at = document.querySelector("canvas[data-wizards-season]");
				return at.getContext("2d").getImageData(0, 0, at.width, at.height).data.some((one) => one > 0);
			})()`,
		);
	}
	await pick("arcade");
	await once("nothing fits space, and no switch", `${seasons} === "" && ${choice} === null`);
	await pick("mountains");
	await add("b");
	await once("a field that comes later", `${seasons} === "asnow,bsnow"`);
	assert.equal(
		await js(`getComputedStyle(document.querySelector("canvas[data-wizards-season]")).pointerEvents`),
		"none",
	);
	await js(`document.querySelector("#b").remove()`);
	await turn(false);
	await once("none of it left", `${seasons} === ""`);
	assert.equal(await js(`document.querySelector("#a").style.isolation`), "");
});
