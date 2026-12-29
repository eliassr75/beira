# Beira

**A simpler way to use Ubuntu, with everything along the bottom edge of your screen.**

Beira started as a ChromeOS-style dock and now brings together what you use all day: opening and finding things, arranging windows, copying and capturing, remembering tasks, and looking after memory and battery. It's a GNOME extension, and anything that changes your routine stays off until you choose it. *Beira* means “edge” in Portuguese.

**Light:** with default options, it added about 10 MB of memory to GNOME in our tests. With almost everything on, 12 MB.

Ubuntu 26.04 · GNOME 50 · English and Portuguese · Per-user installation

[Português](README.md)

<p>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="capturas/escuro.png">
  <img src="capturas/claro.png" alt="Desktop with the shelf at the bottom: launcher on the left, apps in the center, date and status on the right">
</picture>
</p>

[Install](#install) · [Features](#features) · [Tasks](#calendar-and-tasks) · [Computer usage](#computer-usage) · [Shortcuts](#shortcuts) · [Customize](#customize) · [Update](#update) · [Privacy](#privacy) · [Uninstall](#uninstall) · [Limitations](#limitations)

The interface follows your system language: Portuguese, or English for any other language. The screenshots here are in Portuguese.

## Install

Use Ubuntu 26.04 with GNOME 50. The installer checks your GNOME version before making changes. Run these commands as your own user, without `sudo`.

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

The welcome screen introduces the main options. To revisit them, right-click an empty spot on the shelf and open **Shelf settings**. Features marked ⚙️ need setup or have to be turned on.

| I want to… | Start here |
| --- | --- |
| Work in two windows side by side | Press `Super+Z`, choose a layout and select the second window. |
| Copy a line from a video | Install the text reader in settings, then select the area with `Super+Shift+T`. ⚙️ |
| Silence notifications while working | Open quick settings and choose a 25-minute focus session. |
| Find out which app is using memory | Turn on **Computer usage** and click its shelf icon. ⚙️ |
| Remember something at the right time | Enable **Task list**, click the date and use the task's alarm icon. ⚙️ |
| Get back to work with the same apps | Enable **Named desks** and save the desk. ⚙️ |
| Present without interruptions | Open quick settings and turn on the **Presentation** profile. |

### Launcher and search

<img src="capturas/launcher.png" alt="Launcher with search, most used apps and all apps" width="380" align="right">

- **Apps:** the most used first, with all the others right below.
- **Files:** finds them by name.
- **Math and units:** type `15% of 200` or `10 km to miles`; `Enter` copies the result.
- **Web:** searches Google, DuckDuckGo or Bing.
- **Folders:** drag one app onto another to group them, or right-click. They are the same folders as in GNOME's app grid.

<br clear="both">

### Windows

The shelf shows favorites and running apps. Drag favorites to reorder them. Click the focused app to minimize its only window or cycle through its windows if it has several.

- **Previews:** hover over an app's icon to see, open or close its windows.
- **Window overview:** GNOME's windows, search and apps screen uses the same colors as the shelf, in light and dark.
- **Alt+Tab:** shows windows as thumbnails. Choose with the arrow keys or the mouse; `W` closes the selected window.
- **Snapping:** drag a window near the top and choose half, two thirds or a corner. The shelf suggests another window for the remaining space.
- **Continue where you left off:** when you log in, offers to reopen your apps in the same place.
- **Multiple monitors:** the shelf appears on all of them.
- **Named desks** ⚙️: create, rename and switch workspaces next to the launcher. Empty desks stay available.
- **Saved desks** ⚙️: save a desk and reopen the same apps in the same places. What comes back inside each app is up to that app.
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

- **Profiles:** change several options at once and restore them when you turn the profile off. Choose what each one changes in **Shelf settings → System**.

  | Profile | What it changes by default |
  | --- | --- |
  | Work | Silences notifications and hides unread counts |
  | Battery | Saves power and turns off animations |
  | Presentation | Silences notifications, keeps the screen on and hides the shelf |

- **Focus mode:** silences notifications for 25 or 50 minutes and shows the time in the shelf.
- **Battery saver** ⚙️: turns on power saver at the level you choose, and the previous mode returns when you plug in the charger.
- **Keep awake:** keeps the screen on for a while, or until you turn it off.
- **Night light:** adjusts the intensity and, if you like, turns on right away instead of waiting for sunset.
- **Volume and brightness:** the indicator for the keys appears just above the shelf, in the same style.
- **Volume per app:** under the arrow next to the main volume.
- **Background programs** ⚙️: turn on and off the services you created in your user's systemd, in quick settings or in an icon of their own, with the memory they use. If one sits idle using a lot of memory, the shelf tells you or turns it off. See [how to set up a program](docs/background-programs.md).

### Calendar and tasks

Click the date to see events from GNOME Online Accounts. To add the forecast, choose a city in settings. ⚙️

Enable **Task list** ⚙️ to keep up to 50 items below your calendar. Check off a task, delete one item or choose **Clear completed**. Turning the list off hides your tasks and keeps their contents.

The alarm icon sets a **reminder**: in 1 hour, tomorrow at 9, or at a time you type. It shows up even in focus mode. If the screen is locked or the computer is off, it waits for you to come back.

### Computer usage

Enable **Computer usage** ⚙️ to see memory, swap, CPU usage and free disk space. The panel ranks apps by memory use. You can close an app or stop a listed service. Save your work before closing an app.

The low-memory warning works even when the panel is off. It suggests what to close and waits for your confirmation.

### Notifications and phone

- **Notifications:** appear in the bottom right corner, at the size you choose.
- **Unread messages:** the number appears on the icon of apps that report it.
- **Phone** ⚙️: shows the battery and sends files, with [GSConnect](https://github.com/GSConnect/gnome-shell-extension-gsconnect) on the computer and KDE Connect on Android.

## Shortcuts

| Shortcut | What it does |
| --- | --- |
| `Alt+Tab` | Switch windows. With thumbnails open, press `W` to close the selected window |
| `Super+Z` | Chooses where to snap the current window |
| `Super+V` | Opens the clipboard history and emoji ⚙️ |
| `Super+Shift+N` | Opens the quick note ⚙️ |
| `Super+Shift+T` | Copies the text from part of the screen ⚙️ |
| `Ctrl+Alt+/` | Shows all keyboard shortcuts, including your own |

The `Super` key opens the window overview. If you prefer, it can open the launcher.

## Customize

Options are on five pages: **Shelf**, **Windows**, **Everyday**, **System** and **About**. The search icon covers all of them.

On the **Shelf** page, adjust the shelf height, icon size, app position and opacity. If you enable auto-hide, move the pointer to the bottom edge to reveal the shelf.

- **Colors.** The shelf and menus follow your wallpaper and light or dark mode. You can also pick a fixed color or apply the closest GNOME accent color to buttons and selections in apps.
- **Notifications.** Open a sample notification to compare sizes as you adjust them.
- **Settings backup.** In **About**, save your options, profiles, tasks and saved desks to a file and load it on another computer. The file isn't encrypted. The quick note and pinned items aren't included.
- **Font.** Choose between your system font and Google Sans Flex.
- **Lock screen** ⚙️. The next time you lock the screen, the wallpaper stays sharp and the clock matches the shelf.

### Match Files to the shelf

Enable **Files app in Beira’s look** ⚙️ and log out and back in. Nautilus gets rounded corners and follows the shelf colors. High contrast takes priority.

![Nautilus with a blue Beira frame and sample files](capturas/nautilus.png)

The GitHub version adds one import line to `~/.config/gtk-4.0/gtk.css` and stores the rules in `beira-arquivos.css`. Turning the option off removes the import and the stylesheet identified as Beira’s. Beira skips the change if the folder or either file is a symbolic link, or if a stylesheet with the same name lacks Beira’s markers.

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
| Tasks and recent emoji | In GNOME settings (GSettings), under `task-items` and `recent-emojis` |
| Saved desks | In GNOME settings, under `saved-desks`, with only the desk name, the apps and the window positions |
| Quick note | `~/.local/share/chromeos-shelf/nota.txt` |
| Apps to reopen | `~/.local/state/chromeos-shelf/sessao.json`, with only the app names and window positions |
| Text read from the screen | Read on your computer, with Tesseract |

> [!WARNING]
> Pinned items, tasks and the quick note are saved without encryption. Don't keep passwords in them.

## Uninstall

In **Shelf settings**, use **Restore the original look**. The dock, the top bar and the previous font and icons come back.

Pinned items and the quick note are kept; to delete them, remove the folder `~/.local/share/chromeos-shelf`. App folders also stay, in GNOME's app grid.

Tasks remain in GNOME settings after removal. To clear them, delete the items in the date menu before uninstalling.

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
