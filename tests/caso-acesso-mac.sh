S="$EXT._settings"; Q=Main.panel.statusArea.quickSettings
gsettings set org.gnome.desktop.app-folders folder-children "[]"
janela org.cros.Um 1; janela org.cros.Dois 1; sleep 2.5
js "$S.set_string('shelf-layout','macos'); $S.set_boolean('side-groups',true); $S.set_strv('control-pinned',['darkMode','media']); 1" >/dev/null; sleep 1.5
js 'global.vk=global.stage.context.get_backend().get_default_seat().create_virtual_device(imports.gi.Clutter.InputDeviceType.KEYBOARD_DEVICE); 1' >/dev/null
tecla(){ js "global.vk.notify_keyval(global.get_current_time(),imports.gi.Clutter.KEY_$1,1); global.vk.notify_keyval(global.get_current_time(),imports.gi.Clutter.KEY_$1,0); 1" >/dev/null; sleep .4; }
# O leitor de tela lê o nome do botão, o rótulo ligado a ele ou o texto dentro.
SEM="const St=imports.gi.St; const texto=a=>a instanceof St.Label?!!a.text:a.get_children().some(texto); const r=[]; const v=a=>{if(!a.mapped)return; if(a instanceof St.Button&&a.reactive&&!a.accessible_name&&!a.label_actor&&!a.label&&!texto(a))r.push((a.style_class||a.name||'?')+'<'+(a.get_parent()?.style_class||a.get_parent()?.name||'?')); a.get_children().forEach(v)}; v(Main.uiGroup); [...new Set(r)].join(' ')"
N="$EXT._barras.principal.launcher._painel"
afirma 'dock, painel e grupos com nome' "$SEM" ''
js "$N.menu.open(); 1" >/dev/null; sleep .8; afirma 'launcher com nome' "$SEM" ''
tecla Down; tecla Right; afirma 'setas andam na grade' "$N._ordem.indexOf(global.stage.key_focus?.app?.get_id()??'pasta:'+global.stage.key_focus?.pasta?.id)>=0" true
js "$N.menu.close(); $Q.menu.open(); 1" >/dev/null; sleep .8; afirma 'central com nome' "$SEM" ''
js "$Q.menu.close(); $EXT._widgets.organizar(); 1" >/dev/null; sleep .6; js "$EXT._widgets._acrescentar('clock'); 1" >/dev/null; sleep .3
afirma 'widgets com nome e foco' "[$EXT._widgets._cartoes[0].ator.accessible_name,$EXT._widgets._cartoes[0].ator.has_key_focus()].join()" Relógio,true
js "$EXT._widgets.concluir(); 1" >/dev/null
gsettings set org.gnome.desktop.interface enable-animations false; sleep .6
js "$N.menu.open(); $N._paginas.ir(1); 1" >/dev/null; sleep .1; afirma 'sem animacao, a pagina muda na hora' "Math.round($N._paginas._progresso*100)" 100
js "$N.menu.close(); [...$EXT._palco._botoes.values()][0].emit('clicked',1); 1" >/dev/null; sleep .8; afirma 'sem animacao, os grupos trocam' "$EXT._palco._botoes.size" 1
gsettings set org.gnome.desktop.a11y.interface high-contrast true; sleep .8; foto alto-contraste; afirma 'alto contraste sem perder nomes' "$SEM" ''
if grep -nE "$UUID|JS ERROR|CRITICAL|already disposed" "$SAIDA/shell.log" | head -8 | grep .; then FALHAS=$((FALHAS+1)); fi
