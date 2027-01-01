# For agents

- A change a person notices gets a line in `plugins/themes/CHANGELOG.md`, whichever part it is in, in the same commit. How: [RELEASING.md](RELEASING.md).
- Before a commit: `npm run check`, and the tests of what you changed.
- A plugin imports nothing from outside its folder but what Pi Roam gives it. `kit` in it is a link to what the plugins share; people get a copy. They install without npm, so a release joins the four into one plugin (`scripts/joined.ts`, `kit/together.ts`); the tests run that one.
- The plugins don't need each other. Where they meet on the page: `kit/places.ts`. A page of settings is made of the rows in `kit/rows.tsx` and `kit/choices.tsx`, and shows a setting only where it changes something. What is in the sidebar belongs to `plugins/sidebar`.
- The names of the plugins and of their settings stay, also those that are called `wizards.themes.…` in another plugin, or people lose what they chose.
- Commit titles: `type(scope): what changed`, with `feat`, `fix`, `docs`, `refactor`, `test` or `chore`. No line that names an AI assistant.
- Commit with a GitHub noreply address. `git config core.hooksPath scripts/hooks` refuses to push any other.
- Work in a worktree and a branch of your own. `main` changes through pull requests.
- Pushing, tagging, publishing and making something public each need the maintainer's yes.
