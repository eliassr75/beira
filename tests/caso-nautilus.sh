S="$EXT._settings"; D="$XDG_CONFIG_HOME/gtk-4.0"; C="$D/gtk.css"; F="$D/beira-arquivos.css"; L='@import url("beira-arquivos.css"); /* Beira */'; K=imports.gi.Clutter
ver(){ for _ in $(seq 30); do eval "$2" && break; sleep .1; done; if eval "$2"; then echo "ok    $1"; else echo "FALHA $1"; FALHAS=$((FALHAS+1)); fi; }
opcao(){ js "$S.set_boolean('files-style',$1); 1" >/dev/null; sleep .4; }
ver 'toda regra vale so para a janela do Arquivos' "[ \$(sed 's:/\\*.*\\*/::' '$RAIZ/extension/nautilus.css' | tr -d '\n' | grep -oE '[^{}]+\\{' | sed -E 's/^.*;//' | tr ',' '\n' | grep -vE '^ *(\\.nautilus-window|@media)' | grep -c .) = 0 ]"
ver 'vem desligado, sem criar nada' "[ ! -e '$D' ]"
opcao true; ver 'ligar cria a folha e a linha' "[ \"\$(cat '$C')\" = '$L' ] && [ -s '$F' ]"
opcao false; ver 'desligar tira as duas' "[ ! -e '$C' ] && [ ! -e '$F' ]"
opcao true
js "const s=$S; $EXT.disable(); s.set_boolean('files-style',false); $EXT.enable(); 1" >/dev/null
ver 'desativar e mudar a preferencia limpa o estilo' "[ ! -e '$C' ] && [ ! -e '$F' ]"
echo pessoal >"$F"; opcao true
ver 'preserva folha preexistente' "[ ! -e '$C' ] && grep -qx pessoal '$F'"
rm "$F"; echo pessoal >"$D/alvo"; ln -s alvo "$F"; opcao true
ver 'preserva link da folha e seu alvo' "[ -L '$F' ] && grep -qx pessoal '$D/alvo' && [ ! -e '$C' ]"
rm "$F"; mv "$D" "$D-tema"; ln -s "$D-tema" "$D"; opcao true
ver 'preserva pasta de tema vinculada' "[ -L '$D' ] && [ ! -e '$C' ] && [ ! -e '$F' ]"
unlink "$D"; mv "$D-tema" "$D"
printf '@charset "utf-8";\nbutton { color: red; }\n\n' >"$C"; chmod 600 "$C"; cp -p "$C" "$SAIDA/meu.css"
opcao true; ver 'com estilo da pessoa: a linha entra depois do charset' "[ \"\$(sed -n 2p '$C')\" = '$L' ] && grep -q 'color: red' '$C'"
js "$EXT.disable(); $EXT.enable(); 1" >/dev/null; sleep 1.5; ver 'reiniciar nao repete a linha' "[ \$(grep -cF 'beira-arquivos' '$C') = 1 ]"
opcao false; ver 'desligar devolve o arquivo identico' "cmp -s '$C' '$SAIDA/meu.css' && [ \$(stat -c %a '$C') = 600 ]"
rm "$C"; echo tema >"$SAIDA/tema.css"; ln -s "$SAIDA/tema.css" "$C"
opcao true; afirma 'tema de terceiros: recusa e avisa' "[$S.get_boolean('files-style'),Main.messageTray.getSources().flatMap(s=>s.notifications).some(n=>n.title.includes('Arquivos'))].join()" false,true
ver 'e nao mexe nele' "[ -L '$C' ] && [ \"\$(cat '$C')\" = tema ] && [ ! -e '$F' ]"; rm "$C"
js "Main.messageTray.getSources().forEach(s=>s.destroy()); 1" >/dev/null
opcao true; $G org.gnome.desktop.a11y.interface high-contrast true; ver 'contraste alto: o visual sai' "[ ! -e '$F' ]"
$G org.gnome.desktop.a11y.interface high-contrast false; ver 'e volta' "[ -e '$F' ]"
js "let p=imports.gi.GdkPixbuf.Pixbuf.new(0,false,8,640,360); p.fill(0x143cc8ff); p.savev('$SAIDA/azul.png','png',[],[]); 1" >/dev/null
cp "$F" "$SAIDA/antes.css"; for k in picture-uri picture-uri-dark; do $G org.gnome.desktop.background $k "file://$SAIDA/azul.png"; done; sleep 1
ver 'as cores acompanham o papel de parede' "! cmp -s '$F' '$SAIDA/antes.css' && grep -q 'beira-cartao: #ffffff' '$F'"
ver 'ChromeOS sem as regras macOS' "! grep -q macOS '$F'"
js "$S.set_string('shelf-layout','macos')" >/dev/null; sleep .7
ver 'tema macOS troca a folha' "grep -q macOS '$F'"
mkdir -p "$XDG_DATA_HOME/nautilus-python/extensions"
cp "$RAIZ/nautilus/beira_etiquetas.py" "$XDG_DATA_HOME/nautilus-python/extensions/"
WAYLAND_DISPLAY=cros-test GDK_BACKEND=wayland GSK_RENDERER=cairo python3 -B "$RAIZ/tests/etiquetas.py" || { echo "FALHA etiquetas"; FALHAS=$((FALHAS+1)); }
# o Nautilus de verdade, com pastas de mentira
P="$XDG_DATA_HOME/pasta"; mkdir -p "$P"/{Documentos,Imagens,Projetos,Músicas,Viagens}; for f in Orçamento.ods Lista.txt Contrato.pdf Receita.md; do echo oi >"$P/$f"; done
W='global.display.focus_window'; abrir(){ HOME="$P" WAYLAND_DISPLAY=cros-test GDK_BACKEND=wayland GSK_RENDERER=cairo nautilus --new-window "$P" >"$SAIDA/nautilus.log" 2>&1 & NAU=$!
    for _ in $(seq 50); do [ "$(val "$W?.get_wm_class()")" = org.gnome.Nautilus ] && break; sleep .2; done; sleep 2; js "$W.move_resize_frame(true,300,150,1200,760); 1" >/dev/null; sleep .8; }
js "const s=global.stage.context.get_backend().get_default_seat(); global.vk=s.create_virtual_device($K.InputDeviceType.KEYBOARD_DEVICE); global.pt=s.create_virtual_device($K.InputDeviceType.POINTER_DEVICE); 1" >/dev/null
tecla(){ js "const t=()=>global.get_current_time()*1000; for (const k of '$1'.split('+')) global.vk.notify_keyval(t(),$K['KEY_'+k],1); for (const k of '$1'.split('+').reverse()) global.vk.notify_keyval(t(),$K['KEY_'+k],0); 1" >/dev/null; sleep .4; }
clique(){ js "const t=()=>global.get_current_time()*1000; global.pt.notify_absolute_motion(t(),$1,$2); for (const e of [1,0]) global.pt.notify_button(t(),${3:-1},e); 1" >/dev/null; sleep .9; }
ponto(){ python3 -c "import sys; from PIL import Image; print(*Image.open('$SAIDA/$1.png').convert('RGB').getpixel(($2,$3)))"; }
abrir; tecla Right; tecla Right; foto arquivos; read -r r g b < <(ponto arquivos 340 700)
ver 'a moldura pega o tom do papel' "[ $b -gt $((r+5)) ]"
tecla Control_L+1; foto lista; tecla Control_L+2; clique 900 650 3; foto menu; tecla Escape; tecla Control_L+f; foto busca; tecla Escape
ver 'sem erro de estilo no Nautilus' "! grep -iE 'theme pars|css|beira-arquivos|Traceback|beira_etiquetas' '$SAIDA/nautilus.log'"
js "$W.delete(global.get_current_time()); 1" >/dev/null; for _ in $(seq 18); do kill -0 $NAU 2>/dev/null || break; sleep 1; done
ver 'fechado, o app se encerra em ate 18 segundos' "! kill -0 $NAU 2>/dev/null"
js "$S.reset('shelf-layout')" >/dev/null; sleep .5
ver 'troca remove as regras macOS' "! grep -q macOS '$F'"
opcao false; for k in picture-uri picture-uri-dark; do gsettings reset org.gnome.desktop.background $k; done; abrir; foto original
read -r r2 g2 b2 < <(ponto original 340 700); ver 'desligado, volta o visual do GNOME' "[ '$r $g $b' != '$r2 $g2 $b2' ]"
js "$W.delete(global.get_current_time()); 1" >/dev/null; sleep .5
if grep -nE "$UUID|already disposed|JS ERROR" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
