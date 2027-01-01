// The parts of a release as the one plugin they are there (scripts/joined.ts). Pi Roam takes one contribution per plugin
// to each of its lists, so what the parts add to the same list is added together.

import { defineFacet } from "@earendil-works/pi-roam/v1";

type Setup = Parameters<typeof defineFacet>[0];
type Self = Parameters<Setup>[1];

export function together(parts: readonly { readonly setup: Setup }[]) {
	return defineFacet((host, self) => {
		const added = new Map<string, { values: unknown[]; give: (all: unknown) => void }>();
		const gathering: Self = {
			contribute: (registry, value) => {
				const list = added.get(registry.name);
				if (list) list.values.push(value);
				// All of it is what every part gave, so it is what the list takes.
				else
					added.set(registry.name, {
						values: [value],
						give: (all) => self.contribute(registry, all as typeof value),
					});
			},
		};
		for (const part of parts) part.setup(host, gathering);
		// Only now: a part may still add to a list that it has given already.
		for (const [name, { values, give }] of added) give(joined(name, values));
	});
}

function joined(name: string, values: readonly unknown[]): unknown {
	if (values.length === 1) return values[0];
	if (values.every((value) => Array.isArray(value))) return values.flat();
	if (values.every(isAlwaysScript)) return { source: values.map(({ source }) => source).join("\n;"), when: "always" };
	throw new Error(`Two parts add to ${name}, and nothing here says how to join them`);
}

function isAlwaysScript(value: unknown): value is { source: string; when: "always" } {
	return (
		typeof value === "object" && value !== null && "source" in value && "when" in value && value.when === "always"
	);
}
