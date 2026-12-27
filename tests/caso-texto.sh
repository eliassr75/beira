T="$EXT._texto"; BIN="$XDG_RUNTIME_DIR/bin"; mkdir -p "$BIN"
AV="Main.messageTray.getSources().flatMap(s=>s.notifications).map(n=>n.title+'|'+n.body)"
espera(){ for _ in $(seq 60); do [ "$(val "$2")" = "$3" ] && break; sleep .15; done; afirma "$1" "$2" "$3"; }
js 'const C=imports.gi.Clutter; global.vp=global.stage.context.get_backend().get_default_seat().create_virtual_device(C.InputDeviceType.POINTER_DEVICE); global.vk=global.stage.context.get_backend().get_default_seat().create_virtual_device(C.InputDeviceType.KEYBOARD_DEVICE); global.colar=()=>imports.gi.St.Clipboard.get_default().get_text(1,(_c,t)=>{global.colado=t}); 1' >/dev/null
mover(){ js "global.vp.notify_absolute_motion(global.get_current_time(),$1,$2); 1" >/dev/null; sleep .08; }
arrastar(){ mover $1 $2; js "global.vp.notify_button(global.get_current_time(),1,1); 1" >/dev/null; sleep .1; mover $((($1+$3)/2)) $((($2+$4)/2)); mover $3 $4; [ -n "${5:-}" ] && foto $5; js "global.vp.notify_button(global.get_current_time(),1,0); 1" >/dev/null; }
js "imports.gi.GLib.setenv('PATH','$XDG_RUNTIME_DIR/nada',true); $T.copiar(); 1" >/dev/null; sleep .5
afirma 'sem o leitor, diz como instalar' "[$AV.some(a=>a.startsWith('Falta o leitor')),!!$T._seletor].join()" true,false
if [ -n "${LEITOR:-}" ]; then ln -s "$LEITOR" "$BIN/tesseract"; else cat >"$BIN/tesseract" <<'F'
#!/bin/bash
[ "$1" = --list-langs ] && { printf 'List of available languages (2):\neng\npor\n'; exit; }
[ -e "${0%/*}/falhar" ] && { cat >/dev/null; echo 'defeito de teste' >&2; exit 1; }
[ -e "${0%/*}/vazio" ] && { cat >/dev/null; exit; }
read -r larg alt < <(head -c 24 | tail -c 8 | od -An -tu4 --endian=big; cat >/dev/null)
printf '%s %s x %s  \n\n\n\nação\n\f' "$*" "$larg" "$alt"
F
chmod +x "$BIN/tesseract"; fi
js "imports.gi.GLib.setenv('PATH','$BIN:$PATH',true); let l=new imports.gi.St.Label({text:'Reunião às 15h na sala de vídeo'+String.fromCharCode(10)+'Não esqueça o relatório',style:'background-color:white;color:#222;font-size:15px;padding:12px;'}); Main.layoutManager.addTopChrome(l); l.set_position(400,300); 1" >/dev/null
js "$T.copiar(); 1" >/dev/null; sleep .6; afirma 'mostra a mira e a dica' "!!$T._seletor?.visible" true; foto texto-mira
arrastar 395 295 699 374 texto-area
if [ -n "${LEITOR:-}" ]; then espera 'leitor de verdade' "global.colar(); global.colado.split(String.fromCharCode(10)).filter(l=>l).join('|')" 'Reunião às 15h na sala de vídeo|Não esqueça o relatório'
else espera 'copia, ampliado e nos dois idiomas' "global.colar(); global.colado" 'stdin stdout -l por+eng 610 x 160\\n\\nação'; fi
sleep .5; foto texto-copiado; afirma 'avisa o que copiou' "$AV.some(a=>a.startsWith('Texto copiado|'))" true
espera 'e fica pronto para outra' "$T._ocupado" false
if [ -z "${LEITOR:-}" ]; then
touch "$BIN/vazio"; js "$T.copiar(); 1" >/dev/null; sleep .5; arrastar 400 300 600 360; espera 'sem texto, avisa' "$AV.some(a=>a.startsWith('Nenhum texto'))" true; rm "$BIN/vazio"
touch "$BIN/falhar"; js "$T.copiar(); 1" >/dev/null; sleep .5; arrastar 400 300 600 360; espera 'defeito do leitor, avisa' "$AV.some(a=>a.includes('defeito de teste'))" true; rm "$BIN/falhar"
afirma 'e nao mexe no que estava copiado' "global.colar(); global.colado.includes('ação')" true
fi
js "$T.copiar(); 1" >/dev/null; sleep .5; js "global.vk.notify_keyval(global.get_current_time(),imports.gi.Clutter.KEY_Escape,1); global.vk.notify_keyval(global.get_current_time(),imports.gi.Clutter.KEY_Escape,0); 1" >/dev/null
espera 'Esc cancela' "[!!$T._seletor,$T._ocupado,Main.modalCount].join()" false,false,0
B="$EXT._tote"; js "$B._botao.menu.open(); 1" >/dev/null; sleep .8; foto texto-botao
js "$B._conteudo.get_child_at_index(1).get_first_child().emit('clicked',1); 1" >/dev/null; sleep .6; afirma 'o botao do menu abre a mira' "[!!$T._seletor,$B._botao.menu.isOpen].join()" true,false
js "$EXT.disable(); 1" >/dev/null; sleep .8; afirma 'desativar no meio limpa tudo' "Main.modalCount" 0; js "$EXT.enable(); 1" >/dev/null; sleep .8
if grep -nE "$UUID|this.bin is undefined|JS ERROR|Unhandled promise" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
