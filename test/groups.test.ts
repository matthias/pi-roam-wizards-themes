// The headings in the sidebar: a click folds what is below one, it stays folded, and one switch takes all of them away.

import assert from "node:assert/strict";
import { after, it } from "node:test";
import { DESKTOP } from "@earendil-works/pi-roam/v1/testing";
import { openWorld, type World } from "./world.ts";

let world: World | undefined;
after(() => world?.close());

it("folds the projects, also at the next visit, but not among the icons of a collapsed sidebar", async () => {
	world = await openWorld({ ...DESKTOP, width: 1400 });
	const { page } = world;
	const js = <T>(code: string) => page.browser.evaluate<T>(code);
	const once = async (what: string, code: string) => {
		for (const end = Date.now() + 15_000; !(await js(code)); await new Promise((done) => setTimeout(done, 80)))
			if (Date.now() > end) throw new Error(`never: ${what}`);
	};
	const height = (what: string) => `(document.querySelector('${what}')?.getBoundingClientRect().height ?? 0)`;
	const PLACES = height('[data-coding-section="pi.coding.places"]');
	const ARCHIVE = height('[data-coding-section="pi.coding.archive-section"]');
	const heading = (group: string) => height(`[data-wizards-group="${group}"]`);

	await page.open(world.path());
	await once("the projects under their heading", `${heading("projects")} > 0 && ${PLACES} > 0`);
	assert.equal(await js(heading("pinned")), 0, "no heading without pins");
	assert.equal(await js(heading("more")), 0, "no heading over the archive alone");
	await js(`document.querySelector('[data-wizards-group="projects"]').click()`);
	await once("the projects folded", `${PLACES} === 0`);
	assert.ok(await js(`${ARCHIVE} > 0`), "only its own group is folded");

	await page.open(`${world.path()}?modal=pi.chrome.me/wizards-themes`);
	await once("folded at the next visit", `${heading("projects")} > 0 && ${PLACES} === 0`);
	await once(
		"the rounded style",
		`(() => { const one = document.querySelector('[data-preference-choice="wizards.themes.style"] input[value="rounded"]'); if (one && !one.checked) one.click(); return one?.checked === true; })()`,
	);
	await js(`document.querySelector("[data-coding-rail-collapse]").click()`);
	await once("all icons of a collapsed sidebar", `${PLACES} > 0 && ${heading("projects")} === 0`);
	await js(`document.querySelector("[data-coding-rail-collapse]").click()`);
	await once("folded again", `${PLACES} === 0`);

	await page.open(`${world.path()}?modal=pi.chrome.me/wizards-sidebar`);
	await once(
		"turned off",
		`(() => { const turn = document.querySelector('[data-preference-choice="wizards.themes.sidebar-groups"] [role=switch]'); if (turn?.getAttribute("aria-checked") === "true") turn.click(); return turn?.getAttribute("aria-checked") === "false"; })()`,
	);
	await once("no headings, nothing folded", `${heading("projects")} === 0 && ${PLACES} > 0`);
});

it("has a menu of its own with what the sidebar shows", async () => {
	const { page } = world!;
	const js = <T>(code: string) => page.browser.evaluate<T>(code);
	const once = async (what: string, code: string) => {
		for (const end = Date.now() + 15_000; !(await js(code)); await new Promise((done) => setTimeout(done, 80)))
			if (Date.now() > end) throw new Error(`never: ${what}`);
	};
	const side = `document.querySelector("aside[data-coding-sidebar]")`;
	const row = (piece: string) => `document.querySelector('[data-wizards-bar-menu] [data-wizards-pick="${piece}"]')`;
	const shown = (group: string) =>
		`document.querySelector('[data-wizards-group="${group}"]')?.checkVisibility() === true`;
	await page.open(world!.path());
	await once(
		"the menu",
		`(${row("groups")} ?? (${side}?.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 20, clientY: 500 })), null)) !== null`,
	);
	assert.equal(await js(`document.querySelectorAll("[data-wizards-bar-menu]").length`), 1, "not one of Themes too");
	assert.equal(await js(`${row("groups")}.ariaChecked`), "false");
	await js(`${row("groups")}.click()`);
	await once("the headings", shown("projects"));
	await js(`${row("person")}.click()`);
	await once("no person", `document.querySelector("[data-wizards-person]") === null`);
	await js(`${row("things")}.click()`);
	const things = (value: string) => `document.querySelector('[data-wizards-flyout=things] input[value="${value}"]')`;
	await once("the things", `${things("content")}?.checked === true`);
	// Pi Roam's button goes through them one by one, so this is two presses.
	await js(`${things("none")}.click()`);
	await once("no things", `${side}.querySelector("[data-coding-things-switch=none]") !== null`);
	await js(`${row("sidebar")}.click()`);
	await once("the settings", `location.search.includes("modal=pi.chrome.me/wizards-sidebar")`);
	await page.open(world!.path());
	await once(
		"the menu again",
		`(${row("collapse")} ?? (${side}?.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 20, clientY: 500 })), null)) !== null`,
	);
	await js(`${row("collapse")}.click()`);
	await once("a narrow sidebar", `${side}.hasAttribute("data-collapsed") && ${row("collapse")} === null`);
});

it("has groups of one's own, which a place can go into, and pins what isn't a chat", async () => {
	const { page } = world!;
	const js = <T>(code: string) => page.browser.evaluate<T>(code);
	const once = async (what: string, code: string) => {
		for (const end = Date.now() + 15_000; !(await js(code)); await new Promise((done) => setTimeout(done, 80)))
			if (Date.now() > end) throw new Error(`never: ${what}`);
	};
	const pick = (piece: string) => `document.querySelector('[data-wizards-pick="${piece}"]')`;
	const press = (what: string, target: string) => once(what, `(${target}?.click(), ${target} !== null)`);
	const row = `[data-coding-item-of="level"], [data-coding-item]:has([data-coding-row-name])`;
	const menuOf = (within: string) =>
		`document.querySelector('${within}')?.querySelector('${row}')?.querySelector("a")?.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 60, clientY: 200 }))`;
	const item = (title: string) =>
		`[...document.querySelectorAll("[role=menuitem]")].find((one) => one.textContent.trim() === "${title}")`;

	await page.open(world!.path());
	await once("the sidebar", `document.querySelector("aside[data-coding-sidebar]") !== null`);
	if (await js(`document.querySelector("aside[data-coding-sidebar]").hasAttribute("data-collapsed")`))
		await js(`document.querySelector("[data-coding-rail-collapse]").click()`);
	// Folded by the first test.
	await js(`document.querySelector('[data-wizards-group="projects"][aria-expanded="false"]')?.click()`);
	const heading = (own: string) => `document.querySelector('${own} [data-wizards-heading-button=arrange]')`;
	await press("the menu of the projects", heading(`h3:has([data-wizards-group="projects"])`));
	await press("a new group", pick("new-group"));
	await once("its name asked for", `document.activeElement?.matches("[data-wizards-own] input")`);
	await js(
		`(() => { const field = document.activeElement; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(field, "Customers"); field.blur(); })()`,
	);
	await once(
		"its name",
		`document.querySelector("[data-wizards-own] [data-wizards-group]")?.textContent === "Customers"`,
	);

	await press("what can be added", `document.querySelector("[data-wizards-own] [data-wizards-heading-button=add]")`);
	await press("what is there", pick("existing"));
	const studio = `document.querySelector("[data-wizards-flyout=existing] [role=menuitemcheckbox]")`;
	await press("the place", studio);
	const inOwn = `document.querySelector("[data-wizards-own-rows] [data-coding-item]") !== null`;
	const inRest = `document.querySelector("[data-wizards-rest] [data-coding-item]") !== null`;
	await once("the place in the group, and only there", `${inOwn} && !(${inRest})`);

	await page.open(world!.path());
	await once("still there at the next visit", inOwn);
	await js(menuOf("[data-wizards-own-rows]"));
	await once("its menu", `${item("Pin")} !== undefined`);
	await js(`${item("Pin")}.click()`);
	await once("pinned", `document.querySelector("[data-wizards-pins] [data-coding-item]") !== null && !(${inOwn})`);

	await press("the menu of the group", heading("[data-wizards-own]"));
	await press("no group", pick("remove"));
	await once("no group any more", `document.querySelector("[data-wizards-own]") === null`);
	await js(menuOf("[data-wizards-pins]"));
	await once("its menu again", `${item("Unpin")} !== undefined`);
	await js(`${item("Unpin")}.click()`);
	await once(
		"all as in Pi Roam",
		`document.querySelector("[data-wizards-pins], [data-wizards-rest]") === null && document.querySelector('[data-coding-section="pi.coding.places"]').checkVisibility()`,
	);
});
