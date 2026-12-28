A="$EXT._atalhos"; S="$EXT._settings"; N="$EXT._barras.principal.launcher._painel"
js 'const C=imports.gi.Clutter; global.vk=global.stage.context.get_backend().get_default_seat().create_virtual_device(C.InputDeviceType.KEYBOARD_DEVICE); global.tc=(k,p)=>global.vk.notify_keyval(global.get_current_time(),C["KEY_"+k],p); 1' >/dev/null
K=org.gnome.settings-daemon.plugins.media-keys; P=/org/gnome/settings-daemon/plugins/media-keys/custom-keybindings/custom0/
gsettings set $K custom-keybindings "['$P']"; gsettings set $K.custom-keybinding:$P name 'Meu script'; gsettings set $K.custom-keybinding:$P binding '<Super>F9'
$G org.gnome.desktop.wm.keybindings close "['<Super>q']"; $G org.gnome.desktop.wm.keybindings minimize "[]"; sleep .5
js "global.tc('Control_L',1); global.tc('Alt_L',1); global.tc('slash',1); global.tc('slash',0); global.tc('Alt_L',0); global.tc('Control_L',0); 1" >/dev/null; sleep 1
afirma 'Ctrl+Alt+/ abre' "!!$A._dialogo" true; foto atalhos
D="$A._grupos.flatMap(g=>g.itens)"; q(){ echo "$D.find(i=>i.nome==='$1')?.teclas.join('+')"; }
afirma 'mostra o que a pessoa mudou' "$(q Fechar)" Super+Q
afirma 'e esconde o que ela desligou' "$D.some(i=>i.nome==='Minimizar')" false
afirma 'inclui os criados por ela' "$(q 'Meu script')" Super+F9
afirma 'os da barra' "[$(q 'Copiar texto da tela'),$(q 'Ver todos os atalhos'),$(q 'Abrir um app fixado na barra')].join()" "$([ "$LOJA" = 1 ] || echo Super+Shift+T),Ctrl+Alt+/,Super+1 a 9"
js "for (const k of ['c','a','p','t']) { global.tc(k,1); global.tc(k,0); } 1" >/dev/null; sleep .5
afirma 'digitar filtra' "[$A._busca.text,$A._lista.get_children().length].join()" capt,5; foto atalhos-busca
js "$A._busca.text='zzqq'; 1" >/dev/null; afirma 'sem achados, avisa' "$A._lista.get_first_child().text" 'Nenhum atalho encontrado.'
js "$A._busca.text=''; 1" >/dev/null; sleep .3; js "global.tc('Down',1); global.tc('Down',0); 1" >/dev/null; sleep .2; afirma 'a seta rola a lista' "$A._rolagem.vadjustment.value>0" true
js "global.tc('Escape',1); global.tc('Escape',0); 1" >/dev/null; sleep .8; afirma 'Esc fecha' "[!!$A._dialogo,Main.modalCount].join()" false,0
js "$S.set_boolean('super-launcher',true); $S.set_boolean('clipboard-history',true); $S.set_boolean('snap-layouts',false); $A.abrir(); 1" >/dev/null; sleep .5
afirma 'acompanha as opcoes da barra' "[$(q 'Abrir o launcher'),$(q 'Histórico de cópias e emojis'),$D.some(i=>i.nome.startsWith('Escolher o encaixe'))].join()" Super,Super+V,false
js "$EXT.disable(); 1" >/dev/null; sleep .6; afirma 'desativar com ele aberto limpa' "Main.modalCount" 0; js "$EXT.enable(); 1" >/dev/null; sleep .8
js "$N.menu.open(); $N._busca.set_text('atalhos'); 1" >/dev/null; sleep .5; js "$N._resultados.find(r=>r.label_actor.text==='Atalhos do teclado').ativar(); 1" >/dev/null; sleep .8; afirma 'o launcher tambem abre' "!!$A._dialogo" true
if grep -nE "$UUID|this.bin is undefined|JS ERROR|Unhandled promise" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
