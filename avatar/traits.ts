// What a person can choose for their avatar, and how it is saved. The figure is drawn from it alone.

import { obj, oneOf } from "@earendil-works/pi-roam/v1";

const HAIR_COLORS = ["black", "brown", "chestnut", "blond", "red", "grey", "white", "blue", "pink"] as const;
const GARMENTS = [
	"white",
	"black",
	"grey",
	"navy",
	"blue",
	"teal",
	"green",
	"olive",
	"yellow",
	"orange",
	"red",
	"pink",
	"purple",
	"brown",
	"beige",
] as const;

/** Every trait with its options, in the order they are offered. */
export const TRAITS = {
	skin: ["light", "fair", "medium", "tan", "brown", "dark"],
	hair: [
		"bald",
		"buzz",
		"short",
		"side",
		"quiff",
		"curtains",
		"spiky",
		"mohawk",
		"curly",
		"afro",
		"bob",
		"long",
		"ponytail",
		"bun",
		"pigtails",
	],
	beard: ["none", "stubble", "moustache", "goatee", "full"],
	glasses: ["none", "round", "square", "shades"],
	top: ["tank", "tee", "sweater", "stripes", "shirt", "hoodie", "jacket"],
	bottom: ["trousers", "wide", "shorts", "skirt", "longskirt"],
	shoes: ["sneakers", "boots", "flats"],
	hat: ["none", "cap", "beanie", "brim"],
	accessory: ["none", "scarf", "tie", "headphones", "backpack", "earrings"],
} as const;

type Option<Trait extends keyof typeof TRAITS> = (typeof TRAITS)[Trait][number];
export type HairColor = (typeof HAIR_COLORS)[number];
export type Garment = (typeof GARMENTS)[number];
type Worn<Trait extends keyof typeof TRAITS> = { readonly style: Option<Trait>; readonly color: Garment };

export type Avatar = {
	readonly skin: Option<"skin">;
	readonly hair: { readonly style: Option<"hair">; readonly color: HairColor };
	readonly glasses: Option<"glasses">;
	readonly beard: Option<"beard">;
	readonly hat: Worn<"hat">;
	readonly top: Worn<"top">;
	readonly bottom: Worn<"bottom">;
	readonly shoes: Worn<"shoes">;
	readonly accessory: Worn<"accessory">;
};

const worn = <Trait extends keyof typeof TRAITS>(trait: Trait) =>
	obj({ style: oneOf<Option<Trait>[]>(...(TRAITS[trait] as readonly Option<Trait>[])), color: oneOf(...GARMENTS) });

export const AvatarSchema = obj({
	skin: oneOf(...TRAITS.skin),
	hair: obj({ style: oneOf(...TRAITS.hair), color: oneOf(...HAIR_COLORS) }),
	glasses: oneOf(...TRAITS.glasses),
	beard: oneOf(...TRAITS.beard),
	hat: worn("hat"),
	top: worn("top"),
	bottom: worn("bottom"),
	shoes: worn("shoes"),
	accessory: worn("accessory"),
});

/** The figure a person has before they made their own. */
export const FIRST: Avatar = {
	skin: "medium",
	hair: { style: "short", color: "brown" },
	glasses: "none",
	beard: "none",
	hat: { style: "none", color: "grey" },
	top: { style: "tee", color: "orange" },
	bottom: { style: "trousers", color: "navy" },
	shoes: { style: "sneakers", color: "white" },
	accessory: { style: "none", color: "red" },
};
