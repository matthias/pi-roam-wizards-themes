// The bar an app draws around the page: dark with a theme on a dark ground, the person's own scheme with any other.

import assert from "node:assert/strict";
import { after, it } from "node:test";
import { DESKTOP } from "@earendil-works/pi-roam/v1/testing";
import { openWorld, type World } from "./world.ts";

let world: World | undefined;
after(() => world?.close());

/** An app that answers the page's hello as Pi Roam's own do, and keeps the scheme it was told last. */
const APP = `window.told = [];
window.webkit = { messageHandlers: { piHost: { postMessage: (message) => {
	const scheme = message.kind === "hello" ? message.appearance : message.kind === "appearance" ? message.preference : undefined;
	if (scheme) window.told.push(scheme);
	if (message.kind !== "hello") return;
	const values = { insets: { top: 0, right: 0, bottom: 0, left: 0 }, titlebarArea: { x: 80, y: 0, width: 900, height: 44 }, regions: [] };
	setTimeout(() => dispatchEvent(new CustomEvent("pi-host", { detail: { kind: "hello", version: 1, sequence: Date.now(), values, capabilities: [] } })), 20);
} } } };`;

it("keeps an app's bar dark with a theme on a dark ground", async () => {
	world = await openWorld(DESKTOP);
	const { page } = world;
	const js = <T>(code: string) => page.browser.evaluate<T>(code);
	const once = async (what: string, code: string) => {
		for (const end = Date.now() + 15_000; !(await js(code)); await new Promise((done) => setTimeout(done, 100)))
			if (Date.now() > end) throw new Error(`never: ${what}, told ${await js("JSON.stringify(window.told)")}`);
	};
	const pick = (look: string) =>
		once(
			look,
			`(() => { const one = document.querySelector('[data-preference-choice="wizards.themes.look"] input[value="${look}"]'); if (one && !one.checked) one.click(); return one?.checked === true; })()`,
		);
	const tone = `getComputedStyle(document.documentElement).getPropertyValue("--semantic-color-background-canvas")`;
	const isLast = (scheme: string) => `window.told.at(-1) === "${scheme}"`;

	await page.browser.call("Page.addScriptToEvaluateOnNewDocument", { source: APP });
	await page.open(`${world.path()}?modal=pi.chrome.me/wizards-themes`);
	await pick("pi");
	await once("the person's own scheme", isLast("system"));
	await pick("cobalt");
	await once("a dark bar", isLast("dark"));

	const before = await js<string>(tone);
	// The app's dark window makes the page believe it is night.
	await page.browser.colorScheme("dark");
	await new Promise((done) => setTimeout(done, 300));
	assert.equal(await js(tone), before, "the theme took its deeper tone for the dark bar");
	await page.browser.colorScheme("light");

	await page.open(`${world.path()}?modal=pi.chrome.me/wizards-themes`);
	await once("a dark bar at the next visit", isLast("dark"));
	await pick("pi");
	await once("the person's own scheme again", isLast("system"));
});
