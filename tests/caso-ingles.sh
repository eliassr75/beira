S="$EXT._settings"; P="$EXT._barras.principal.launcher.painel"
textos(){ echo "(() => { const l=[]; const v=a=>{ if(!a.visible) return; for(const t of [a.text,a.accessible_name,a.hint_text]) if(typeof t==='string'&&t) l.push(t); a.get_children().forEach(v); }; v($1); return l.join(' | '); })()"; }
# Letras que o inglês não usa: sobra de português.
SEM="[ãõçáéíóúâêô]"
sem_portugues(){ afirma "$1" "($(textos "$2").match(/$SEM/gi)??[]).join('')" ""; }
afirma 'boas-vindas nao aparece' "!!$EXT._boasVindas._dialogo" false
js "for (const c of ['clipboard-history','quick-note','named-desks','calendar-summary']) $S.set_boolean(c,true); 1" >/dev/null; sleep .8
js "$P.alternar(); 1" >/dev/null; sleep 1; foto en-launcher
afirma 'launcher' "$P._busca.hint_text" 'Search apps, files and the web, or do math'
js "$P._busca.set_text('1,000.5 + 1'); 1" >/dev/null; sleep .6; foto en-conta
afirma 'conta com virgula nos milhares' "$(textos "$P._achados").includes('1,000.5 + 1 = 1,001.5')" true
afirma 'busca em ingles' "$(textos "$P._achados").includes('in files, settings and more')" true
js "$P._busca.set_text(''); $P.alternar(); 1" >/dev/null; sleep .5
js "$EXT._atalhos.abrir(); 1" >/dev/null; sleep .7; foto en-atalhos
afirma 'teclas dos atalhos' "$(textos Main.layoutManager.modalDialogGroup).includes('1 to 9')" true
sem_portugues 'atalhos' "Main.layoutManager.modalDialogGroup"
js "$EXT._atalhos._dialogo?.close(); 1" >/dev/null; sleep .5
for m in "nota:$EXT._nota" "copias:$EXT._historico" "downloads:$EXT._tote" "mesas:$EXT._mesas"; do
    js "${m#*:}._botao.menu.open(); 1" >/dev/null; sleep .7; foto "en-${m%%:*}"; sem_portugues "${m%%:*}" "${m#*:}._botao.menu.box"
    js "${m#*:}._botao.menu.close(); 1" >/dev/null; sleep .3
done
js "$EXT._historico._mostrarAba?.(1); 1" >/dev/null
js "Main.panel.statusArea.quickSettings.menu.open(); 1" >/dev/null; sleep .8; foto en-rapidas
afirma 'configuracoes rapidas' "['Keep awake','Focus mode'].every(t=>$(textos "Main.panel.statusArea.quickSettings.menu.box").includes(t))" true
js "Main.panel.statusArea.quickSettings.menu.close(); 1" >/dev/null
js "$EXT.openPreferences(); 1" >/dev/null; sleep 4; js "global.get_window_actors().map(a=>a.meta_window).find(w=>w.title).move_resize_frame(true,600,0,760,1030); 1" >/dev/null; sleep .8; foto en-prefs
js "$S.set_string('shelf-layout','macos')" >/dev/null; sleep .8
I="$EXT._barras.principal.apps._box.get_children().find(c=>c.child?.app?.get_id()==='org.gnome.Nautilus.desktop').child"
js "$I.popupMenu(); 1" >/dev/null; sleep .5
afirma 'menu da dock em ingles' "[$I._menu._openWindowsHeader.label.text,$I._menu._toggleFavoriteItem.label.text,$I._menu._quitItem.label.text].join()" 'Open Windows,Remove from Dock,Quit Files'
js "$S.set_string('shelf-layout','chromeos')" >/dev/null; sleep .8
afirma 'trocar tema fecha o menu' "Main.modalCount" 0
if grep -nE "$UUID|already disposed|JS ERROR" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
