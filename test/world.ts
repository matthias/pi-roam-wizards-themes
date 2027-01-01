// A Pi with the plugins and two pages in a place, open in a browser.

import { cpSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { BACKGROUND_CONTEXT as context, type ThingId, type WorkspaceId } from "@earendil-works/pi-roam/v1";
import {
	type OpenedPage,
	openPage,
	owner,
	Place,
	TEST_PLACES,
	targetPath,
	thingsStore,
	type Viewport,
} from "@earendil-works/pi-roam/v1/testing";
import { joinPlugins } from "../scripts/joined.ts";
import { PageKind } from "./page/contract.ts";

const HERE = fileURLToPath(new URL("./", import.meta.url));

export const PLUGINS = ["themes", "sidebar", "avatar", "backgrounds"] as const;
export type PluginName = (typeof PLUGINS)[number];

/** A plugin's folder alone, as people get it: nothing from the repository around it can be reached. */
export function alone(plugin: PluginName, name = `installed-${process.pid}`): string {
	const to = `${HERE}../.data/${name}/${plugin}`;
	rmSync(to, { recursive: true, force: true });
	cpSync(`${HERE}../plugins/${plugin}`, to, { recursive: true, dereference: true });
	return to;
}

/** All of them as one plugin, as a release has them. */
export function joined(name = `installed-${process.pid}`): string {
	const to = `${HERE}../.data/${name}/joined`;
	rmSync(to, { recursive: true, force: true });
	joinPlugins(to);
	return to;
}

export type World = {
	readonly page: OpenedPage;
	/** The path of a page. */
	path(): string;
	close(): Promise<void>;
};

export async function openWorld(viewport: Viewport, installed: readonly PluginName[] = PLUGINS): Promise<World> {
	let path = "";
	const page = await openPage(
		{
			plugins: [
				...(installed.length === PLUGINS.length ? [joined()] : installed.map((plugin) => alone(plugin))),
				`${HERE}page`,
				TEST_PLACES,
			],
			viewport,
			colorScheme: "light",
			as: async (server, ctx) => {
				const person = await owner(server, ctx);
				const by = { kind: "person", person: person.person } as const;
				const store = await thingsStore(server.host, ctx);
				const input = { kind: Place.name, workspace: store.pi, name: "Studio", input: {}, by };
				const workspace: WorkspaceId = await store.makeWorkspace(input, ctx);
				const make = (name: string): Promise<ThingId> =>
					store.make({ kind: PageKind.name, workspace, name, input: {}, by }, ctx);
				const thing = await make("First page");
				await make("Second page");
				path = targetPath([store.pi, workspace], { kind: "thing", workspace, thing });
				return person;
			},
		},
		context,
	);
	return { page, path: () => path, close: () => page.close(context) };
}
