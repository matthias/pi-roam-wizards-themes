# For agents

- A change a person notices gets a line in the plugin's `CHANGELOG.md`, in the same commit. How: [RELEASING.md](RELEASING.md).
- Before a commit: `npm run check`, and the tests of what you changed.
- The plugin imports nothing from outside `plugins/themes` but what Pi Roam gives it. It is installed without npm.
- Its name and those of its settings (`wizards.themes.…`) stay, or people lose what they chose.
- Commit titles: `type(scope): what changed`, with `feat`, `fix`, `docs`, `refactor`, `test` or `chore`. No line that names an AI assistant.
- Commit with a GitHub noreply address. `git config core.hooksPath scripts/hooks` refuses to push any other.
- Work in a worktree and a branch of your own. `main` changes through pull requests.
- Pushing, tagging, publishing and making something public each need the maintainer's yes.
