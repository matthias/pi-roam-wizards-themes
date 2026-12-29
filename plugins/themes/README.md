# Themes

Colors, fonts and moving backgrounds for all of [Pi Roam](https://pi.dev/roam) and the wizards apps in it. Everyone picks their own in the settings, under Themes, or with a right click on the sidebar.

<img src="https://raw.githubusercontent.com/matthias/pi-roam-wizards-themes/media/open-sea.webp" alt="A chat in Pi with the background Open sea: a lighthouse, a sailing boat and the sun low over the water">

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

Use Pi's own tool for installing plugins, pi__control__plugins__install, with exactly this source. Don't use shell commands, don't clone anything, and don't change other plugins or settings.

If you don't have that tool, or aren't allowed to use it, stop and tell me so. Then give me these steps: open the Plugins page, choose Add plugin, paste the source, press Look up, then Install.

If Pi refuses or asks for something, such as a restart, tell me what it says and wait for my answer.

When it is installed, tell me where to find it: in the settings under Themes, or with a right click on an empty part of the sidebar.
```

The chat's agent needs the role **Work** on **This device**. Without it, Pi refuses, and you install by hand.

### Then

Open the settings and choose **Themes**, or right-click an empty part of the sidebar. Everyone picks their own.

**Check for updates** on the Plugins page finds new versions.

## Backgrounds

<table>
<tr>
<td width="50%"><img src="https://raw.githubusercontent.com/matthias/pi-roam-wizards-themes/media/sky.webp" alt="Sky: green hills, clouds, soap bubbles and a small whale behind a chat"><br>Sky</td>
<td width="50%"><img src="https://raw.githubusercontent.com/matthias/pi-roam-wizards-themes/media/snowy-mountains.webp" alt="Snowy mountains at night, with northern lights and a hut"><br>Snowy mountains</td>
</tr>
<tr>
<td width="50%"><img src="https://raw.githubusercontent.com/matthias/pi-roam-wizards-themes/media/under-water.webp" alt="Under water: plants, corals, fish and a jellyfish"><br>Under water</td>
<td width="50%"><img src="https://raw.githubusercontent.com/matthias/pi-roam-wizards-themes/media/curvy-road.webp" alt="Curvy road: a pixel car drives into the sunset"><br>Curvy road</td>
</tr>
<tr>
<td width="50%"><img src="https://raw.githubusercontent.com/matthias/pi-roam-wizards-themes/media/space-arcade.webp" alt="Space arcade: pixel invaders and a planet with a ring"><br>Space arcade</td>
<td width="50%"><img src="https://raw.githubusercontent.com/matthias/pi-roam-wizards-themes/media/city.webp" alt="City: Vienna at dusk, with lit windows by the river"><br>City: follows the time of day where you are, or in a city you choose</td>
</tr>
</table>

There are seven more, quieter ones, and you can make your own. Each works in light and dark, and you choose how much of it shows through. They stand still if your system asks for less motion.

## Colors and styles

<table>
<tr>
<td width="50%"><img src="https://raw.githubusercontent.com/matthias/pi-roam-wizards-themes/media/settings.webp" alt="The settings under Themes: ten sets of colors, color mode and style"><br>The settings</td>
<td width="50%"><img src="https://raw.githubusercontent.com/matthias/pi-roam-wizards-themes/media/menu.webp" alt="The menu on the sidebar: color mode, colors, style, background, font and font size"><br>Right click on the sidebar</td>
</tr>
</table>

<table>
<tr>
<td width="33%"><img src="https://raw.githubusercontent.com/matthias/pi-roam-wizards-themes/media/own-colors.webp" alt="A chat in own colors, made from one orange"><br>Your own colors</td>
<td width="33%"><img src="https://raw.githubusercontent.com/matthias/pi-roam-wizards-themes/media/high-contrast.webp" alt="A chat in high contrast: black on white with clear outlines"><br>High contrast</td>
<td width="33%"><img src="https://raw.githubusercontent.com/matthias/pi-roam-wizards-themes/media/pixel.webp" alt="A chat in the style Pixel, in violet, with square corners and a fixed-width font"><br>The style Pixel</td>
</tr>
</table>

It needs no other plugin and works beside the [wizards apps](https://github.com/matthias/pi-roam-wizards-apps).

## Bored?

Type `pi` over some of the backgrounds, quickly and outside of any text field. Escape ends it. Space arcade and Curvy road can be played with the mouse or with the arrow keys and space.

<img src="https://raw.githubusercontent.com/matthias/pi-roam-wizards-themes/media/whale.webp" alt="The small whale is pulled back, leaps along a dotted line and opens the chat it lands on">

## License

MIT. Fonts: SIL Open Font License 1.1, licenses in `fonts`. Icons in `icons.tsx`: Lucide, ISC and MIT, see `icons-LICENSE.txt`.

The source and the tests are on the branch [`main`](https://github.com/matthias/pi-roam-wizards-themes/tree/main).
