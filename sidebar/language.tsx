// The language of Pi Roam in the menu of the person: Pi Roam's own preference, which it keeps to itself, so it is
// declared here as there.

import { nul, plugin, str, Translations, union } from "@earendil-works/pi-roam/v1";
import { useMessages, useRegistry } from "@earendil-works/pi-roam/v1/web";
import { usePreference } from "@earendil-works/pi-roam/v1/web/preferences";
import { Choices } from "../kit/choices.tsx";
import { Opening } from "../kit/popup.tsx";
import { messages } from "./messages.ts";

const Language = plugin("pi.chrome").preference<string | null>("language", {
	version: 1,
	schema: union([str({ max: 35, pattern: "^[A-Za-z]{2,8}(-[A-Za-z0-9]{1,8})*$" }), nul()]),
	default: null,
});

/** In its own words. */
function nameOf(language: string): string {
	try {
		return new Intl.DisplayNames([language], { type: "language" }).of(language) ?? language;
	} catch {
		return language;
	}
}

export function LanguageRow() {
	const { t } = useMessages(messages);
	const [language] = usePreference(Language);
	const installed = useRegistry(Translations)?.locales ?? [];
	/** One whose translation is gone stays to be seen. */
	const languages = language === null || installed.includes(language) ? installed : [...installed, language];
	const label = (value: string | null) => (value === null ? t("browserLanguage") : nameOf(value));
	return (
		<Opening
			content={
				<Choices
					label={label}
					layout="list"
					options={[null, ...languages]}
					preference={Language}
					title={t("language")}
				/>
			}
			piece="language"
			title={t("language")}
			value={label(language)}
		/>
	);
}
