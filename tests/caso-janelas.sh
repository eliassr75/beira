gsettings set org.gnome.shell favorite-apps "['org.gnome.Nautilus.desktop','org.gnome.Settings.desktop']"
janela org.cros.Um 1; sleep 2.5; foto escuro
js 'global.display.focus_window.make_fullscreen()' >/dev/null; sleep 1
afirma 'some em tela cheia' 'Main.layoutManager.panelBox.visible' false
js 'global.display.focus_window.unmake_fullscreen()' >/dev/null; sleep 1
afirma 'volta ao sair da tela cheia' '[Main.layoutManager.panelBox.visible,Main.layoutManager.panelBox.y].join()' true,1032
js 'global.display.focus_window.maximize()' >/dev/null; sleep 1
afirma 'maximizada termina na barra' 'let r=global.display.focus_window.get_frame_rect(); [r.y,r.height].join()' 0,1032
WAYLAND_DISPLAY=cros-test GSK_RENDERER=cairo gnome-extensions prefs "$UUID"
for _ in $(seq 40); do [ "$(val 'global.display.focus_window?.title')" = 'Barra ChromeOS' ] && break; sleep .5; done; sleep 1; foto prefs
afirma 'preferencias abrem' 'global.display.focus_window?.title' 'Barra ChromeOS'
