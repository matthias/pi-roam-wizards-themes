// A style sheet on every page from its first frame: a script in the page's head adopts it. The page does it again when that
// script is missing or another version's: Pi Roam loads a plugin into pages that are open already, and its service worker
// may answer with a page it kept.

type Dressed = { readonly version: number; readonly own: CSSStyleSheet; readonly undress: () => void };

/** Its own text is the head script, so it uses nothing from around it. Sheets are adopted after the page's own styles, so
 * they win over Pi Roam's; the page's rules allow no `<style>`. */
function dress(name: string, css: string, kept: string, version: number): Dressed {
	const sheet = new CSSStyleSheet();
	sheet.replaceSync(css);
	const own = new CSSStyleSheet();
	document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet, own];
	try {
		own.replaceSync(localStorage.getItem(kept) ?? "");
	} catch {
		// No storage here: it shows once the person's preferences are read.
	}
	const undress = () => {
		document.adoptedStyleSheets = document.adoptedStyleSheets.filter((one) => one !== sheet && one !== own);
	};
	const dressed = { version, own, undress };
	(window as unknown as Record<symbol, unknown>)[Symbol.for(name)] = dressed;
	return dressed;
}

/** `css` for everybody, and what the browser keeps under `name` for this person. `dressPage` answers the sheet of the latter. */
export function pageSheet(
	name: string,
	css: string,
): { readonly script: string; readonly dressPage: () => CSSStyleSheet } {
	const version = [...css].reduce((sum, one) => (sum * 31 + one.charCodeAt(0)) | 0, 7);
	return {
		script: `(${dress.toString()})(${[name, css, name, version].map((one) => JSON.stringify(one)).join(", ")});`,
		dressPage: () => {
			const found = (window as unknown as Record<symbol, Dressed | undefined>)[Symbol.for(name)];
			if (found?.version === version) return found.own;
			found?.undress();
			return dress(name, css, name, version).own;
		},
	};
}
