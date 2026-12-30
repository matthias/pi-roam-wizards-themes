// The seasons on the message field: which one it gets, and that they are only there for who asked.

import assert from "node:assert/strict";
import { after, it } from "node:test";
import { readPreferenceValue } from "@earendil-works/pi-roam/v1/preferences";
import { DESKTOP } from "@earendil-works/pi-roam/v1/testing";
import { SHIPPED } from "../plugins/themes/backgrounds.ts";
import { MessageField } from "../plugins/themes/preference.ts";
import { SEASONS, seasonAt, seasonOf } from "../plugins/themes/seasons/match.ts";
import { openWorld, type World } from "./world.ts";

let world: World | undefined;
after(() => world?.close());

it("fits the background, else the season of the year", () => {
	assert.equal(MessageField.default, "none");
	assert.equal(readPreferenceValue(MessageField, { version: MessageField.version, value: "hail" }), "none");
	assert.equal(seasonOf("none", SHIPPED.mountains), undefined);
	assert.equal(seasonOf("leaves", SHIPPED.mountains), "leaves");
	assert.equal(seasonOf("match", SHIPPED.mountains), "snow");
	assert.equal(seasonOf("match", SHIPPED.reef), "water");
	assert.equal(seasonOf("match", SHIPPED.sky), "flowers");
	assert.equal(seasonOf("match", SHIPPED.road), "leaves");
	const months = Array.from({ length: 12 }, (_, month) => new Date(2026, month, 15));
	const inVienna = months.map((date) => seasonAt(48.2, date)[0]).join("");
	assert.equal(inVienna, "ssfffwwwllls");
	assert.equal(
		months.map((date) => seasonAt(-33.9, date)[0]).join(""),
		"wwlllsssfffw",
		"the other way round in Sydney",
	);
	assert.equal(seasonAt(1.3, months[0]!), "water", "no snow in Singapore");
	const sydney = { ...SHIPPED.city, city: { place: "sydney", hour: -1 } };
	assert.ok(SEASONS.includes(seasonOf("match", sydney)!));
});

it("is on every message field once it is picked, lets clicks through, and goes without a trace", async () => {
	world = await openWorld(DESKTOP);
	const { page } = world;
	const js = <T>(code: string) => page.browser.evaluate<T>(code);
	const once = async (what: string, code: string) => {
		for (const end = Date.now() + 20_000; !(await js(code)); await new Promise((done) => setTimeout(done, 100)))
			if (Date.now() > end) throw new Error(`never: ${what}`);
	};
	await page.open(`${world.path()}?modal=pi.chrome.me/wizards-themes`);
	const pick = (value: string) =>
		once(
			`${value} picked`,
			`(() => {
				const input = document.querySelector('[data-preference-choice="wizards.themes.message-field"] input[value="${value}"]');
				if (input && !input.checked) input.click();
				return input?.checked === true;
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
	await pick("none");
	assert.equal(await js(seasons), "", "nothing until it is asked for");
	for (const season of SEASONS) {
		await pick(season);
		await once(season, `${seasons} === "a${season}"`);
		await once(
			`${season} is drawn`,
			`(() => {
				const at = document.querySelector("canvas[data-wizards-season]");
				return at.getContext("2d").getImageData(0, 0, at.width, at.height).data.some((one) => one > 0);
			})()`,
		);
	}
	await add("b");
	await once("a field that comes later", `${seasons} === "aleaves,bleaves"`);
	assert.equal(
		await js(`getComputedStyle(document.querySelector("canvas[data-wizards-season]")).pointerEvents`),
		"none",
	);
	await js(`document.querySelector("#b").remove()`);
	await pick("none");
	await once("none of it left", `${seasons} === ""`);
	assert.equal(await js(`document.querySelector("#a").style.isolation`), "");
});
