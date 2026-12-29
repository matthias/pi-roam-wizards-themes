# Themes

Colors, fonts and moving backgrounds for all of Pi and the wizards apps in it. Everyone picks their own in the settings, under Themes, or with a right click on the sidebar.

Open **Plugins** in Pi, choose **Add plugin** and enter `git:github.com/matthias/pi-roam-wizards-themes`. Or in a terminal:

```bash
pi-roam plugin install git:github.com/matthias/pi-roam-wizards-themes
```

This needs git; a Mac without it offers to install it. **Check for updates** on the Plugins page finds new versions.

It needs no other plugin and works beside the [wizards apps](https://github.com/matthias/pi-roam-wizards-apps).

## You have it from somewhere else

Pi takes a plugin from one place only, so the other one goes first. What you chose stays.

- **From `pi-roam-wizards-apps@themes` or from npm** (`@getwizards/pi-roam-themes`): remove that one on the Plugins page, then add it as above.
- **With all wizards apps together**, up to version 0.1.3: update the apps, restart Pi, then add Themes as above.

Bored? Type `pi` over some of the backgrounds, quickly and outside of any text field. Escape ends it. Space arcade and Curvy road can be played with the mouse or with the arrow keys and space.

## License

MIT. Fonts: SIL Open Font License 1.1, licenses in `fonts`. Icons in `icons.tsx`: Lucide, ISC and MIT, see `icons-LICENSE.txt`.

The source and the tests are on the branch [`main`](https://github.com/matthias/pi-roam-wizards-themes/tree/main).
