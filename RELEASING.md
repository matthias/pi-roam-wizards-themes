# Changelog and releases

## With every change

- What a person notices gets a line in `plugins/themes/CHANGELOG.md`, in the same commit, whichever part it is in: people get all of them as the one plugin Themes. Refactoring, tests and docs get none.
- It goes under `## [Unreleased]` at the top; add that heading if it is missing. Sections, in this order: **Breaking**, **New**, **Changed**, **Fixed**.
- One line per entry, in plain words: what is different for the person, not how it was done. After **Breaking**, say what to do.
- Released versions stay as they are.

Pi shows these files on its Plugins page, under **What's new**, after an update.

## When

A merge is not a release. `main` can be released at any time. Release when

- something new is complete,
- or a fix has to reach people now.

At most one release a day, unless the last one is broken. A broken release is followed by a new version, never replaced.

## Version

One version for `package.json` and every `plugin.json`. The other repositories have their own.

- **0.2.0** (minor): something new, or something breaking.
- **0.1.1** (patch): changes and fixes.

Settings of an older version stay valid. A value that is no longer there falls back to Pi's own look, with a test.

## Steps

Start from GitHub's `main`.

1. Read the notes. Below them are the commits that changed a plugin without an entry.

   ```bash
   npm run release
   ```

2. Set version and changelogs, as one commit on `release/v…`. It picks patch or minor from the entries.

   ```bash
   npm run release cut
   ```

   The first release in this repository needs `npm run release cut patch`: versions up to 0.1.3 have their tags in `pi-roam-wizards-apps`.

3. Push the branch, open a pull request with the commit's title, and squash-merge it once CI is green.

4. Tag it. This starts the release on GitHub: tests, the branch `plugin`, and the release notes.

   ```bash
   npm run release tag
   ```

5. Update it in a Pi and look at **What's new**.

`npm run release publish` stays unused: Themes isn't on npm.

## Where people get it

`git:github.com/matthias/pi-roam-wizards-themes` names no branch, so Pi follows GitHub's default branch. That is `plugin`: the released plugin, at the top and without a `package.json`, as Pi runs npm for any source that has one and the Mac app has none. Only a release writes to it, through `scripts/plugin-branch.sh`.

- One repository is one plugin for a Pi without npm. So a release joins the four folders in `plugins` into one, named Themes, with `scripts/joined.ts`. Several plugins in one repository need a `package.json`, and with that npm.
- `plugin` stays the default branch. With `main` as the default, everybody's next update would ask for npm.
- The README's pictures are on the branch `media`, so they aren't installed with the plugin.
- Pull requests go to `main`; GitHub suggests `plugin`, so pick it: `gh pr create --base main`.
- `git:github.com/matthias/pi-roam-wizards-themes@plugin` is the same.
