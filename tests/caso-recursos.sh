N="$EXT._recursos"; S="$EXT._settings"; P="Main.panel.statusArea['chromeos-recursos']"; W="global.get_window_actors().map(a=>a.meta_window)"
espera(){ for _ in $(seq 50); do [ "$(val "$2")" = "$3" ] && break; sleep .15; done; afirma "$1" "$2" "$3"; }
NOMES="[...$N._linhas.values()].map(l=>l.item.nome+' '+l.detalhe.text).join('|')"; BOTOES="[...$N._linhas.values()].map(l=>l.botao.label).join()"
R=$(mktemp -d); unidade(){ mkdir -p "$R/$1"; printf 'anon %s\nfile 999999999999\nshmem 0\n' "$(($2*1048576))" >"$R/$1/memory.stat"; echo $(($3*1048576)) >"$R/$1/memory.swap.current"; }
unidade app-um-11.scope 1500 0; unidade app-dois-22.scope 2000 1072; unidade imagens.service 700 0; unidade dbus.service 9000 0; unidade leve.service 10 0
afirma 'vem desligado, sem medir' "[!!$P,$N._id].join()" false,0
js "$S.set_boolean('resource-monitor',true); 1" >/dev/null; sleep .5
afirma 'icone na barra, com o mesmo espaco' "[$P.container.width,$N._id>0].join()" 34,true
afirma 'le o processador de verdade' "let c=$N._lerCpu(); [c.total>0,c.parado>0,c.parado<c.total].join()" true,true,true
janela org.cros.Um 1; janela org.cros.Dois 2; sleep 3
js "let n=$EXT._memoria; global.paradas=[]; global.medida={total:16*2**30,livre:4*2**30,trocaTotal:32*2**30,trocaLivre:24*2**30,espera:0}; n._raiz='$R'; n.medir=()=>global.medida; n._unidadeDe=pid=>{let w=$W.find(w=>w.get_pid()===pid); return w?.title.includes('Um')?'app-um-11.scope':w?.title.includes('Dois')?'app-dois-22.scope':null}; n._servicoDaPessoa=async nome=>nome==='dbus.service'?null:nome; n._pararServico=nome=>global.paradas.push(nome); let t=0; $N._lerCpu=()=>({total:t+=100,parado:t*0.75}); 1" >/dev/null
js "$N._medir(); $P.menu.open(); 1" >/dev/null; espera 'lista do mais pesado ao mais leve, sem o que e do sistema' "$NOMES" 'org.cros.Dois 3,0 GB|org.cros.Um 1,5 GB|imagens.service 700 MB'
sleep .6; foto recursos
afirma 'as medidas' "Object.values($N._medidores).slice(0,3).map(m=>m.detalhe.text+' '+m.barra.value).join('|')" '12,0 GB de 16,0 GB 0.75|8,0 GB de 32,0 GB 0.25|25% 0.25'
espera 'e o armazenamento' "$N._medidores.disco.detalhe.text.endsWith(' livres')" true
afirma 'app fecha, servico para' "$BOTOES" Fechar,Fechar,Parar
afirma 'menu acima da barra' "let a=$P.menu.actor; let [x,y]=a.get_transformed_position(); [y>=0,y+a.height<=1034,x+a.width<=1920].join()" true,true,true
unidade app-um-11.scope 9000 0; espera 'aberto, atualiza sem trocar as linhas de lugar' "$NOMES" 'org.cros.Dois 3,0 GB|org.cros.Um 8,8 GB|imagens.service 700 MB'
js "[...$N._linhas.values()][2].botao.emit('clicked',1); 1" >/dev/null; sleep .3; afirma 'parar um servico mantem o menu' "[global.paradas.join(),$P.menu.isOpen].join()" imagens.service,true
rm -r "$R/imagens.service"; espera 'o que parou sai da lista' "$N._linhas.size" 2
js "[...$N._linhas.values()][0].botao.emit('clicked',1); 1" >/dev/null; sleep 1.2
afirma 'fechar um app fecha so ele, e o menu' "[$W.filter(w=>w.title?.includes('Dois')).length,$W.filter(w=>w.title?.includes('Um')).length,$P.menu.isOpen].join()" 0,1,false
js "global.medida.livre=1*2**30; global.medida.trocaTotal=0; $N._medir(); 1" >/dev/null; sleep .3; foto recursos-aperto
COR="$N._icone.has_style_class_name('chromeos-recursos-aperto')"; afirma 'memoria no fim: o icone muda de cor' "let c=$N._icone.get_theme_node().get_foreground_color(); [$COR,c.red>c.blue+80].join()" true,true
js "$P.menu.open(); 1" >/dev/null; sleep .6; afirma 'sem swap, a linha dele some' "$N._medidores.troca.ator.visible" false
js "$P.menu.close(); global.medida.livre=9*2**30; $N._medir(); 1" >/dev/null; afirma 'com folga, volta ao normal' "$COR" false
js "$P.menu.open(); $EXT.disable(); 1" >/dev/null; sleep .4; js "$EXT.enable(); 1" >/dev/null; espera 'desativar com o menu aberto e ativar' "!!$P" true
js "$S.set_boolean('resource-monitor',false); 1" >/dev/null; sleep .3; afirma 'desligar tira o icone e para de medir' "[!!$P,$N._id].join()" false,0
# configurações: pedir de novo traz a janela que já existe
PREF="$W.filter(w=>w.title==='Beira')"; js "$EXT.openPreferences(); 1" >/dev/null; for _ in $(seq 40); do [ "$(val "$PREF.length")" = 1 ] && break; sleep .3; done; sleep 1
js "$W.find(w=>w.title?.includes('Um')).activate(global.get_current_time()); 1" >/dev/null; sleep .5; afirma 'outra janela na frente' "$PREF[0].has_focus()" false
js "$EXT.openPreferences(); 1" >/dev/null; sleep .6; afirma 'pedir de novo traz as configuracoes' "[$PREF.length,$PREF[0].has_focus()].join()" 1,true
rm -r "${R:?}"
if grep -nE "$UUID|already disposed|JS ERROR|Unhandled promise" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
