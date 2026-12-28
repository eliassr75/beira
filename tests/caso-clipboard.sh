H="$EXT._historico"; S="$EXT._settings"; P='Main.panel'; N="$H._botao"; I="$H._itens"
js 'const C=imports.gi.Clutter; global.vk=global.stage.context.get_backend().get_default_seat().create_virtual_device(C.InputDeviceType.KEYBOARD_DEVICE); global.clip=(t,m)=>imports.gi.St.Clipboard.get_default().set_content(imports.gi.St.ClipboardType.CLIPBOARD,m,new imports.gi.GLib.Bytes(new TextEncoder().encode(t))); 1' >/dev/null
copia(){ js "global.clip('$1','${2:-text/plain;charset=utf-8}')" >/dev/null; sleep .35; }
tecla(){ for k in "$@"; do js "global.vk.notify_keyval(imports.gi.GLib.get_monotonic_time(),imports.gi.Clutter.KEY_$k,1); global.vk.notify_keyval(imports.gi.GLib.get_monotonic_time(),imports.gi.Clutter.KEY_$k,0)" >/dev/null; sleep .12; done; }
super(){ js "const K=imports.gi.Clutter; let t=()=>imports.gi.GLib.get_monotonic_time(); global.vk.notify_keyval(t(),K.KEY_Super_L,1); global.vk.notify_keyval(t(),K.KEY_$1,1); global.vk.notify_keyval(t(),K.KEY_$1,0); global.vk.notify_keyval(t(),K.KEY_Super_L,0)" >/dev/null; sleep .9; }
TXT="$I.map(i=>i.texto??i.tipo).join('|')"
CAL="$P.statusArea.dateMenu.menu.isOpen"
copia antes; afirma 'desligado por padrao: nada e guardado' "$N===null&&$I.length===0" true
super v; afirma 'desligado: Super+V segue no calendario' "$CAL" true; js "$P.closeCalendar()" >/dev/null; sleep .4
js "$S.set_boolean('clipboard-history',true)" >/dev/null; sleep .4
copia um; copia dois; copia tres
afirma 'guarda do mais novo ao mais antigo' "$TXT" 'tres|dois|um'
copia um; afirma 'repetido sobe em vez de duplicar' "$TXT" 'um|tres|dois'
copia '   '; afirma 'ignora texto em branco' "$TXT" 'um|tres|dois'
js "$H._tipos=()=>['text/plain','x-kde-passwordManagerHint']" >/dev/null; copia segredo; js "delete $H._tipos" >/dev/null
afirma 'nao guarda senha de gerenciador' "$TXT" 'um|tres|dois'
WAYLAND_DISPLAY=cros-test GDK_BACKEND=wayland GSK_RENDERER=cairo gjs -m "$RAIZ/tests/campo.js" >/dev/null 2>&1 & sleep 2.5
TIT="global.display.focus_window?.title"
super v; foto clipboard
afirma 'Super+V abre o historico' "[$N.menu.isOpen,$CAL].join()" true,false
afirma 'menu acima da barra, com o mais novo selecionado' "let a=$N.menu.actor; let [,y]=a.get_transformed_position(); [y+a.height<=1034,global.stage.get_key_focus()===$H._linhas[0].abrir].join()" true,true
afirma 'botoes da linha separados' "const f=$H._linhas[0].ator.get_children().map(c=>[c.get_transformed_position()[0],c.width]); f.slice(1).every(([x],i)=>x-f[i][0]-f[i][1]>=4)" true
afirma 'abas separadas' "const f=$H._abas[0].get_parent().get_children().map(c=>[c.get_transformed_position()[0],c.width]); f.slice(1).every(([x],i)=>x-f[i][0]-f[i][1]>=4)" true
tecla Down Return; sleep .9
afirma 'Enter cola no app o item escolhido' "$TIT" 'campo:tres'
afirma 'item colado sobe na lista' "$TXT" 'tres|um|dois'
super v; super v; afirma 'Super+V de novo fecha' "$N.menu.isOpen" false
super m; afirma 'Super+M continua no calendario' "$CAL" true; js "$P.closeCalendar()" >/dev/null; sleep .4
# copiar a partir de um app de verdade
js "const K=imports.gi.Clutter; let t=()=>imports.gi.GLib.get_monotonic_time(); for (const k of [K.KEY_a,K.KEY_c]) { global.vk.notify_keyval(t(),K.KEY_Control_L,1); global.vk.notify_keyval(t(),k,1); global.vk.notify_keyval(t(),k,0); global.vk.notify_keyval(t(),K.KEY_Control_L,0); }" >/dev/null; tecla End; tecla x; sleep .3
js "const K2=imports.gi.Clutter; let t2=()=>imports.gi.GLib.get_monotonic_time(); for (const k of [K2.KEY_a,K2.KEY_c]) { global.vk.notify_keyval(t2(),K2.KEY_Control_L,1); global.vk.notify_keyval(t2(),k,1); global.vk.notify_keyval(t2(),k,0); global.vk.notify_keyval(t2(),K2.KEY_Control_L,0); }" >/dev/null; sleep .6
afirma 'guarda o que um app copia' "$I[0].texto" tresx
# imagem e arquivo
js "let [,b]=imports.gi.GLib.file_get_contents('$RAIZ/capturas/escuro.png'); imports.gi.St.Clipboard.get_default().set_content(imports.gi.St.ClipboardType.CLIPBOARD,'image/png',new imports.gi.GLib.Bytes(b)); 1" >/dev/null; sleep .8
afirma 'guarda imagem' "[$I[0].tipo,$I[0].bytes.get_size()].join()" "imagem,$(stat -c %s "$RAIZ/capturas/escuro.png")"
copia 'file:///tmp/meu%20arquivo.pdf' text/uri-list
afirma 'guarda arquivo pelo nome' "[$I[0].tipo,$I[0].texto].join()" 'arquivo,meu arquivo.pdf'
# nada pesado entra na memoria
G=$(mktemp -d); truncate -s 30G "$G/filme.mkv"
copia "file://$G/filme.mkv" text/uri-list
afirma 'arquivo de 30 GB ocupa so o endereco' "[$I[0].texto,$I[0].bytes.get_size()<200].join()" filme.mkv,true
rm -r "${G:?}"
js "let g=new Uint8Array(40*1024*1024).fill(65); imports.gi.St.Clipboard.get_default().set_content(imports.gi.St.ClipboardType.CLIPBOARD,'text/plain;charset=utf-8',new imports.gi.GLib.Bytes(g)); 1" >/dev/null; sleep .6
afirma 'texto de 40 MB fica fora' "$I[0].texto" filme.mkv
js "global.lido=null; let MO=imports.gi.Gio.MemoryOutputStream; let nr=MO.new_resizable; MO.new_resizable=()=>{let o=nr.call(MO); global.lido=o; return o}; $H._ler().then(()=>{MO.new_resizable=nr}); 1" >/dev/null; sleep .5
afirma 'e a leitura para no limite' "global.lido.get_data_size()" 262145
js "global.q=null; imports.gi.St.Clipboard.get_default().get_content(imports.gi.St.ClipboardType.CLIPBOARD,'text/plain;charset=utf-8',(c,b)=>{global.q=b.get_size()}); 1" >/dev/null; for _ in $(seq 40); do [ "$(val 'global.q')" != null ] && break; sleep .15; done
afirma 'mas continua colando inteiro' "global.q" 41943040
js "let g2=new Uint8Array(9*1024*1024).fill(1); imports.gi.St.Clipboard.get_default().set_content(imports.gi.St.ClipboardType.CLIPBOARD,'image/png',new imports.gi.GLib.Bytes(g2)); 1" >/dev/null; sleep .6
afirma 'imagem acima de 8 MB fica fora' "$I[0].texto" filme.mkv
js "$H._remover($I[0])" >/dev/null
super v; foto clipboard-tipos
QTD=$(val "$I.length"); tecla Delete; sleep .3
afirma 'Delete tira so aquele item' "[$I.length-$QTD,$I[0].tipo,$N.menu.isOpen].join()" -1,imagem,true
js "$H._limparBotao.emit('clicked',1)" >/dev/null; sleep .4; foto clipboard-vazio
afirma 'limpar esvazia tudo' "[$I.length,$H._vazio.visible].join()" 0,true
tecla Escape; sleep .4
js "for(let i=0;i<30;i++) $H._acrescentar({tipo:'texto',texto:'n'+i,chave:'n'+i})" >/dev/null
afirma 'limite de itens' "[$I.length,$I[0].texto].join()" 20,n29
# bloqueio de tela: a extensao desliga e religa, o historico continua
js "let m=Main.sessionMode, v=m.isLocked; m.isLocked=true; $EXT.disable(); m.isLocked=v; $EXT.enable(); 1" >/dev/null; sleep 1.5
# No pacote do site, nada fica na memória durante o bloqueio.
afirma 'bloqueio de tela: continua, ou some no pacote do site' "$I.length" $([ "$LOJA" = 1 ] && echo 0 || echo 20)
js "$S.set_boolean('autohide',true); global.display.focus_window.make_fullscreen()" >/dev/null; sleep 1.2
super v; afirma 'abre em tela cheia' "$N.menu.isOpen" true; tecla Escape; sleep .5
js "$S.reset('autohide'); global.display.focus_window.unmake_fullscreen()" >/dev/null; sleep .8
js "$S.set_boolean('clipboard-history',false)" >/dev/null; sleep .4
afirma 'desligar apaga o historico' "[$N===null,$I.length].join()" true,0
super v; afirma 'e devolve o Super+V' "$CAL" true; js "$P.closeCalendar()" >/dev/null; sleep .4
js "$S.set_boolean('clipboard-history',true); $H._acrescentar({tipo:'texto',texto:'z',chave:'z'}); $EXT.disable(); $EXT.enable(); 1" >/dev/null; sleep 1.5
afirma 'desativar a barra tambem apaga' "[!!$N,$I.length].join()" true,0
if grep -nE "$UUID|this.bin is undefined" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
