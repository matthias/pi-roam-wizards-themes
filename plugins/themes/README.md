# Themes

Colors, styles and fonts for all of [Pi Roam](https://pi.dev/roam) and the wizards apps in it. Everyone picks their own in the settings, under Themes, or with a right click on the sidebar.

<img src="https://raw.githubusercontent.com/matthias/pi-roam-wizards-themes/media/top.webp" alt="A chat in Pi in the colors Petrol and the style Rounded: a plan for an online shop as a table, and a question about shipping">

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

## Styles

<table>
<tr>
<td width="50%"><img src="https://raw.githubusercontent.com/matthias/pi-roam-wizards-themes/media/style-rounded.webp" alt="Rounded: the page is set into the frame, with round corners"><br>Rounded</td>
<td width="50%"><img src="https://raw.githubusercontent.com/matthias/pi-roam-wizards-themes/media/style-pixel.webp" alt="Pixel: the same page with square corners and a fixed-width font"><br>Pixel</td>
</tr>
</table>

The third style is Pi's own. Each goes with all the colors.

## Colors

<table>
<tr>
<td width="33%"><img src="https://raw.githubusercontent.com/matthias/pi-roam-wizards-themes/media/color-pi.webp" alt="A chat in Pi's own colors"><br>Pi</td>
<td width="33%"><img src="https://raw.githubusercontent.com/matthias/pi-roam-wizards-themes/media/color-contrast.webp" alt="The same chat in High contrast: black on white with clear outlines"><br>High contrast</td>
<td width="33%"><img src="https://raw.githubusercontent.com/matthias/pi-roam-wizards-themes/media/color-forest.webp" alt="The same chat in Forest, a light green"><br>Forest</td>
</tr>
<tr>
<td width="33%"><img src="https://raw.githubusercontent.com/matthias/pi-roam-wizards-themes/media/color-ocean.webp" alt="The same chat in Ocean, a light blue"><br>Ocean</td>
<td width="33%"><img src="https://raw.githubusercontent.com/matthias/pi-roam-wizards-themes/media/color-cobalt.webp" alt="The same chat in Cobalt, a strong blue"><br>Cobalt</td>
<td width="33%"><img src="https://raw.githubusercontent.com/matthias/pi-roam-wizards-themes/media/color-violet.webp" alt="The same chat in Violet"><br>Violet</td>
</tr>
<tr>
<td width="33%"><img src="https://raw.githubusercontent.com/matthias/pi-roam-wizards-themes/media/color-berry.webp" alt="The same chat in Berry, a dark red purple"><br>Berry</td>
<td width="33%"><img src="https://raw.githubusercontent.com/matthias/pi-roam-wizards-themes/media/color-petrol.webp" alt="The same chat in Petrol, a dark blue green"><br>Petrol</td>
<td width="33%"><img src="https://raw.githubusercontent.com/matthias/pi-roam-wizards-themes/media/color-brick.webp" alt="The same chat in Brick, a dark red brown"><br>Brick</td>
</tr>
<tr>
<td width="33%"><img src="https://raw.githubusercontent.com/matthias/pi-roam-wizards-themes/media/color-own.webp" alt="The same chat in own colors, made from one orange"><br>Your own, made from one orange</td>
<td width="33%"><img src="https://raw.githubusercontent.com/matthias/pi-roam-wizards-themes/media/color-pi-dark.webp" alt="The same chat in Pi's own colors in dark mode"><br>Pi, dark</td>
<td width="33%"><img src="https://raw.githubusercontent.com/matthias/pi-roam-wizards-themes/media/color-contrast-dark.webp" alt="The same chat in High contrast in dark mode: white on black"><br>High contrast, dark</td>
</tr>
</table>

All of them have a dark mode, and can follow your system.

## The menu

Right-click an empty part of the sidebar. With the plugin Sidebar installed, choose **Themes** there.

<table>
<tr>
<td width="50%"><img src="https://raw.githubusercontent.com/matthias/pi-roam-wizards-themes/media/menu-style.webp" alt="The menu on the sidebar with color mode, colors, style, background and font, and the styles opened beside it"><br>Color mode, colors, style, background and font</td>
<td width="50%"><img src="https://raw.githubusercontent.com/matthias/pi-roam-wizards-themes/media/menu-background.webp" alt="The same menu with small pictures of the backgrounds opened beside it"><br>The backgrounds</td>
</tr>
</table>

All of it is in the settings too, under **Themes**.

<img src="https://raw.githubusercontent.com/matthias/pi-roam-wizards-themes/media/settings.webp" alt="The settings under Themes: ten sets of colors, color mode and style">

## Goes with

Backgrounds, Sidebar and Avatar were part of Themes until 0.1.8 and are plugins of their own now. Each works without the others. The choice of backgrounds is still on the page of Themes. What you had chosen stays.

## License

MIT. Fonts: SIL Open Font License 1.1, licenses in `fonts`. Icons in `icons.tsx`: Lucide, ISC and MIT, see `icons-LICENSE.txt`.

The source and the tests are on the branch [`main`](https://github.com/matthias/pi-roam-wizards-themes/tree/main).
