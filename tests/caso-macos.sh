S="$EXT._settings"; B="$EXT._barras"; D="$B.principal.barra"; P="$B.principal.launcher.painel"
tema(){ js "$S.set_string('shelf-layout','$1')" >/dev/null; sleep 1; }
$G org.gnome.shell favorite-apps "['org.gnome.Nautilus.desktop','google-chrome.desktop','org.gnome.TextEditor.desktop','org.gnome.Calculator.desktop','vlc.desktop','org.gnome.Terminal.desktop','org.gnome.Settings.desktop']"
tema macos
afirma 'painel superior' "[Main.layoutManager.panelBox.y,Main.panel.height].join()" 0,32
afirma 'dock centralizada' "let d=$D.painel; Math.abs(d.get_transformed_position()[0]+d.width/2-960)<2 && d.width<1900" true
afirma 'reserva as duas bordas' "let a=Main.layoutManager.getWorkAreaForMonitor(0); [a.y,a.height].join()" 32,974
afirma 'vidro ativo' "!!$D.fundo.get_effect('beira-vidro')" true
foto mac
$G org.gnome.desktop.a11y.interface high-contrast true; sleep .7
afirma 'alto contraste sem vidro' "[Main.panel.has_style_class_name('beira-opaco'),$D.fundo.has_style_class_name('beira-opaco'),!!$D.fundo.get_effect('beira-vidro')].join()" true,true,false
$G org.gnome.desktop.a11y.interface high-contrast false; sleep .7
afirma 'painel translucido' "Main.panel.get_theme_node().get_background_color().alpha<255" true
js 'let C=imports.gi.Clutter, s=global.stage.context.get_backend().get_default_seat(); global.vk=s.create_virtual_device(C.InputDeviceType.KEYBOARD_DEVICE); global.vp=s.create_virtual_device(C.InputDeviceType.POINTER_DEVICE); 1' >/dev/null
js 'let C=imports.gi.Clutter; for (let [k,v] of [[C.KEY_Super_L,1],[C.KEY_space,1],[C.KEY_space,0],[C.KEY_Super_L,0]]) global.vk.notify_keyval(global.get_current_time()*1000,k,v); 1' >/dev/null
sleep .8; foto busca
afirma 'busca flutuante' "[$P.menu.isOpen,$P._rolagem.visible].join()" true,false
js "if ($P.menu.isOpen) $P._busca.set_text('123+456')" >/dev/null; sleep .6; foto conta
afirma 'resultados da busca' "$P._rolagem.visible && $P._resultados.length>0" true
js "$P.menu.close(false); $P.alternar()" >/dev/null; sleep .7; foto grade
afirma 'grade do launcher' "$P.menu.isOpen && $P._inicio.visible && $P._rolagem.visible" true
js "$P.menu.close(false); Main.panel.toggleQuickSettings()" >/dev/null; sleep .6; foto controle
js "Main.panel.closeQuickSettings()" >/dev/null; sleep .4
js "$S.set_int('dock-icon-size',40); $S.set_boolean('dock-blur',false)" >/dev/null; sleep .6
afirma 'modo leve' "!!$D.fundo.get_effect('beira-vidro')" false
js "$S.set_boolean('dock-blur',true); $B._topo._menu.menu.open()" >/dev/null; sleep .5; foto sistema
js "$B._topo._menu.menu.close(false)" >/dev/null; sleep .4
I="$B.principal.apps._box.get_children().find(c=>c.child?.app).child"
js "let i=$I; let [x,y]=i.get_transformed_position(); global.vp.notify_absolute_motion(global.get_current_time()*1000,x+i.width/2,y+i.height/2); 1" >/dev/null; sleep .35; foto zoom
afirma 'amplia icone' "$I.scale_x>1" true
V="$B.principal.apps._box.get_children().filter(c=>c.child?.app)[1].child"
afirma 'vidro acompanha as pontas' "let d=$D, [x]=d.painel.get_transformed_position(), e=d.esquerda.get_first_child(), l=d.direita.get_last_child(); e.get_transformed_position()[0]>=x && l.get_transformed_position()[0]+l.width*l.scale_x<=x+d.painel.width" true
afirma 'onda amplia vizinho e desloca para a direita' "$V.scale_x>1.01 && $V.scale_x<$I.scale_x && $V.translation_x>0" true
mover(){ js "global.vp.notify_absolute_motion(global.get_current_time()*1000,$1,$2); 1" >/dev/null; sleep .3; }
botao(){ js "global.vp.notify_button(global.get_current_time()*1000,1,$1); 1" >/dev/null; sleep .2; }
centro(){ val "let i=$1; let [x,y]=i.get_transformed_position(); [Math.round(x+i.width*i.scale_x/2),Math.round(y+i.height/2)].join(' ')"; }
mover 600 400
afirma 'saida restaura icones' "[$I.scale_x,$V.translation_x].join()" 1,0
js "$S.set_int('dock-magnification',0)" >/dev/null
mover $(centro "$I")
afirma 'zoom independente' "[$I.scale_x,$S.get_int('dock-icon-size')].join()" 1,40
mover 600 400
js "$S.reset('dock-magnification')" >/dev/null
js "$I.animateLaunch(); 1" >/dev/null; sleep .13
afirma 'salto na abertura' "$I.translation_y<0" true
sleep .5; afirma 'icone volta ao lugar' "$I.translation_y" 0
js "$S.set_boolean('dock-power-save',true); $I.animateLaunch(); $D._onda(960); 1" >/dev/null; sleep .2
afirma 'economia pausa vidro, salto e onda' "[!!$D.fundo.get_effect('beira-vidro'),$I.translation_y,$I.scale_x,$D._largura].join()" false,0,1,0
js "$S.reset('dock-power-save')" >/dev/null
afirma 'economia preserva ajustes' "!!$D.fundo.get_effect('beira-vidro') && $S.get_boolean('dock-funnel')" true
$G org.gnome.desktop.interface enable-animations false; sleep .3
mover $(centro "$I")
js "$I.animateLaunch(); 1" >/dev/null
afirma 'sem animacoes nao salta' "$I.translation_y" 0
afirma 'sem animacoes nao amplia' "$I.scale_x" 1
mover 600 400
$G org.gnome.desktop.interface enable-animations true; sleep .3
read -r X Y <<<"$(centro "$D._separador")"
mover "$X" "$Y"; read -r X Y <<<"$(centro "$D._separador")"
mover "$X" "$Y"; botao 1; mover "$X" "$((Y-12))"; botao 0
afirma 'arrastar aumenta a dock' "$S.get_int('dock-icon-size')" 52
mover 600 400
js "$D._separador.grab_key_focus(); for (let v of [1,0]) global.vk.notify_keyval(global.get_current_time()*1000,imports.gi.Clutter.KEY_Down,v); 1" >/dev/null; sleep .4
afirma 'seta para baixo diminui a dock' "$S.get_int('dock-icon-size')" 50
mkdir -p "$SAIDA/pasta"
touch "$SAIDA/pasta/"{um.txt,dois.png,tres.pdf,quatro.csv,.oculto,cinco.part}
js "$D.pilha.pasta='$SAIDA/pasta'" >/dev/null
mover $(centro "$D._downloads"); botao 1; botao 0; sleep .6; foto downloads
afirma 'clique em Downloads abre pilha' "$D.pilha.menu.isOpen" true
afirma 'pilha filtra ocultos e incompletos' "$D.pilha.grade.get_children().map(l=>l.get_n_children()).join()" 3,1
js "global.alvo=null; $D.pilha.abrir=f=>{global.alvo=f.get_parent().get_path()}; $D.pilha.grade.get_first_child().get_first_child().emit('clicked',1); 1" >/dev/null; sleep .3
afirma 'abre arquivo da pasta certa e fecha' "[global.alvo==='$SAIDA/pasta', $D.pilha.menu.isOpen].join()" true,false
js "global.vp.notify_absolute_motion(global.get_current_time()*1000,600,400); $S.set_boolean('autohide',true); 1" >/dev/null
js "$S.set_boolean('downloads-fan',true); $S.set_boolean('downloads-by-name',true); $D.pilha.menu.open(); 1" >/dev/null; sleep .7; foto leque
afirma 'leque em ordem alfabetica' "$D.pilha.grade.get_children().map(l=>l.get_first_child().accessible_name).join()" dois.png,quatro.csv,tres.pdf,um.txt
js "$D.pilha.menu.close(false); $S.reset('downloads-fan'); $S.reset('downloads-by-name'); 1" >/dev/null
janela org.cros.Um 1; sleep 2; js 'global.display.focus_window?.maximize()' >/dev/null; sleep 1
afirma 'menu do app ativo' "!!$B._topo._app.menu._app" true
js "$B._topo._app.menu.open()" >/dev/null; sleep .5
afirma 'abre menu do app' "$B._topo._app.menu.isOpen" true
js "$B._topo._app.menu.close(false)" >/dev/null; sleep .3
afirma 'janela maximizada oculta so a dock' "[$D.painel.translation_y>0, Main.panel.translation_y].join()" true,0
afirma 'painel opaco com janela maximizada' "Main.panel.get_theme_node().get_background_color().alpha" 255
js "$S.reset('autohide')" >/dev/null; sleep .5
js 'global.janelaMac=global.display.focus_window; global.janelaMac.unmaximize(); 1' >/dev/null; sleep .6
afirma 'painel recupera transparencia' "Main.panel.get_theme_node().get_background_color().alpha<255" true
js 'global.janelaMac.minimize(); 1' >/dev/null; sleep .9; foto minimizada
afirma 'minimizada junto da lixeira' "$D._miniaturas.get_n_children()" 1
js "$D._miniaturas.get_first_child()?.emit('clicked',1)" >/dev/null; sleep .9
afirma 'miniatura restaura janela certa' "[global.janelaMac.minimized,global.janelaMac.has_focus(),$D._miniaturas.get_n_children()].join()" false,true,0
tema chromeos
afirma 'restaura barra original' "[Main.layoutManager.panelBox.y,Main.panel.height].join()" 1032,48
tema macos
afirma 'tamanho proprio da dock persiste' "$S.get_int('dock-icon-size')" 50
js "$S.reset('dock-icon-size')" >/dev/null; tema chromeos
afirma 'remove menu do tema' "!!Main.panel.statusArea['beira-sistema']" false
if grep -nE "$UUID|already disposed|JS ERROR" "$SAIDA/shell.log" | head -8 | grep .; then FALHAS=$((FALHAS+1)); fi
