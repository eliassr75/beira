M="$EXT._barras.principal.launcher._painel.menu"; S="$EXT._settings"; P='Main.panel'; E="[$M.isOpen,Main.overview.visible].join()"
js 'const C=imports.gi.Clutter; global.vk=global.stage.context.get_backend().get_default_seat().create_virtual_device(C.InputDeviceType.KEYBOARD_DEVICE); 1' >/dev/null
super(){ js 'global.vk.notify_keyval(global.get_current_time(),imports.gi.Clutter.KEY_Super_L,1)' >/dev/null; js 'global.vk.notify_keyval(global.get_current_time(),imports.gi.Clutter.KEY_Super_L,0)' >/dev/null; sleep 1; }
super; afirma 'desligada: Super abre a visao geral' "$E" false,true
super; afirma 'desligada: Super fecha a visao geral' "$E" false,false
js "$S.set_boolean('super-launcher',true)" >/dev/null; sleep .3
super; foto super; afirma 'ligada: Super abre o launcher' "$E" true,false
super; afirma 'ligada: Super fecha o launcher' "$E" false,false
js 'Main.overview.show()' >/dev/null; sleep 1; super; afirma 'ligada: sai da visao geral' "$E" false,false
js "$P.toggleCalendar()" >/dev/null; sleep .8; super
afirma 'com outro menu aberto, nao interfere' "[$M.isOpen,$P.statusArea.dateMenu.menu.isOpen].join()" false,true
js "$P.closeCalendar()" >/dev/null; sleep .6
js "$S.set_boolean('autohide',true)" >/dev/null; janela org.cros.Um 1; sleep 2.5; js 'global.display.focus_window.maximize()' >/dev/null; sleep 1
super; foto super-oculta; afirma 'com a barra oculta, mostra a barra junto' "let a=$EXT._barras.principal.launcher._painel._conteudo; let [,y]=a.get_transformed_position(); [$M.isOpen,$P.translation_y,y+a.height<=1032].join()" true,0,true
super; sleep .8; afirma 'e as duas somem' "[$M.isOpen,$P.translation_y].join()" false,48
js "$S.reset('autohide'); global.display.focus_window.make_fullscreen()" >/dev/null; sleep 1.2
super; afirma 'em tela cheia, usa a visao geral' "$E" false,true
super; js 'global.display.focus_window?.unmake_fullscreen()' >/dev/null; sleep .8
js "$S.set_boolean('super-launcher',false)" >/dev/null; sleep .3
super; afirma 'desligar devolve o comportamento' "$E" false,true; super
js "$S.set_boolean('super-launcher',true); Main.extensionManager.disableExtension('$UUID')" >/dev/null; sleep .8
super; afirma 'sem a extensao, Super volta ao normal' "Main.overview.visible" true; super
js "Main.extensionManager.enableExtension('$UUID')" >/dev/null; sleep 1.2
super; afirma 'reativar mantem a opcao' "[$EXT._barras.principal.launcher._painel.menu.isOpen,Main.overview.visible].join()" true,false
if grep -nE "$UUID" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
