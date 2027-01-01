# Themes for Pi Roam

Colors, styles and fonts for all of Pi, moving backgrounds, and order in the sidebar. Everyone picks their own in the settings, under Themes and Sidebar, or with a right click on the sidebar.

<img src="https://raw.githubusercontent.com/matthias/pi-roam-wizards-themes/media/top.webp" alt="A chat in Pi in the colors Petrol and the style Rounded: a plan for an online shop as a table, and a question about shipping">

More pictures: [plugins/themes](plugins/themes).

## Install

You need [Pi Roam](https://pi.dev/roam) 1.11 or newer, and git. No npm. On a Mac without git, macOS offers to install it, or you run `xcode-select --install` in Terminal.

If you use the wizards apps in version 0.1.3 or older, update them and restart Pi first.

### By hand

1. Press Cmd+K, type "plugins" and open the **Plugins** page.
2. Choose **Add plugin** and paste this:

   ```text
   git:github.com/matthias/pi-roam-wizards-themes
   ```

3. Press **Look up**, then **Install**.

Or in a terminal:

```bash
pi-roam plugin install git:github.com/matthias/pi-roam-wizards-themes
```

### By prompt

Copy this into a chat in Pi:

```text
Please install the plugin Themes in this Pi.

Source: git:github.com/matthias/pi-roam-wizards-themes

Use Pi's own tool for installing plugins, pi__control__plugins__install, with
exactly this source. Don't use shell commands, don't clone anything, and don't
change other plugins or settings.

If you don't have that tool, or aren't allowed to use it, stop and tell me so. Then
give me these steps: open the Plugins page, choose Add plugin, paste the source,
press Look up, then Install.

If Pi refuses or asks for something, such as a restart, tell me what it says and
wait for my answer.

When it is installed, tell me where to find it: in the settings under Themes, or
with a right click on an empty part of the sidebar.
```

The chat's agent needs the role **Work** on **This device**. Without it, Pi refuses, and you install by hand.

### Then

Open the settings and choose **Themes**, or right-click an empty part of the sidebar. Everyone picks their own.

**Check for updates** on the Plugins page finds new versions.

What is new: [CHANGELOG](plugins/themes/CHANGELOG.md).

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

| Folder | |
| --- | --- |
| `plugins/themes` | colors, styles, fonts |
| `plugins/backgrounds` | moving backgrounds, their games, the message field |
| `plugins/sidebar` | your row at the top, groups, pins, the menus |
| `plugins/avatar` | your figure |
| `kit` | what they share |

Each of them runs as a plugin of its own. A release joins the four into one, as Pi installs only one plugin from a repository without npm.

To try the release, run `node scripts/joined.ts <folder>` and add that folder as a plugin in a Pi of your own. `node scripts/alone.ts sidebar <folder>` makes one part alone.

How changes get into the changelog, and how a release is made: [RELEASING.md](RELEASING.md).

## License

[MIT](LICENSE). Fonts in `plugins/themes`: SIL Open Font License 1.1, each with its license in `plugins/themes/fonts`. Icons in `plugins/themes/icons.tsx`: [Lucide](https://lucide.dev), ISC and MIT, see `plugins/themes/icons-LICENSE.txt`.
