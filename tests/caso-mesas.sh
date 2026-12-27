M="$EXT._mesas"; S="$EXT._settings"; P=Main.panel; W=global.workspace_manager; WM=org.gnome.desktop.wm.preferences
espera(){ for _ in $(seq 40); do [ "$(val "$2")" = "$3" ] && break; sleep .15; done; afirma "$1" "$2" "$3"; }
$G $WM workspace-names "['Antiga']"
cfg(){ echo "$(gsettings get org.gnome.mutter dynamic-workspaces) $(gsettings get $WM num-workspaces) $(gsettings get $WM workspace-names)"; }
igualC(){ [ "$(cfg)" = "$2" ] && echo "ok    $1" || { echo "FALHA $1: obtido [$(cfg)], esperado [$2]"; FALHAS=$((FALHAS+1)); }; }
ANTES=$(cfg); afirma 'desligado: sem botao' "!!$P.statusArea['chromeos-mesas']" false
janela org.cros.Um 1; sleep 2.5
js "$S.set_boolean('named-desks',true); 1" >/dev/null; sleep .8
afirma 'botao logo depois do launcher' "$P._leftBox.get_children().indexOf($M._botao.container)" 1
afirma 'mostra a mesa atual' "$M._rotulo.text" Antiga
N0=$(val "$W.n_workspaces"); L="$M._lista.get_children()"
js "$M._botao.menu.open(); 1" >/dev/null; sleep .6
js "$M._lista.get_last_child().emit('clicked',1)" >/dev/null; sleep .5
afirma 'nova mesa, ja mudando o nome' "[$W.n_workspaces-$N0,$M._editando===$N0,global.stage.key_focus===$L[$N0].clutter_text].join()" 1,true,true
js "$L[$N0].text='Estudo'; $L[$N0].clutter_text.activate(); 1" >/dev/null; sleep .5; foto mesas
afirma 'botoes da linha separados' "const f=$L[0].get_children().map(c=>[c.get_transformed_position()[0],c.width]); f.slice(1).every(([x],i)=>x-f[i][0]-f[i][1]>=4)" true
afirma 'nome gravado onde o GNOME guarda' "imports.gi.Meta.prefs_get_workspace_name($N0)" Estudo
js "$L[0].get_child_at_index(1).emit('clicked',1)" >/dev/null; sleep .3; js "$L[0].text='  '; $L[0].clutter_text.activate(); 1" >/dev/null; sleep .3
afirma 'nome vazio mantem o antigo' "$M._nomes[0]" Antiga
js "$L[$N0].get_first_child().emit('clicked',1)" >/dev/null; sleep .8
afirma 'clicar troca de mesa e fecha' "[$W.get_active_workspace_index()===$N0,$M._rotulo.text,$M._botao.menu.isOpen].join()" true,Estudo,false
js "$W.get_workspace_by_index(0).activate(0); 1" >/dev/null; sleep 1; espera 'mesa vazia nao some' "$W.n_workspaces-$N0" 1
JA="global.get_window_actors().map(a=>a.meta_window).find(w=>w.title==='org.cros.Um 0')"
js "$JA.change_workspace_by_index($N0,false); $M._botao.menu.open(); 1" >/dev/null; sleep .6; js "$L[0].get_last_child().emit('clicked',1)" >/dev/null; sleep .8
afirma 'remover leva o nome certo embora' "[$W.n_workspaces-$N0,$M._nomes.includes('Antiga'),$M._nomes.at(-1)].join()" 0,false,Estudo
afirma 'e a janela continua na mesa dela' "$M._nomes[$JA.get_workspace().index()]" Estudo
js "$L[$N0-1].get_last_child().emit('clicked',1)" >/dev/null; sleep .8
afirma 'remover a mesa com janela nao fecha a janela' "!!$JA" true
js "while($W.n_workspaces>1) $M._apagar(0); 1" >/dev/null; sleep .5; afirma 'a ultima nao pode ser removida' "$L[0].get_n_children()" 2
js "$M._botao.menu.close(); 1" >/dev/null; sleep .4
js "$P._updatePanel(); 1" >/dev/null; sleep .4; afirma 'mantem o lugar apos mudar sessao' "$P._leftBox.get_children().indexOf($M._botao.container)" 1
js "$S.set_string('apps-position','left'); 1" >/dev/null; sleep .5; foto mesas-esquerda; js "$S.reset('apps-position'); 1" >/dev/null
js "$EXT.disable(); 1" >/dev/null; sleep .6; igualC 'desativar devolve as areas de trabalho' "$ANTES"
js "$EXT.enable(); 1" >/dev/null; sleep .8; afirma 'ativar traz as mesas' "!!$P.statusArea['chromeos-mesas']" true
js "$S.set_boolean('named-desks',false); 1" >/dev/null; sleep .6; igualC 'desligar tambem devolve' "$ANTES"
if grep -nE "$UUID|this.bin is undefined" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
