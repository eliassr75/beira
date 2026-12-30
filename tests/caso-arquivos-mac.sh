# O Arquivos de verdade, com o visual macOS: navegar, selecionar, arrastar, um volume e uma pasta de rede.
S="$EXT._settings"; K=imports.gi.Clutter; W='global.display.focus_window'; P="$XDG_DATA_HOME/pasta"
ver(){ for _ in $(seq 30); do eval "$2" && break; sleep .1; done; if eval "$2"; then echo "ok    $1"; else echo "FALHA $1"; FALHAS=$((FALHAS+1)); fi; }
js "$S.set_string('shelf-layout','macos'); $S.set_boolean('files-style',true); const s=global.stage.context.get_backend().get_default_seat(); global.vk=s.create_virtual_device($K.InputDeviceType.KEYBOARD_DEVICE); global.pt=s.create_virtual_device($K.InputDeviceType.POINTER_DEVICE); 1" >/dev/null; sleep .8
tecla(){ js "const t=()=>global.get_current_time()*1000; for (const k of '$1'.split('+')) global.vk.notify_keyval(t(),$K['KEY_'+k],1); for (const k of '$1'.split('+').reverse()) global.vk.notify_keyval(t(),$K['KEY_'+k],0); 1" >/dev/null; sleep .35; }
mover(){ js "global.pt.notify_absolute_motion(global.get_current_time()*1000,$1,$2); 1" >/dev/null; sleep .12; }
botao(){ js "global.pt.notify_button(global.get_current_time()*1000,1,$1); 1" >/dev/null; sleep .15; }
arrastar(){ mover $1 $2; botao 1; for i in 1 2 3 4 5; do mover $(($1+($3-$1)*i/5)) $(($2+($4-$2)*i/5)); done; sleep .4; botao 0; sleep 1; }
dois(){ # clica num arquivo e soma outro com Ctrl
    mover $1 245; botao 1; botao 0; js "global.vk.notify_keyval(global.get_current_time()*1000,$K.KEY_Control_L,1); 1" >/dev/null; mover $2 245; botao 1; botao 0
    js "global.vk.notify_keyval(global.get_current_time()*1000,$K.KEY_Control_L,0); 1" >/dev/null; sleep .3; tecla Control_L+c; }
TITULO="$W?.title"
abrir(){ js "global.get_window_actors().forEach(a=>a.meta_window.delete(global.get_current_time())); 1" >/dev/null; sleep .8
    HOME="$P" WAYLAND_DISPLAY=cros-test GDK_BACKEND=wayland GSK_RENDERER=cairo nautilus --new-window "$1" >>"$SAIDA/nautilus.log" 2>&1 & ABERTOS="${ABERTOS:-} $!"
    for _ in $(seq 40); do [ "$(val "$W?.get_wm_class()")" = org.gnome.Nautilus ] && break; sleep .2; done; sleep 1.2; js "$W.move_resize_frame(true,300,150,1200,700); 1" >/dev/null; sleep .8; }
gsettings set org.gnome.nautilus.preferences default-folder-viewer icon-view
mkdir -p "$P/Destino"; for n in a b c; do echo "$n" >"$P/$n.txt"; done
abrir "$P"; foto pasta
arrastar 709 245 606 245; ver 'arrastar move para a pasta' "[ -e '$P/Destino/a.txt' ] && [ ! -e '$P/a.txt' ]"
dois 709 812; foto selecao
mover 606 245; for i in 1 2; do botao 1; botao 0; done; sleep 1; afirma 'duplo clique entra na pasta' "$TITULO" Destino
tecla Control_L+v; sleep 1; ver 'selecionar dois com Ctrl e copiar' "[ -e '$P/Destino/b.txt' ] && [ -e '$P/Destino/c.txt' ] && [ -e '$P/b.txt' ]"
tecla Alt_L+Up; sleep .8; ver 'Alt e seta para cima voltam' "[ \"\$(val \"$TITULO\")\" != Destino ]"
# Um arquivo compactado montado faz o papel do volume removível: aparece na lateral e pode ser ejetado.
tar -C "$P" -cf "$XDG_DATA_HOME/disco.tar" b.txt; URI="archive://$(python3 -c 'import sys,urllib.parse as u; print(u.quote(u.quote("file://"+sys.argv[1],safe=""),safe=""))' "$XDG_DATA_HOME/disco.tar")"
gio mount "$URI/" 2>&1 | head -3; sleep .6; ver 'o volume monta' "gio mount -l | grep -q disco.tar"
abrir "$URI/"; foto volume; afirma 'e abre no Arquivos' "$TITULO.includes('disco.tar')" true
gio mount -u "$URI/"; ver 'e e ejetado' "! gio mount -l | grep -q disco.tar"
# Rede: um servidor WebDAV nesta máquina.
mkdir -p "$XDG_DATA_HOME/servidor/Pasta"; echo rede >"$XDG_DATA_HOME/servidor/remoto.txt"
python3 "$RAIZ/tests/dav-falso.py" "$XDG_DATA_HOME/servidor" "$XDG_DATA_HOME/porta" 2>>"$SAIDA/dav.log" & ABERTOS="$ABERTOS $!"
for _ in $(seq 30); do [ -s "$XDG_DATA_HOME/porta" ] && break; sleep .1; done; REDE="dav://127.0.0.1:$(cat "$XDG_DATA_HOME/porta")/"
gio mount --anonymous "$REDE" 2>&1 | head -3; ver 'a pasta de rede monta' "gio list '$REDE' | grep -q remoto.txt"
abrir "$P"; dois 709 812; abrir "$REDE"; sleep .6; foto rede
tecla Control_L+v; sleep 1.5; ver 'colar copia para a rede' "grep -qx b '$XDG_DATA_HOME/servidor/b.txt' && grep -qx c '$XDG_DATA_HOME/servidor/c.txt'"
ver 'sem erro de estilo no Nautilus' "! grep -iE 'theme pars|css|beira-arquivos|Traceback' '$SAIDA/nautilus.log'"
gio mount -u "$REDE" 2>/dev/null; kill $ABERTOS 2>/dev/null
if grep -nE "$UUID|JS ERROR|already disposed" "$SAIDA/shell.log" | head -8 | grep .; then FALHAS=$((FALHAS+1)); fi
