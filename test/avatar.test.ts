// The avatar: every option is drawn, and it is in the sidebar until a person hides it.

import assert from "node:assert/strict";
import { after, it } from "node:test";
import { DESKTOP } from "@earendil-works/pi-roam/v1/testing";
import { buildFigure } from "../plugins/avatar/figure.ts";
import { renderStack, type View } from "../plugins/avatar/stack.ts";
import { type Avatar, FIRST, TRAITS } from "../plugins/avatar/traits.ts";
import { openWorld, type World } from "./world.ts";

let world: World | undefined;
after(() => world?.close());

it("draws every option of every trait differently", () => {
	const drawn = (avatar: Avatar, view: View) =>
		Buffer.from(renderStack(buildFigure(avatar), { angle: -0.5, scale: 2, view }).data).toString("base64");
	for (const [trait, options] of Object.entries(TRAITS)) {
		const seen = options.map((option) => {
			const was = FIRST[trait as keyof Avatar];
			const avatar = { ...FIRST, [trait]: typeof was === "string" ? option : { ...was, style: option } } as Avatar;
			return drawn(avatar, "body");
		});
		assert.equal(new Set(seen).size, options.length, trait);
	}
});

it("is at the top of the sidebar with a menu, can be changed, and goes when it is hidden", async () => {
	world = await openWorld({ ...DESKTOP, width: 1400 });
	const { page } = world;
	const js = <T>(code: string) => page.browser.evaluate<T>(code);
	const once = async (what: string, code: string) => {
		for (const end = Date.now() + 15_000; !(await js(code)); await new Promise((done) => setTimeout(done, 80)))
			if (Date.now() > end) throw new Error(`never: ${what}`);
	};
	const SPOT = "aside[data-coding-sidebar] > [data-wizards-person]";
	const ACCOUNT = `(document.querySelector("header [data-account]")?.offsetWidth ?? 0)`;
	const picture = () => js<string>(`document.querySelector("${SPOT} canvas").toDataURL()`);
	await page.open(world.path());
	await once("the avatar", `document.querySelector("${SPOT} canvas") !== null`);
	assert.equal(await js(ACCOUNT), 0, "one way to the settings is enough");
	const first = await picture();
	const middle = (what: string) =>
		js<number>(
			`(() => { const { y, height } = document.querySelector("${what}").getBoundingClientRect(); return y + height / 2; })()`,
		);
	const row = await middle(`${SPOT} canvas`);
	for (const button of ["[data-coding-new-more]", "[data-coding-rail-actions] [data-command-menu-button]"])
		assert.ok(Math.abs((await middle(button)) - row) < 1, `${button} is in its row`);
	await js(`document.querySelector("[data-coding-new-more]").click()`);
	await once("Pi Roam's menu of what is new", `document.querySelector("[data-coding-new-menu]") !== null`);
	await js(`document.querySelector("${SPOT} button").click()`);
	await once("its menu", `document.querySelector("[data-wizards-person-menu] [data-wizards-pick=avatar]") !== null`);
	await js(`document.querySelector("[data-wizards-person-menu] [data-wizards-pick=themes]").click()`);
	await once(
		"the theme beside it",
		`document.querySelector("[data-wizards-flyout=themes] [data-wizards-pick=all]") !== null`,
	);
	await js(`document.querySelector("[data-wizards-flyout=themes] [data-wizards-pick=style]").click()`);
	await once("the styles beside that", `document.querySelector("[data-wizards-flyout=style] input") !== null`);
	await js(`document.querySelector('[data-wizards-flyout=style] input[value="pixel"]').click()`);
	await once("the pixel style", `document.documentElement.getAttribute("data-wizards-shape") === "pixel"`);
	assert.ok(await js(`document.querySelector("[data-wizards-person-menu]") !== null`), "all of it stays open");
	await js(`document.querySelector("[data-wizards-person-menu] [data-wizards-pick=avatar]").click()`);
	const EDITOR = "[data-wizards-avatar-section]";
	await once("the editor", `document.querySelector("${EDITOR} [role=slider]") !== null`);
	await js(`document.querySelector('${EDITOR} input[value="mohawk"]').click()`);
	await once("a mohawk", `document.querySelector("${SPOT} canvas").toDataURL() !== ${JSON.stringify(first)}`);
	const changed = await picture();
	await new Promise((done) => setTimeout(done, 1000));
	await page.open(`${world.path()}?modal=pi.chrome.me/profile`);
	await once(
		"the same after a reload",
		`document.querySelector("${SPOT} canvas")?.toDataURL() === ${JSON.stringify(changed)}`,
	);
	assert.ok(await js(`document.querySelector("${EDITOR}") === null`), "folded until someone wants it");
	await js(`document.querySelector("[data-wizards-avatar-fold]").click()`);
	await once("it unfolded", `document.querySelector("[data-wizards-avatar-any]") !== null`);
	await js(`document.querySelector("[data-wizards-avatar-any]").click()`);
	await once("someone else", `document.querySelector("${SPOT} canvas").toDataURL() !== ${JSON.stringify(changed)}`);
	await page.open(`${world.path()}?modal=pi.chrome.me/wizards-sidebar`);
	await once(
		"turned off",
		`(() => { const turn = document.querySelector('[data-preference-choice="wizards.themes.avatar-shown"] [role=switch]'); if (turn?.getAttribute("aria-checked") === "true") turn.click(); return turn?.getAttribute("aria-checked") === "false"; })()`,
	);
	await once("hidden", `document.querySelector("[data-wizards-person]") === null && ${ACCOUNT} > 0`);
});
