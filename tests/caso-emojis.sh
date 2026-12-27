H="$EXT._historico"; S="$EXT._settings"; P='Main.panel'; N="$H._botao"; I="$H._itens"; F="$H._fixados.itens"; E="$H._emojis"
ARQ="$XDG_DATA_HOME/chromeos-shelf/fixados.json"
js 'const C=imports.gi.Clutter; global.vk=global.stage.context.get_backend().get_default_seat().create_virtual_device(C.InputDeviceType.KEYBOARD_DEVICE); global.clip=(t,m)=>imports.gi.St.Clipboard.get_default().set_content(imports.gi.St.ClipboardType.CLIPBOARD,m,new imports.gi.GLib.Bytes(new TextEncoder().encode(t))); 1' >/dev/null
copia(){ js "global.clip('$1','${2:-text/plain;charset=utf-8}')" >/dev/null; sleep .35; }
tecla(){ for k in "$@"; do js "global.vk.notify_keyval(imports.gi.GLib.get_monotonic_time(),imports.gi.Clutter.KEY_$k,1); global.vk.notify_keyval(imports.gi.GLib.get_monotonic_time(),imports.gi.Clutter.KEY_$k,0)" >/dev/null; sleep .15; done; }
abre(){ js "$N.menu.open()" >/dev/null; sleep .8; }
arquivo(){ local o; o=$(eval "$2"); [ "$o" = "$3" ] && echo "ok    $1" || { echo "FALHA $1: obtido [$o], esperado [$3]"; FALHAS=$((FALHAS+1)); }; }
TXT="$I.map(i=>i.texto??i.tipo).join('|')"; FIX="$F.map(i=>i.texto).join('|')"
js "$S.set_boolean('clipboard-history',true)" >/dev/null; sleep .6
WAYLAND_DISPLAY=cros-test GDK_BACKEND=wayland GSK_RENDERER=cairo gjs -m "$RAIZ/tests/campo.js" >/dev/null 2>&1 & sleep 2.5
TIT="global.display.focus_window?.title"
copia um; copia 'meu endereço'; copia 'file:///tmp/meu%20arquivo.pdf' text/uri-list; copia tres
# fixar
arquivo 'sem fixar, nada vai para o disco' '[ -e "$ARQ" ]; echo $?' 1
abre; js "$H._linhas[2].fixar.emit('clicked',1)" >/dev/null; sleep .5
afirma 'fixar move para o topo' "[$FIX,$TXT,$H._linhas[0].item.texto].join(';')" 'meu endereço;tres|meu arquivo.pdf|um;meu endereço'
tecla Down Down p; sleep .4; foto fixados
afirma 'tecla P fixa o item selecionado' "$FIX" 'meu endereço|meu arquivo.pdf'
arquivo 'so os fixados vao para o disco' 'grep -c "tres\|\"um\"" "$ARQ"; grep -o "meu endereço\|meu arquivo.pdf" "$ARQ" | sort -u | tr "\n" "|"' $'0\nmeu arquivo.pdf|meu endereço|'
arquivo 'e so o usuario pode ler' 'stat -c %a "$ARQ"' 600
js "$H._limparBotao.emit('clicked',1)" >/dev/null; sleep .4
afirma 'limpar mantem os fixados' "[$FIX,$I.length,$H._vazio.visible].join(';')" 'meu endereço|meu arquivo.pdf;0;false'
js "$N.menu.close()" >/dev/null; sleep .4
copia 'meu endereço'; afirma 'copiar um fixado nao duplica' "$I.length" 0
abre; tecla Return; sleep .9; afirma 'Enter cola o fixado' "$TIT" 'campo:meu endereço'
js "$EXT.disable(); $EXT.enable(); 1" >/dev/null; sleep 1.5
afirma 'fixados voltam depois de reiniciar a barra' "[$FIX,$I.length].join(';')" 'meu endereço|meu arquivo.pdf;0'
afirma 'arquivo fixado continua sendo arquivo' "[$F[1].tipo,$F[1].chave].join()" 'arquivo,file:///tmp/meu%20arquivo.pdf'
js "global.lido=null; $H._usar($F[1]); imports.gi.St.Clipboard.get_default().get_content(1,'text/uri-list',(c,b)=>{global.lido=new TextDecoder().decode(b.toArray())}); 1" >/dev/null; sleep .5
afirma 'e cola como arquivo' "global.lido" 'file:///tmp/meu%20arquivo.pdf'
abre; js "$H._linhas[1].fixar.emit('clicked',1)" >/dev/null; sleep .4
afirma 'desafixar devolve aos recentes' "[$FIX,$TXT].join(';')" 'meu endereço;meu arquivo.pdf'
js "let [,b]=imports.gi.GLib.file_get_contents('$RAIZ/capturas/escuro.png'); imports.gi.St.Clipboard.get_default().set_content(1,'image/png',new imports.gi.GLib.Bytes(b)); 1" >/dev/null; sleep .8
afirma 'imagem nao pode ser fixada' "!!$H._linhas.find(l=>l.item.tipo==='imagem').fixar" false
js "$N.menu.actor.grab_key_focus(); $H._linhas[0].abrir.grab_key_focus()" >/dev/null; tecla Delete; sleep .4
afirma 'Delete tira o fixado' "$F.length" 0; arquivo 'e do disco tambem' 'cat "$ARQ"' '[]'
# emojis
js "$H._abas[1].emit('clicked',1)" >/dev/null; sleep 1; foto emojis
afirma 'aba de emojis com a busca pronta' "[$N.menu.isOpen,global.stage.get_key_focus()===$E._busca.clutter_text,$E._botoes.length>100].join()" true,true,true
afirma 'menu continua acima da barra' "let a=$N.menu.actor; let [x,y]=a.get_transformed_position(); [y>=0,y+a.height<=1034,x+a.width<=1920].join()" true,true,true
js "$E._busca.set_text('coracao verm')" >/dev/null; sleep .4; foto emojis-busca
afirma 'busca em portugues, sem acento' "$E._botoes[0].emoji" '❤️'
tecla Escape; afirma 'Esc limpa a busca primeiro' "[$N.menu.isOpen,$E._busca.text].join()" true,
tecla Down; afirma 'seta entra na grade' "!!global.stage.get_key_focus().emoji" true
tecla f; afirma 'digitar na grade volta a busca' "$E._busca.text" f
js "$E._busca.set_text('foguete')" >/dev/null; sleep .4; tecla Return; sleep 1
afirma 'Enter cola o emoji no app' "[$TIT.endsWith('🚀'),$N.menu.isOpen].join()" true,false
afirma 'emoji nao entra no historico' "$I.some(i=>i.texto==='🚀')" false
abre; afirma 'reabre em Copiados' "[$H._abas[0].checked,$H._linhas.some(l=>l.abrir===global.stage.get_key_focus())].join()" true,true
js "$H._abas[1].emit('clicked',1)" >/dev/null; sleep .8
afirma 'emoji usado fica em recentes' "$E._botoes[0].emoji" '🚀'
js "$E._grupos.at(-1).emit('clicked',1)" >/dev/null; sleep .6; foto emojis-bandeiras
afirma 'troca de grupo' "[$E._botoes.length>200,$E._botoes.some(b=>b.emoji==='🇧🇷')].join()" true,true
js "$E._busca.set_text('zzqq')" >/dev/null; sleep .3; afirma 'sem resultado avisa' "[$E._botoes.length,$E._vazio.visible].join()" 0,true
tecla Return; afirma 'e Enter nao faz nada' "$N.menu.isOpen" true
js "$H._abas[1].emit('clicked',1); $EXT.disable(); 1" >/dev/null; sleep .5; afirma 'desativar com a aba aberta' "Main.modalCount" 0
printf '{estragado' >"$ARQ"; js "$EXT.enable(); 1" >/dev/null; sleep 1.2
afirma 'fixados estragados nao impedem a barra' "[!!$N,$F.length].join()" true,0
copia novo; js "$H._fixar($I[0])" >/dev/null; sleep .5
arquivo 'e o arquivo antigo fica guardado' 'cat "$ARQ.invalido"; grep -c novo "$ARQ"' '{estragado1'
js "$S.set_boolean('clipboard-history',false); $S.set_boolean('clipboard-history',true); 1" >/dev/null; sleep .8
afirma 'desligar e ligar mantem os fixados' "$FIX" novo
if grep -nE "$UUID|this.bin is undefined|JS ERROR" "$SAIDA/shell.log" | grep -v fixados | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
