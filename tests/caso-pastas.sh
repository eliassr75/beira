N="$EXT._barras.principal.launcher._painel"; M="$N.menu"; V="$N._vista"; F="$EXT._pastas"; AF=org.gnome.desktop.app-folders
js 'const C=imports.gi.Clutter; let s=global.stage.context.get_backend().get_default_seat(); global.vp=s.create_virtual_device(C.InputDeviceType.POINTER_DEVICE); global.vk=s.create_virtual_device(C.InputDeviceType.KEYBOARD_DEVICE); 1' >/dev/null
mouse(){ js "global.vp.notify_absolute_motion(global.get_current_time(),$1,$2)" >/dev/null; sleep .06; }
aperta(){ js "global.vp.notify_button(global.get_current_time(),${2:-1},$1)" >/dev/null; sleep .06; }
clica(){ mouse $1 $(($2-3)); mouse $1 $2; sleep .2; aperta 1 $3; aperta 0 $3; sleep .7; }
tecla(){ for k in "$@"; do js "global.vk.notify_keyval(global.get_current_time(),imports.gi.Clutter.KEY_$k,1); global.vk.notify_keyval(global.get_current_time(),imports.gi.Clutter.KEY_$k,0)" >/dev/null; sleep .1; done; }
centro(){ val "let a=$1; let [x,y]=a.get_transformed_position(); [Math.round(x+a.width/2),Math.round(y+a.height/2-8)].join(' ')"; }
arrasta(){ local a=($1) b=($2) i; mouse ${a[0]} $((a[1]-3)); mouse ${a[@]}; aperta 1; for i in 1 2 3 4 5 6; do mouse $((a[0]+(b[0]-a[0])*i/6)) $((a[1]+(b[1]-a[1])*i/6)); done; mouse $((b[0]+1)) ${b[1]}; sleep .25; [ -n "${3:-}" ] && foto "$3"; ALVO=$(val "$N._arrasto._alvo?.label_actor?.text||''"); aperta 0; sleep .9; }
app(){ echo "$N._todos.find(b=>b.app.get_id()==='$1')"; }
LISTA="$N._listaDePastas.map(p=>p.nome+':'+p.apps.map(a=>global.ids.indexOf(a.get_id())).join('+')).join(' ')"
for f in $(gsettings get $AF folder-children | tr -d "[],'"); do gsettings reset-recursively $AF.folder:/org/gnome/desktop/app-folders/folders/$f/; done
$G $AF folder-children "['Vazia']"; sleep .4
js "$M.open(); 1" >/dev/null; sleep .9
# O primeiro movimento do mouse virtual pode se perder; e um clique torto não deve abrir apps de verdade.
js "$N._ativarApp=()=>{}; 1" >/dev/null; mouse 900 200; sleep .3; mouse 905 205; sleep .3
# Os três primeiros da lista, sempre à vista: 0, 1 e 2.
js "global.ids=$N._todos.slice(0,3).map(b=>b.app.get_id()); 1" >/dev/null; CALC=$(val 'global.ids[0]'); REL=$(val 'global.ids[1]'); EDI=$(val 'global.ids[2]')
afirma 'pasta sem apps nao aparece' "[$N._botoesDePasta.length,$N._listaDePastas.length,!!$(app $CALC)].join()" 0,0,true
arrasta "$(centro "$(app $CALC)")" "$(centro "$(app $REL)")" arrastando
echo "ok    $([ -n "$ALVO" ] && echo o app se destaca || echo FALHA sem destaque)"
afirma 'soltar um app no outro cria e abre a pasta' "[$LISTA,$V.ator.visible,$N._inicio.visible,$V.editando,$M.isOpen].join()" 'Nova pasta:1+0,true,false,true,true'; foto pasta-nova
tecla U t i l; afirma 'digitar da o nome, sem buscar' "[$V._campo.text,$N._busca.text].join('|')" 'Util|'
tecla Return; sleep .5; afirma 'Enter grava' "[$LISTA,$V.editando,$V.ator.visible].join()" 'Util:1+0,false,true'; foto pasta
ID=$(val "$N._listaDePastas[0].id"); [ "$(gsettings get $AF.folder:/org/gnome/desktop/app-folders/folders/$ID/ name)" = "'Util'" ] && echo 'ok    e a pasta do proprio GNOME' || { echo 'FALHA pasta do GNOME'; FALHAS=$((FALHAS+1)); }
tecla Escape; sleep .4; afirma 'Esc volta para a lista' "[$M.isOpen,$N._inicio.visible,global.stage.get_key_focus()===$N._botoesDePasta[0]].join()" true,true,true; foto lista
afirma 'os apps da pasta saem da lista' "[!!$(app $CALC),!!$(app $REL),!!$(app $EDI)].join()" false,false,true
arrasta "$(centro "$(app $EDI)")" "$(centro "$N._botoesDePasta[0]")" alvo-pasta
[ "$ALVO" = Util ] && echo 'ok    a pasta se destaca ao passar por cima' || { echo "FALHA destaque: [$ALVO]"; FALHAS=$((FALHAS+1)); }
afirma 'soltar na pasta guarda o app' "[$LISTA,$V.ator.visible,!!$N._arrasto._relogio].join()" 'Util:1+0+2,false,false'
arrasta "$(centro "$N._todos[0]")" "1500 300"; afirma 'soltar fora nao muda nada' "[$LISTA,$M.isOpen].join()" 'Util:1+0+2,true'
clica $(centro "$N._botoesDePasta[0]"); afirma 'clicar abre a pasta e mantem o launcher' "[$V.ator.visible,$M.isOpen,$N._naPasta.length].join()" true,true,3
arrasta "$(centro "$N._naPasta[2]")" "$(centro "$V._topo.get_child_at_index(0)" | awk '{print $1, $2+8}')"
afirma 'soltar no voltar tira da pasta' "[$LISTA,$V.ator.visible,$N._naPasta.length].join()" 'Util:1+0,true,2'
clica $(centro "$N._naPasta[1]") 3; js "$N._menuDoApp._getMenuItems().find(i=>i.menu).menu.open(); 1" >/dev/null; sleep .6; foto menu
afirma 'menu do app na pasta' "$N._menuDoApp._getMenuItems().map(i=>i.label?.text).filter(t=>/pasta/i.test(t)).join()" 'Mudar de pasta,Tirar da pasta'
js "$N._menuDoApp._getMenuItems().find(i=>i.label?.text==='Tirar da pasta').activate(imports.gi.Clutter.get_current_event()); 1" >/dev/null; sleep .8
afirma 'tirar pelo menu mantem o launcher aberto' "[$LISTA,$M.isOpen,$V.ator.visible].join()" 'Util:1,true,true'
tecla Escape; sleep .3; js "$N._abrirMenuDoApp($(app $CALC)); 1" >/dev/null; sleep .6
js "$N._menuDoApp._getMenuItems().find(i=>i.menu).menu._getMenuItems().find(i=>i.label.text==='Util').activate(imports.gi.Clutter.get_current_event()); 1" >/dev/null; sleep .8
afirma 'guardar pelo menu' "[$LISTA,$M.isOpen].join()" 'Util:1+0,true'
js "$N._abrirMenuDoApp($(app $EDI)); 1" >/dev/null; sleep .6
js "$N._menuDoApp._getMenuItems().find(i=>i.menu).menu._getMenuItems()[0].activate(imports.gi.Clutter.get_current_event()); 1" >/dev/null; sleep .8
afirma 'nova pasta pelo menu ja pede o nome' "[$LISTA,$V.editando].join()" 'Nova pasta:2 Util:1+0,true'
tecla Escape; sleep .3; js "$V._topo.get_child_at_index(2).emit('clicked',1); 1" >/dev/null; sleep .3; foto desfazer; afirma 'desfazer pergunta antes' "$N._listaDePastas.length" 2
js "$V._topo.get_child_at_index(2).emit('clicked',1); 1" >/dev/null; sleep .6; afirma 'desfazer devolve o app' "[$LISTA,!!$(app $EDI),$N._inicio.visible].join()" 'Util:1+0,true,true'
js "$N._busca.set_text('util'); 1" >/dev/null; sleep .5; afirma 'a busca acha a pasta' "$N._resultados.some(b=>b.pasta?.nome==='Util')" true; foto busca
js "$N._resultados.find(b=>b.pasta).emit('clicked',1); 1" >/dev/null; sleep .6; afirma 'e abre' "[$V.ator.visible,$N._busca.text,$M.isOpen].join()" true,,true
js "$N._naPasta[0].grab_key_focus(); 1" >/dev/null; tecla c; sleep .4; afirma 'digitar na pasta busca' "[$N._busca.text,$V.ator.visible].join()" c,false
tecla Escape; sleep .3; afirma 'limpar a busca volta a pasta' "$V.ator.visible" true
js "$M.close(); 1" >/dev/null; sleep .5; js "$M.open(); 1" >/dev/null; sleep .7; afirma 'reabrir comeca pela lista' "[$V.ator.visible,$N._inicio.visible].join()" false,true
# o destaque das linhas nao passa por baixo da barra de rolagem
js "$N._busca.set_text('a'); 1" >/dev/null; sleep .9; js "$N._resultados.at(-1).grab_key_focus(); 1" >/dev/null; sleep .3; foto linhas
afirma 'o destaque para antes da rolagem' "let b=$N._resultados.at(-1), r=$N._rolagem; let [x]=b.get_transformed_position(), [rx]=r.get_transformed_position(); x+b.width<=rx+r.width-r.get_children().find(c=>c instanceof imports.gi.St.ScrollBar&&c.orientation===1).width" true
js "$N._busca.set_text(''); 1" >/dev/null; sleep .4
# arrastar e desativar no meio
A=($(centro "$N._todos[0]")); mouse ${A[0]} ${A[1]}; aperta 1; mouse $((A[0]+20)) ${A[1]}; mouse $((A[0]+60)) $((A[1]-10)); sleep .3
js "$EXT.disable(); 1" >/dev/null; sleep .4; aperta 0; sleep .8; afirma 'desativar no meio de um arraste' "Main.modalCount" 0
js "$EXT.enable(); 1" >/dev/null; sleep 1; js "$M.open(); 1" >/dev/null; sleep .6; afirma 'a pasta continua la' "$LISTA" 'Util:1+0'
# com a grade do GNOME ja montada, que tem um icone para a mesma pasta
js "$M.close(); Main.overview.showApps(); 1" >/dev/null; sleep 1.5; js "global.nova=$F.criar(global.ids.slice(2,4),'Grade'); 1" >/dev/null; sleep 1
GRADE="Main.overview._overview.controls.appDisplay._folderIcons.map(i=>i.id)"
afirma 'a pasta aparece na grade do GNOME' "$GRADE.includes(global.nova)" true
js "Main.overview.hide(); 1" >/dev/null; sleep .8; js "$F.desfazer(global.nova); 1" >/dev/null; sleep .8
# Fechada, a grade so se atualiza na proxima vez que abre.
js "Main.overview.showApps(); 1" >/dev/null; sleep 1.2
afirma 'desfeita, some da grade do GNOME' "$GRADE.includes(global.nova)" false
afirma 'e nao deixa dados' "new imports.gi.Gio.Settings({schema_id:'$AF.folder',path:'/org/gnome/desktop/app-folders/folders/'+global.nova+'/'}).get_user_value('name')" null
if grep -nE "$UUID|this.bin is undefined|already disposed|been already disposed|CLUTTER_IS_TEXT|JS ERROR" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
