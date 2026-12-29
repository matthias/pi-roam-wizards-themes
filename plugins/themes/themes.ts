// The themes: what each looks like, written as a wizards theme writes its
// `colors`. Every other color of the page is worked out from these three (`tokens.ts`).

export type Colors = {
	/** Buttons, links and marks. */
	readonly accent: string;
	/** The ground the pages stand on. */
	readonly background: string;
	readonly text: string;
};

/** Either a light and a dark page in a tint, or one `ground`: a page in the color itself, whose dark is worked out from
 * it (`deepOf` in `tokens.ts`). */
export type Theme =
	| {
			readonly light: Colors;
			readonly dark: Colors;
			/** Outlines where other themes fill. */
			readonly isOutlined?: boolean;
			readonly ground?: undefined;
	  }
	| { readonly ground: Colors };

export const THEMES = {
	contrast: {
		light: { accent: "#000000", background: "#ffffff", text: "#000000" },
		dark: { accent: "#ffffff", background: "#000000", text: "#ffffff" },
		isOutlined: true,
	},
	cobalt: {
		ground: { accent: "#fd6d3b", background: "#102f7f", text: "#f1f5fe" },
	},
	violet: {
		ground: { accent: "#fcb52c", background: "#3d0e82", text: "#f5f4ff" },
	},
	berry: {
		ground: { accent: "#38deda", background: "#710045", text: "#fef1f6" },
	},
	petrol: {
		ground: { accent: "#ff8162", background: "#014551", text: "#eaf8fb" },
	},
	brick: {
		ground: { accent: "#a2cfff", background: "#781c00", text: "#fff2ee" },
	},
	forest: {
		light: { accent: "#2f5d50", background: "#eff2ec", text: "#18211d" },
		dark: { accent: "#6fd0bb", background: "#101a16", text: "#e6f0ea" },
	},
	ocean: {
		light: { accent: "#1668a8", background: "#eef5fa", text: "#12202b" },
		dark: { accent: "#5bb4f0", background: "#0c1824", text: "#e4eff8" },
	},
} as const satisfies Readonly<Record<string, Theme>>;

export type ThemeName = keyof typeof THEMES;
