# Background programs

[Português](segundo-plano.md)

Some programs run without a window: an image generator, a local server, a database. Beira gives them a switch to turn them on and off and to see how much memory they use.

Beira doesn't know any program in particular. It talks to your **user's systemd**, the part of Ubuntu that looks after these programs. So it works with any program that has a service you created.

## Set up a program

### 1. Create the service

Save as `~/.config/systemd/user/my-program.service`:

```ini
[Unit]
Description=My program

[Service]
WorkingDirectory=%h/my-program
ExecStart=%h/my-program/start.sh
```

`%h` is your home folder. In `ExecStart`, use the full path of the command that opens the program. Then tell systemd:

```bash
systemctl --user daemon-reload
```

### 2. Turn on the button

Right-click the shelf, open the settings and look for **Background programs**. Your services appear in this group. Turn on the program's switch.

Under **Show in**, choose the place:

- **Quick settings:** a button next to Wi-Fi and volume.
- **Its own icon:** an icon next to downloads that opens the list of your programs. A dot means one is on; a warning sign means one stopped with an error.

### 3. Add a name, an icon and a way to open it (optional)

Create an app launcher **with the same name as the service**, in `~/.local/share/applications/my-program.desktop`:

```ini
[Desktop Entry]
Type=Application
Name=My program
Icon=applications-graphics
Exec=sh -c "systemctl --user start my-program.service && xdg-open http://127.0.0.1:8080"
```

The address is only an example, for a program that opens in the browser. If it takes a while to load, the page may open too early; reload it.

With the launcher, the button uses its name and icon and gains an **Open** option.

## What the button does

| Situation | What happens |
|---|---|
| Off, no launcher | Clicking starts the service. |
| Off, with a launcher | Clicking opens the launcher, so its `Exec` must start the service. |
| On | Clicking stops the service and frees the memory. |
| On, with the menu open | Shows the memory in use, including what went to swap. |
| The program crashed | Shows **Stopped with an error**. In its own icon, **See why** brings its last messages. |

## When the program sits idle

Every minute, Beira checks how much processor the program used. If it goes 30 minutes without working and takes more than 300 MB, Beira tells you and offers to turn it off. In the settings, you can change the time, have it turned off by itself, or do nothing.

Only processor use counts. A page open in the browser with nothing being processed is idle time.

## If it doesn't work

- **The program isn't in the settings:** the file must end in `.service` and be in `~/.config/systemd/user/`. Names with `@` are templates and are left out. Close and reopen the settings after creating the file.
- **The button doesn't appear:** the file must be yours. System services don't get a button, because stopping them could bring the session down.
- **It shows "Stopped with an error":** see why with `journalctl --user -u my-program.service`.
- **The program starts by itself when you log in:** turn that off with `systemctl --user disable my-program.service`. The button keeps working.
