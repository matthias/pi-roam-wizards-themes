# Themes for Pi Roam

Colors, fonts and moving backgrounds for all of Pi. Everyone picks their own in the settings, under Themes, or with a right click on the sidebar.

It needs [Pi Roam](https://pi.dev/roam) 1.11 or newer.

## Install

Press Cmd+K, type "plugins" and open the Plugins page. Choose **Add plugin**, paste this, press **Look up**, then **Install**:

```text
git:github.com/matthias/pi-roam-wizards-themes
```

Or in a terminal:

```bash
pi-roam plugin install git:github.com/matthias/pi-roam-wizards-themes
```

Both need git and no npm, so they work in the Mac app too. On a Mac without Apple's Command Line Tools, run `xcode-select --install` in Terminal first. **Check for updates** on the Plugins page finds new versions.

What it does, and how to come from an older version: [plugins/themes](plugins/themes).

## Working on it

`main` has the source and the tests. `plugin`, the default branch, has the released plugin alone. It needs Node 26.15.1 or newer, and Chrome for the tests.

```bash
git clone --branch main https://github.com/matthias/pi-roam-wizards-themes.git
```

```bash
npm ci
npm run check
npm test
```

To try it, add the folder `plugins/themes` as a plugin in a Pi of your own.

How changes get into the changelog, and how a release is made: [RELEASING.md](RELEASING.md).

## License

[MIT](LICENSE). Fonts in `plugins/themes`: SIL Open Font License 1.1, each with its license in `plugins/themes/fonts`. Icons in `plugins/themes/icons.tsx`: [Lucide](https://lucide.dev), ISC and MIT, see `plugins/themes/icons-LICENSE.txt`.
