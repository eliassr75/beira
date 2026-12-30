S="$EXT._settings"; AF=org.gnome.desktop.app-folders
js "$S.set_string('shelf-layout','macos'); 1" >/dev/null; sleep 1
N="$EXT._barras.principal.launcher._painel"; M="$N.menu"; P="$N._paginas"
gsettings set $AF folder-children "[]"
js 'const C=imports.gi.Clutter; let s=global.stage.context.get_backend().get_default_seat(); global.vp=s.create_virtual_device(C.InputDeviceType.POINTER_DEVICE); global.vk=s.create_virtual_device(C.InputDeviceType.KEYBOARD_DEVICE); 1' >/dev/null
mouse(){ js "global.vp.notify_absolute_motion(global.get_current_time(),$1,$2)" >/dev/null; sleep .06; }
aperta(){ js "global.vp.notify_button(global.get_current_time(),1,$1)" >/dev/null; sleep .06; }
tecla(){ js "global.vk.notify_keyval(global.get_current_time(),imports.gi.Clutter.KEY_$1,1); global.vk.notify_keyval(global.get_current_time(),imports.gi.Clutter.KEY_$1,0)" >/dev/null; sleep .45; }
centro(){ val "let a=$1; let [x,y]=a.get_transformed_position(); [Math.round(x+a.width*${2:-0.5}),Math.round(y+a.height/2-8)].join(' ')"; }
arrasta(){ local a=($1) b=($2) i; mouse ${a[0]} $((a[1]-3)); mouse ${a[@]}; aperta 1; for i in 1 2 3 4 5 6; do mouse $((a[0]+(b[0]-a[0])*i/6)) $((a[1]+(b[1]-a[1])*i/6)); done; mouse ${b[0]} $((b[1]+1)); sleep .25; [ -n "${3:-}" ] && foto "$3"; }
solta(){ aperta 0; sleep .9; }
js "$M.open(); 1" >/dev/null; sleep .9; js "$N._ativarApp=()=>{}; 1" >/dev/null; mouse 900 200; mouse 905 205; foto paginas
echo "      apps $(val "$N._ordem.length") paginas $(val "$P.total") grade $(val "[$N._colunas,$N._filas].join('x')")"
afirma 'mais de uma pagina, sem rolagem' "[$P.total===Math.ceil($N._ordem.length/($N._colunas*$N._filas)),$P.total>1,$N._rolagem.vadjustment.upper<=$N._rolagem.vadjustment.page_size].join()" true,true,true
afirma 'so a primeira pagina a vista' "(()=>{const [x]=$P.visor.get_transformed_position(); return $P._paginas.map(p=>Math.round((p.get_transformed_position()[0]-x)/$P.visor.width)).slice(0,2).join()})()" 0,1
afirma 'nada cortado na largura' "(()=>{const [x]=$P.visor.get_transformed_position(); const b=$N._todos[$N._colunas-1]; return b.get_transformed_position()[0]+b.width<=x+$P.visor.width+1})()" true
afirma 'bolinhas' "[$P._bolinhas.nPages===$P.total,$P._bolinhas.visible].join()" true,true
tecla Page_Down; afirma 'Page Down' "[$P.atual,Math.round($P._progresso)].join()" 1,1; foto pagina2; tecla Page_Up; afirma 'Page Up' "$P.atual" 0
mouse $(centro "$P.visor"); js 'global.vp.notify_discrete_scroll(global.get_current_time(),imports.gi.Clutter.ScrollDirection.DOWN,imports.gi.Clutter.ScrollSource.WHEEL); 1' >/dev/null; sleep .6
afirma 'roda do mouse' "$P.atual" 1
# Dois dedos: o gesto acompanha e termina na página mais próxima.
js 'const C=imports.gi.Clutter; for (let i=0;i<2;i++) global.vp.notify_scroll_continuous(global.get_current_time(),-80,0,C.ScrollSource.FINGER,C.ScrollFinishFlags.NONE); 1' >/dev/null; sleep .1
afirma 'dois dedos acompanham' "(p=>p>0&&p<1)($P._progresso)" true
js 'const C=imports.gi.Clutter; for (let i=0;i<2;i++) global.vp.notify_scroll_continuous(global.get_current_time(),-80,0,C.ScrollSource.FINGER,C.ScrollFinishFlags.NONE); global.vp.notify_scroll_continuous(global.get_current_time(),0,0,C.ScrollSource.FINGER,C.ScrollFinishFlags.HORIZONTAL); 1' >/dev/null; sleep .8
afirma 'dois dedos voltam a pagina' "[$P.atual,$P._progresso].join()" 0,0
js "$P._bolinhas.get_child_at_index(1).emit('clicked',1); 1" >/dev/null; sleep .5; afirma 'bolinha' "$P.atual" 1; tecla Page_Up
js "global.o=$N._ordem.slice(0,4); 1" >/dev/null
arrasta "$(centro "$N._todos[0]")" "$(centro "$N._todos[2]" 0.92)" reordenando
afirma 'marca o lugar' "$N._arrasto._alvo?.has_style_class_name('depois')" true
solta; afirma 'arrastar muda a ordem' "$N._ordem.slice(0,3).map(i=>global.o.indexOf(i)).join()" 1,2,0
afirma 'grava e continua aberto' "[$S.get_strv('launcher-order').length===$N._ordem.length,$M.isOpen].join()" true,true
arrasta "$(centro "$N._todos[0]")" "$(centro "$N._todos[1]")" ; solta; tecla Return; tecla Escape; sleep .4
afirma 'soltar no centro cria pasta' "[$N._listaDePastas.length,$N._botoesDePasta.length,$N._listaDePastas[0]?.apps.length].join()" 1,1,2; foto com-pasta
arrasta "$(centro "$N._botoesDePasta[0]")" "$(centro "$N._todos[1]" 0.92)"; solta
# (a pasta nasceu em 0)
afirma 'a pasta tambem muda de lugar' "$N._ordem.findIndex(i=>i.startsWith('pasta:'))" 2
js "$N._abrirMenuDoApp($N._todos[0]); 1" >/dev/null; sleep .5
js "global.i=$N._todos[0].app.get_id(); $N._menuDoApp._getMenuItems().find(i=>i.label?.text==='Mover para a frente').activate(imports.gi.Clutter.get_current_event()); 1" >/dev/null; sleep .8
afirma 'mover pelo menu, sem mouse' "[$N._ordem.indexOf(global.i),$M.isOpen].join()" 1,true
# Segurar na borda vira a página
a=($(centro "$N._todos[2]")); b=($(val "let [x,y]=$N._rolagem.get_transformed_position(); [Math.round(x+$N._rolagem.width-12),Math.round(y+200)].join(' ')"))
arrasta "${a[*]}" "${b[*]}"; for _ in $(seq 12); do [ "$(val "$P.atual")" = 1 ] && break; sleep .15; done
afirma 'segurar na borda vira a pagina' "$P.atual>=1" true; mouse 1700 300; solta
js "$M.close(); 1" >/dev/null; sleep .5; js "$M.open(); 1" >/dev/null; sleep .7; afirma 'abre na primeira pagina' "$P.atual" 0
js "$N._busca.set_text('a'); 1" >/dev/null; sleep .6; afirma 'buscar esconde as paginas' "[$N._inicio.visible,$N._achados.visible].join()" false,true
js "$N._busca.set_text(''); $S.set_boolean('launcher-pages',false); 1" >/dev/null; sleep .7
afirma 'desligar volta a lista' "[!!$N._paginas,$N._todos.length>0].join()" false,true
js "$S.set_boolean('launcher-pages',true); $M.close(); 1" >/dev/null; gsettings set org.gnome.desktop.interface text-scaling-factor 1.5; sleep .6; js "$M.open(); 1" >/dev/null; sleep .8; foto texto-grande
afirma 'texto ampliado cabe sem rolar' "[$N._filas<5,$N._rolagem.vadjustment.upper<=$N._rolagem.vadjustment.page_size].join()" true,true
gsettings reset org.gnome.desktop.interface text-scaling-factor
js "$S.reset('launcher-pages'); $S.reset('launcher-order'); $S.reset('shelf-layout'); 1" >/dev/null; sleep 1
js "$EXT._barras.principal.launcher._painel.menu.open(); 1" >/dev/null; sleep .8; afirma 'ChromeOS sem paginas' "!!$EXT._barras.principal.launcher._painel._paginas" false
if grep -nE "$UUID|JS ERROR|CRITICAL|already disposed" "$SAIDA/shell.log" | head -8 | grep .; then FALHAS=$((FALHAS+1)); fi
