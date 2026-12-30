S="$EXT._settings"; D="$EXT._barras.principal.barra"; A="$EXT._barras.principal.apps"
for n in $(seq 35); do
    printf '[Desktop Entry]\nType=Application\nName=Teste %02d\nIcon=org.gnome.Calculator\nExec=/usr/bin/true\n' "$n" >"$XDG_DATA_HOME/applications/org.cros.Teste$n.desktop"
done
ids="Array.from({length:32},(_,i)=>'org.cros.Teste'+(i+1)+'.desktop')"
for _ in $(seq 80); do [ "$(val "$ids.every(id=>imports.gi.Shell.AppSystem.get_default().lookup_app(id))")" = true ] && break; sleep .15; done
js "$S.set_int('dock-icon-size',64); $S.set_string('shelf-layout','macos'); 1" >/dev/null; sleep 1
centro="let p=$D.painel; Math.abs(p.get_transformed_position()[0]+p.width/2-400)<2 && p.width<=800"
afirma 'dock curta centralizada' "$centro" true
foto curta
js "global.settings.set_strv('favorite-apps',$ids); 1" >/dev/null; sleep 1.6
janela org.cros.TesteMin 4; sleep 2
js 'for(let a of global.get_window_actors()) if(a.meta_window.title?.startsWith("org.cros.TesteMin")) a.meta_window.minimize(); 1' >/dev/null; sleep 1.2
foto cheia
afirma 'dock cheia centralizada' "$centro" true
afirma 'lixeira dentro da tela' "let b=$D._lixeira; b.get_transformed_position()[0]+b.width<=800" true
R="$A._rolagem"; AJ="$R.hadjustment"; L="$A._box.get_children().filter(i=>i.child?.app)"
afirma 'lista paginada com icones legiveis' "[$L.length,$A.iconSize,$AJ.upper>$AJ.page_size].join()" 33,32,true
afirma 'setas no inicio' "[$A._anterior.reactive,$A._proximaPagina.reactive].join()" false,true
afirma 'sem sobrepor Downloads' "$R.get_transformed_position()[0]+$R.width<=$D._downloads.get_transformed_position()[0]" true
J="global.get_window_actors().map(a=>a.meta_window).find(w=>w.title?.startsWith('org.cros.TesteMin'))"
afirma 'minimizada fora da pagina aponta para a seta' "Math.abs($J.get_icon_geometry()[1].x-$A._proximaPagina.child.get_transformed_position()[0])<2" true
js "$A._proximaPagina.emit('clicked',1); 1" >/dev/null; sleep .5; foto proxima
afirma 'avanca uma pagina' "Math.abs($AJ.value-$AJ.page_size)<1" true
js "$A._anterior.emit('clicked',1); 1" >/dev/null; sleep .4
afirma 'retorna ao inicio' "$AJ.value" 0
js "$L.at(-1).child.grab_key_focus(); 1" >/dev/null; sleep .6; foto ultima
afirma 'teclado revela ultimo app' "Math.abs($AJ.value+$AJ.page_size-$AJ.upper)<1" true
afirma 'setas no fim' "[$A._anterior.reactive,$A._proximaPagina.reactive].join()" true,false
afirma 'destino acompanha a pagina' "Math.abs($J.get_icon_geometry()[1].x-$L.at(-1).child.icon.icon.get_transformed_position()[0])<2" true
js "$S.set_boolean('dock-recent-apps',true); $S.set_strv('dock-folders',['$SAIDA']); 1" >/dev/null
for n in 33 34 35; do janela "org.cros.Teste$n" 1; done; sleep 2
js 'for(let a of global.get_window_actors()) if(a.meta_window.title?.startsWith("org.cros.Teste3")) a.meta_window.delete(global.get_current_time()); 1' >/dev/null; sleep 1.3; foto lotada
afirma 'sem icones cortados nas bordas' "let a=$AJ; $L.every(i=>i.x+i.width<=a.value+2 || i.x>=a.value+a.page_size-2 || (i.x>=a.value-2 && i.x+i.width<=a.value+a.page_size+2))" true
afirma 'recentes e pasta visiveis' "[$D._recentes.get_n_children(),$D._pastas.visible].join()" 4,true
afirma 'mantem a lista acessivel com todos os grupos' "[$R.width>=44,$D.painel.width<=800,$D._lixeira.get_transformed_position()[0]+$D._lixeira.width<=800].join()" true,true,true
js "$S.reset('dock-recent-apps'); $S.reset('dock-folders'); global.settings.set_strv('favorite-apps',[]); 1" >/dev/null; sleep .8
afirma 'desfaz paginacao sem perder tamanho escolhido' "[!!$R,$A.iconSize,$S.get_int('dock-icon-size')].join()" false,64,64
if grep -nE "$UUID|already disposed|JS ERROR|CRITICAL" "$SAIDA/shell.log" | head -8 | grep .; then FALHAS=$((FALHAS+1)); fi
