# Themes

Colors, styles and fonts for all of [Pi Roam](https://pi.dev/roam) and the wizards apps in it, moving backgrounds, and order in the sidebar. Everyone picks their own in the settings, under Themes and Sidebar, or with a right click on the sidebar.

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

Right-click an empty part of the sidebar. **Theme settings** has the theme; the rest is about the sidebar itself.

<img width="750" src="https://raw.githubusercontent.com/matthias/pi-roam-wizards-themes/media/menu-theme.webp" alt="The menu on the sidebar, with the choices of the theme opened beside it and the styles beside those">

All of it is in the settings too, under **Themes**.

<img src="https://raw.githubusercontent.com/matthias/pi-roam-wizards-themes/media/settings-themes.webp" alt="The settings under Themes: style, light or dark, ten sets of colors, background and font">

## Backgrounds

<table>
<tr>
<td width="33%"><img src="https://raw.githubusercontent.com/matthias/pi-roam-wizards-themes/media/open-sea.webp" alt="Open sea: a lighthouse, a sailing boat and the sun low over the water"><br>Open sea</td>
<td width="33%"><img src="https://raw.githubusercontent.com/matthias/pi-roam-wizards-themes/media/sky.webp" alt="Sky: green hills, clouds, soap bubbles and a small whale"><br>Sky</td>
<td width="33%"><img src="https://raw.githubusercontent.com/matthias/pi-roam-wizards-themes/media/snowy-mountains.webp" alt="Snowy mountains at night, with northern lights and a hut"><br>Snowy mountains</td>
</tr>
<tr>
<td width="33%"><img src="https://raw.githubusercontent.com/matthias/pi-roam-wizards-themes/media/under-water.webp" alt="Under water: plants, corals, fish and a jellyfish"><br>Under water</td>
<td width="33%"><img src="https://raw.githubusercontent.com/matthias/pi-roam-wizards-themes/media/curvy-road.webp" alt="Curvy road: a pixel car drives into the sunset"><br>Curvy road</td>
<td width="33%"><img src="https://raw.githubusercontent.com/matthias/pi-roam-wizards-themes/media/city.webp" alt="City: Vienna at dusk, with lit windows by the river"><br>City, at the time of day where you are</td>
</tr>
</table>

There are eight more, most of them quieter, and one for New Year, from 25 December to 7 January. You can make your own. You choose how much of it shows through. They stand still if your system asks for less motion.

It needs no other plugin and works beside the [wizards apps](https://github.com/matthias/pi-roam-wizards-apps).

With some of them the message field moves too: snow lies on it in the mountains, flowers grow on it under the sky. One switch in the settings turns that off.

## The sidebar

<img src="https://raw.githubusercontent.com/matthias/pi-roam-wizards-themes/media/sidebar.webp" alt="The sidebar with a pinned project, a group named Customers and the menu of the projects">

- You, New and Search are in one row at the top. Click your name for the colors, your language and your settings.
- Pinned, Projects and More are headings that fold with a click. The idea is from [UX-reframe](https://roam-reframed.smeidu.com/) by Markus Schmeiduch; beside its sidebar ours step back.
- Groups of your own, each with a menu and a + on its heading. Put a project or a chat in one from its own menu, with "Move to group…".
- Pin projects, files and boards, not only chats. Sort projects by what was last updated, or see all chats in one list.

Your row at the top and the headings can be turned off in the settings, under **Sidebar**.

## Your avatar

A small pixel figure beside your name. You choose its hair, glasses, clothes and more on your **Profile** page in the settings.

## Bored?

Type `pi` over some of the backgrounds, quickly and outside of any text field. Escape ends it. Space arcade, Curvy road and New Year can be played with the mouse or with the arrow keys and space.

<img width="420" src="https://raw.githubusercontent.com/matthias/pi-roam-wizards-themes/media/whale.webp" alt="The small whale is pulled back, leaps along a dotted line and opens the chat it lands on">

## License

MIT. Fonts: SIL Open Font License 1.1, licenses in `fonts`. Icons in `icons.tsx`: Lucide, ISC and MIT, see `icons-LICENSE.txt`.

The source and the tests are on the branch [`main`](https://github.com/matthias/pi-roam-wizards-themes/tree/main).
