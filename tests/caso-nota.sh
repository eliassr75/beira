N="$EXT._nota"; S="$EXT._settings"; K='imports.gi.Clutter'; A="$XDG_DATA_HOME/chromeos-shelf/nota.txt"; M="$N._botao.menu"
js "global.vk=global.stage.context.get_backend().get_default_seat().create_virtual_device($K.InputDeviceType.KEYBOARD_DEVICE); 1" >/dev/null
tecla(){ js "global.vk.notify_keyval(global.get_current_time()*1000,$K.KEY_$1,$2); 1" >/dev/null; sleep .05; }
toque(){ for k in "$@"; do tecla "$k" 1; tecla "$k" 0; done; }
# Pelos códigos do teclado: Super, Shift e N.
atalho(){ js "for (const [c,e] of [[125,1],[42,1],[49,1],[49,0],[42,0],[125,0]]) global.vk.notify_key(global.get_current_time()*1000,c,e); 1" >/dev/null; sleep .8; }
disco(){ if [ "$(cat "$A" 2>/dev/null)" = "$2" ]; then echo "ok    $1"; else echo "FALHA $1: obtido [$(cat "$A" 2>/dev/null)]"; FALHAS=$((FALHAS+1)); fi; }
afirma 'vem desligada' "!!$N._botao" false
js "$S.set_boolean('quick-note',true); 1" >/dev/null; sleep .5
afirma 'fica ao lado dos outros botoes' "let c=Main.panel._rightBox.get_children(); let p=Main.panel.statusArea; c.indexOf(p['chromeos-tote'].container)-c.indexOf(p['chromeos-nota'].container)" 1
atalho; afirma 'o atalho abre' "$M.isOpen" true; foto nota-vazia
toque o i Return space a; afirma 'escreve em varias linhas' "$N._campo.text.split(String.fromCharCode(10)).join('|')" 'oi| a'
sleep 1.2; disco 'salva sozinha' "$(printf 'oi\n a')"; afirma 'avisa que salvou' "$N._estado.text" Salva
afirma 'so a pessoa le o arquivo' "imports.gi.Gio.File.new_for_path('$A').query_info('unix::mode',0,null).get_attribute_uint32('unix::mode')&0o77" 0
toque b; toque Escape; sleep .5; afirma 'Esc fecha' "$M.isOpen" false; disco 'fechar salva na hora' "$(printf 'oi\n ab')"
printf 'de fora' >"$A"; atalho; afirma 'le o que mudou fora' "$N._campo.text" 'de fora'
js "$N._campo.text=Array.from({length:40},(_,i)=>'Linha '+(i+1)).join(String.fromCharCode(10)); $N._campo.clutter_text.set_cursor_position(-1); 1" >/dev/null; sleep .5; toque x; sleep .3; foto nota-longa
afirma 'acompanha o cursor' "let a=$N._rolagem.vadjustment; a.value+a.page_size>=a.upper-40&&a.upper>a.page_size" true
js "$N._campo.text='curta'; 1" >/dev/null; sleep .3; afirma 'o texto comeca no alto' "$N._campo.height<60&&$N._campo.y===0" true
js "$M.close(); 1" >/dev/null; sleep .4; printf '\xff\xfe\x00x' >"$A"; atalho; toque z; js "$M.close(); 1" >/dev/null; sleep .4
if [ "$(xxd -p "$A")" = fffe0078 ]; then echo 'ok    arquivo ilegivel nao e sobrescrito'; else echo 'FALHA arquivo ilegivel nao e sobrescrito'; FALHAS=$((FALHAS+1)); fi
rm "$A"; atalho; toque f i m; js "$EXT.disable(); 1" >/dev/null; sleep .5; disco 'desativar salva' fim
js "$EXT.enable(); 1" >/dev/null; sleep 1; afirma 'volta com o texto' "$N._campo.text" fim
js "$S.set_boolean('quick-note',false); 1" >/dev/null; sleep .4; afirma 'opcao desligada tira o botao' "!!Main.panel.statusArea['chromeos-nota']" false; disco 'e guarda a nota' fim
if grep -nE "$UUID|already disposed|JS ERROR" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
