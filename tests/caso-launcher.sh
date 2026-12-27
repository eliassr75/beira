L="$EXT._barras.principal.launcher"; N="$L._painel"; M="$N.menu"; S="$EXT._settings"; P='Main.panel'
js 'const C=imports.gi.Clutter; let s=global.stage.context.get_backend().get_default_seat(); global.vp=s.create_virtual_device(C.InputDeviceType.POINTER_DEVICE); global.vk=s.create_virtual_device(C.InputDeviceType.KEYBOARD_DEVICE); 1' >/dev/null
mouse(){ js "global.vp.notify_absolute_motion(global.get_current_time(),$1,$2-3); global.vp.notify_absolute_motion(global.get_current_time(),$1,$2)" >/dev/null; }
botao(){ js "global.vp.notify_button(global.get_current_time(),$1,1)" >/dev/null; js "global.vp.notify_button(global.get_current_time(),$1,0)" >/dev/null; }
tecla(){ for k in "$@"; do js "global.vk.notify_keyval(global.get_current_time(),imports.gi.Clutter.KEY_$k,1); global.vk.notify_keyval(global.get_current_time(),imports.gi.Clutter.KEY_$k,0)" >/dev/null; sleep .1; done; }
mouse 25 1056; sleep .3; botao 1; sleep 1.2; foto painel
afirma 'clique abre o painel, sem tela cheia' "[$M.isOpen,Main.overview.visible].join()" true,false
afirma 'painel a esquerda, acima da barra' "let a=$N._conteudo; let [x,y]=a.get_transformed_position(); [x>=0&&x<60,y>=0,y+a.height<=1032,a.width].join()" true,true,true,640
afirma 'lista todos os apps, em ordem' "let n=$N._todos.map(b=>b.app.get_name()); [n.length>5, n.every((x,i)=>!i||n[i-1].localeCompare(x)<=0)].join()" true,true
afirma 'busca ja recebe o teclado' "global.stage.get_key_focus()===$N._busca.clutter_text" true
mouse 25 1056; sleep .3; botao 1; sleep .8
afirma 'clicar de novo fecha' "$M.isOpen" false
mouse 25 1056; botao 1; sleep .9; mouse 1500 300; botao 1; sleep .8
afirma 'clicar fora fecha' "$M.isOpen" false
js "$L.emit('clicked',1)" >/dev/null; sleep .8
tecla c a l c; sleep .5; foto busca
afirma 'digitar encontra o app' "[$N._busca.text,$N._resultados[0].app?.get_id()].join()" calc,org.gnome.Calculator.desktop
tecla Escape; sleep .5
afirma 'Esc limpa a busca primeiro' "[$M.isOpen,$N._busca.text].join()" true,
tecla Escape; sleep .7
afirma 'Esc de novo fecha' "$M.isOpen" false
js "$L.emit('clicked',1)" >/dev/null; sleep .8
tecla Down; sleep .2; afirma 'seta desce para os grupos' "$N._secaoGrupos.ator.contains(global.stage.get_key_focus())" true
tecla Down; sleep .2; afirma 'seta desce para os apps' "!!global.stage.get_key_focus().app" true
PRI=$(val "global.stage.get_key_focus().app.get_id()"); tecla Right Down; sleep .2
afirma 'setas andam pela grade' "let a=global.stage.get_key_focus().app; !!a && a.get_id()!=='$PRI'" true
tecla Up Up Up; sleep .2; afirma 'seta sobe ate a busca' "global.stage.get_key_focus()===$N._busca.clutter_text" true
tecla Down; sleep .2
tecla x; sleep .3; afirma 'digitar na lista volta a busca' "[$N._busca.text,global.stage.get_key_focus()===$N._busca.clutter_text].join()" x,true
js "$N._busca.set_text('zzqqxx')" >/dev/null; sleep .4; foto nada
afirma 'sem app, oferece a web e a busca completa' "[$N._resultados.length,$N._resultados.some(b=>b.app)].join()" 2,false
js "$N._resultados.at(-1).ativar(); 1" >/dev/null; sleep 1.8
afirma 'busca completa abre com o texto' "[$M.isOpen,Main.overview.visible,Main.overview.searchEntry.text].join()" false,true,zzqqxx
js 'Main.overview.searchEntry.set_text(""); Main.overview.hide()' >/dev/null; sleep 1
# abrir um app pela busca
js "global.aberto=null; imports.gi.Shell.App.prototype._o=1; $L.emit('clicked',1)" >/dev/null; sleep .8
js "$N._ativarApp=(app)=>{global.aberto=app.get_id()}; $N._busca.set_text('calc')" >/dev/null; sleep .4; tecla Return; sleep .8
afirma 'Enter abre o primeiro resultado e fecha' "[global.aberto,$M.isOpen].join()" org.gnome.Calculator.desktop,false
js "delete $N._ativarApp" >/dev/null
# acao do sistema
js "$L.emit('clicked',1)" >/dev/null; sleep .8; js "$N._busca.set_text('encerrar')" >/dev/null; sleep .3
val "$N._resultados.map(b=>b.label_actor?.text||b.accessible_name).join('|')" >"$SAIDA/acoes.txt"
afirma 'busca encontra acoes do sistema' "$N._resultados.length>1" true
# botao direito num app
js "$N._busca.set_text('')" >/dev/null; sleep .3
C=$(val "let b=$N._todos[7]; let [x,y]=b.get_transformed_position(); [Math.round(x+b.width/2),Math.round(y+30)].join(' ')"); mouse $C; sleep .2; botao 3; sleep .8; foto direito
afirma 'botao direito abre o menu do app' "[$M.isOpen,$N._menuDoApp?.isOpen].join()" true,true
tecla Escape; sleep .6
afirma 'Esc fecha so o menu do app' "[$M.isOpen,!!$N._menuDoApp?.isOpen].join()" true,false
tecla Escape; sleep .7; afirma 'e depois o painel' "[$M.isOpen,Main.modalCount].join()" false,0
# ocultar automaticamente
js "$S.set_boolean('autohide',true)" >/dev/null; janela org.cros.Um 1; sleep 2.5; js 'global.display.focus_window.maximize()' >/dev/null; sleep 1
mouse 25 1079; sleep .7; mouse 25 1056; botao 1; sleep .5; mouse 300 600; sleep 1.2
afirma 'barra oculta fica visivel com o painel aberto' "[$M.isOpen,$P.translation_y].join()" true,0
tecla Escape; sleep 1.5; afirma 'e some ao fechar' "$P.translation_y" 48
js "$S.reset('autohide')" >/dev/null; sleep .5
js "$L.emit('clicked',1)" >/dev/null; sleep .6
js "Main.extensionManager.disableExtension('$UUID')" >/dev/null; sleep .8
afirma 'desativar com o painel aberto limpa tudo' "Main.modalCount" 0
js "Main.extensionManager.enableExtension('$UUID')" >/dev/null; sleep 1.2
js "$L.emit('clicked',1); Main.extensionManager.disableExtension('$UUID')" >/dev/null; sleep .8
afirma 'desativar no instante em que abre' "Main.modalCount" 0
if grep -nE "$UUID|this.bin is undefined" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
