# Beira

**A unified dock for Ubuntu, inspired by ChromeOS.**

It joins Ubuntu 26.04's dock and top bar into a single shelf at the bottom edge of the screen, as light as the original dock. *Beira* means "edge" in Portuguese.

[Português](README.md)

<p>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="capturas/escuro.png">
  <img src="capturas/claro.png" alt="Desktop with the shelf at the bottom: launcher on the left, apps in the center, date and status on the right">
</picture>
</p>

[Install](#install) · [Features](#features) · [Shortcuts](#shortcuts) · [Customize](#customize) · [Update](#update) · [Privacy](#privacy) · [Uninstall](#uninstall) · [Limitations](#limitations)

The interface follows your system language: Portuguese, or English for any other language. The screenshots here are in Portuguese.

## Install

You need Ubuntu 26.04 with GNOME 50; on any other version, the installer tells you and changes nothing. You don't need `sudo`: everything goes in your home folder.

```bash
git clone https://github.com/eliassr75/beira.git
./beira/instalar.sh
```

Then **log out and back in**.

If the terminal says `git` was not found, install it with `sudo apt install git` and try again.

<details>
<summary>What the installer changes on your system</summary>

- Turns off Ubuntu's dock and allows user extensions in GNOME.
- Adds two small tweaks to your user's systemd. They keep `xdg-desktop-portal` from hanging between logout and login, which would leave apps without dark mode.

</details>

## Features

Items marked ⚙️ are off by default or need a step first. The main ones appear on the welcome screen the first time you use Beira; the others are in [Shelf settings](#customize).

### Launcher and search

<img src="capturas/launcher.png" alt="Launcher with search, most used apps and all apps" width="380" align="right">

- **Apps:** the most used first, with all the others right below.
- **Files:** finds them by name.
- **Math and units:** type `15% of 200` or `10 km to miles`; `Enter` copies the result.
- **Web:** searches Google, DuckDuckGo or Bing.
- **Folders:** drag one app onto another to group them, or right-click. They are the same folders as in GNOME's app grid.

<br clear="both">

### Windows

- **Previews:** hover over an app's icon to see, open or close its windows.
- **Window overview:** GNOME's windows, search and apps screen uses the same colors as the shelf, in light and dark.
- **Alt+Tab:** shows windows as thumbnails. Choose with the arrow keys or the mouse; `W` closes the selected window.
- **Snapping:** drag a window near the top and choose half, two thirds or a corner. The shelf suggests another window for the remaining space.
- **Continue where you left off:** when you log in, offers to reopen your apps in the same place.
- **Multiple monitors:** the shelf appears on all of them.
- **Named desks** ⚙️: names your workspaces and shows the current one next to the launcher.
- **Screen corners** ⚙️: each corner can show the windows, the desktop or the launcher.

| Previews | Snapping |
| --- | --- |
| <img src="capturas/previas.png" alt="Previews of an app's windows" width="400"> | <img src="capturas/encaixes.png" alt="Snap layouts while dragging a window" width="400"> |

### Copy, paste and capture

- **Captures and downloads:** a button next to the date captures or records the screen and shows recent files.
- **After a capture:** the image appears in the corner, with buttons to open it, copy its text, show it in its folder or delete it.
- **Clipboard history** ⚙️: the last 20 texts, images and files you copied. Pin the ones you paste all the time.
- **Quick note** ⚙️: a notepad in the shelf that saves by itself.
- **Emoji** ⚙️: in the same window as the history, with search in English or Portuguese.
- **Text from the screen** ⚙️: copies text from images and videos. A button in the settings installs the reader.

| Clipboard history | Emoji | Recent files |
| --- | --- | --- |
| ![Clipboard history with pinned items](capturas/copias.png) | ![Emoji tab](capturas/emojis.png) | ![Recent downloads and captures](capturas/arquivos.png) |

### Quick settings

- **Focus mode:** silences notifications for 25 or 50 minutes and shows the time in the shelf.
- **Battery saver** ⚙️: turns on power saver at the level you choose, and the previous mode returns when you plug in the charger.
- **Keep awake:** keeps the screen on for a while, or until you turn it off.
- **Night light:** adjusts the intensity and, if you like, turns on right away instead of waiting for sunset.
- **Volume and brightness:** the indicator for the keys appears just above the shelf, in the same style.
- **Volume per app:** under the arrow next to the main volume.
- **Background programs** ⚙️: turn on and off the services you created in your user's systemd, in quick settings or in an icon of their own, with the memory they use. If one sits idle using a lot of memory, the shelf tells you or turns it off. See [how to set up a program](docs/background-programs.md).

### Notifications and calendar

- **Notifications:** appear in the bottom right corner, at the size you choose.
- **Unread messages:** the number appears on the icon of apps that report it.
- **Memory running out:** warns you before the computer freezes and offers to close whatever uses the most. Nothing is closed without your click.
- **Events:** the date menu shows the coming days, from the system's online accounts.
- **Computer usage** ⚙️: a shelf icon shows memory, swap, processor and storage, with the heaviest apps and a button to close each one.
- **Tasks** ⚙️: a simple list in the date menu.
- **Weather** ⚙️: appears in the same menu once you choose a city.
- **Phone** ⚙️: shows the battery and sends files, with [GSConnect](https://github.com/GSConnect/gnome-shell-extension-gsconnect) on the computer and KDE Connect on Android.

## Shortcuts

| Shortcut | What it does |
| --- | --- |
| `Super+Z` | Chooses where to snap the current window |
| `Super+V` | Opens the clipboard history and emoji ⚙️ |
| `Super+Shift+N` | Opens the quick note ⚙️ |
| `Super+Shift+T` | Copies the text from part of the screen ⚙️ |
| `Ctrl+Alt+/` | Shows all keyboard shortcuts, including your own |

The `Super` key opens the window overview. If you prefer, it can open the launcher.

## Customize

Right-click an empty area of the shelf and choose **Shelf settings**. Besides turning features on and off, you can change:

- the shelf height, the icon size and the position of the apps;
- the color, which can follow your wallpaper, and the opacity;
- the Files app with rounded corners and the shelf’s colors (off by default);
- a lock screen that matches the shelf, leaving the password field untouched (off by default);
- whether the shelf hides when a window covers it;
- the font, between the system's and ChromeOS's.

The shelf follows light and dark mode by itself.

### Round icons (optional)

```bash
./beira/visual.sh icones
```

To go back to the previous font and icons:

```bash
./beira/visual.sh desfazer
```

## Update

Once a day, the shelf checks GitHub and tells you when there is a new version. Click **Update** in the notification, or use **Check for updates** in **Shelf settings**, then log out and back in. Nothing is installed without your click, and you can turn the notification off.

If your version is older than 1.1, update once from the terminal:

```bash
git -C beira pull
./beira/instalar.sh
```

## Privacy

The shelf sends nothing while you type. To find out about new versions, it downloads a public file from GitHub once a day, without sending any of your data; as with any website, GitHub sees your IP address. Web search only opens when you choose it, and the weather is looked up by GNOME itself.

| What | Where it is kept |
| --- | --- |
| Clipboard history | Only in memory; it is gone when you log out. Anything password managers mark as secret is left out |
| Pinned items | `~/.local/share/chromeos-shelf/fixados.json` |
| Quick note | `~/.local/share/chromeos-shelf/nota.txt` |
| Apps to reopen | `~/.local/state/chromeos-shelf/sessao.json`, with only the app names and window positions |
| Text read from the screen | Read on your computer, with Tesseract |

> [!WARNING]
> Pinned items and the quick note are saved without encryption. Don't keep passwords in them.

## Uninstall

In **Shelf settings**, use **Restore the original look**. The dock, the top bar and the previous font and icons come back.

Pinned items and the quick note are kept; to delete them, remove the folder `~/.local/share/chromeos-shelf`. App folders also stay, in GNOME's app grid.

If the screen becomes unusable, open a terminal with `Ctrl+Alt+F3`, log in and run:

```bash
./beira/restaurar.sh
```

## Limitations

- Only tested on Ubuntu 26.04 with GNOME 50.1 and Wayland.
- With multiple monitors, the tray, quick settings and calendar stay on the main one. This was only tested with virtual monitors.
- For captures taken with `Shift+Print` and `Alt+Print`, you still get GNOME's own notification.
- When apps are reopened, what comes back inside each one is up to the app.
- On a touchscreen, use `Super+Z` to snap windows; dragging was made for the mouse and touchpad.

## Report a problem

In **Shelf settings**, use **See report…**. It gathers the versions and the shelf's errors, without your user name, for you to check and paste into a [new issue](https://github.com/eliassr75/beira/issues/new?template=problema.md). Nothing is sent by itself.

## Development

The code and its texts are written in Portuguese, inside `tr()`; the English translation is in `extension/textos.js`. A test tells you when one is missing. To run the tests in an invisible GNOME, without touching your session:

```bash
./tests/tudo.sh
```

The package for the GNOME extensions site comes from `./empacotar.py`; see [how to publish](docs/publicar.md) (in Portuguese).

The portal test creates temporary services in your user's systemd and removes them when it finishes.

## License and credits

[GPL-2.0-or-later](LICENSE). Part of the code derives from [GNOME Shell](https://gitlab.gnome.org/GNOME/gnome-shell).

- Emoji names: [Unicode CLDR](https://cldr.unicode.org), under the [Unicode license](LICENSE-UNICODE).
- [Google Sans Flex](https://github.com/google/fonts/tree/main/ofl/googlesansflex) font (OFL) and [Tela Circle](https://github.com/vinceliuice/Tela-circle-icon-theme) icons: downloaded from their authors only if you turn them on; they are not part of this project.

Independent project, not affiliated with Google. ChromeOS is a trademark of Google LLC.
