N="$EXT._memoria"; S="$EXT._settings"; T=Main.messageTray
A="$T.getSources().flatMap(s=>s.notifications).filter(n=>n.title==='A memória está acabando')"
W="global.get_window_actors().map(a=>a.meta_window)"
# Medidas e grupos de processos falsos: nada aqui depende da memória do computador.
R=$(mktemp -d); unidade(){ mkdir -p "$R/$1"; printf 'anon %s\nfile 999999999999\nshmem 0\n' "$(($2*1048576))" >"$R/$1/memory.stat"; echo $(($3*1048576)) >"$R/$1/memory.swap.current"; }
unidade app-um-11.scope 1500 0; unidade app-extra.Um-11.scope 500 0; unidade app-dois-22.scope 3000 100; unidade imagens.service 10 18000; unidade dbus.service 9000 0; unidade app-leve-33.scope 50 0
medida(){ echo "{total:16*2**30,livre:$1*2**30,trocaTotal:32*2**30,trocaLivre:$2*2**30,espera:0}"; }
prepara(){ js "let n=$N; global.paradas=[]; n._raiz='$R'; n._medir=()=>global.medida; n._unidadeDe=pid=>{let w=$W.find(w=>w.get_pid()===pid); return w?.title.includes('Um')?'app-um-11.scope':w?.title.includes('Dois')?'app-dois-22.scope':null}; n._servicoDaPessoa=async nome=>nome==='imagens.service'?'Imagens':null; n._pararServico=nome=>global.paradas.push(nome); n._estado={}; 1" >/dev/null; }
mede(){ js "global.medida=$(medida "$1" "$2"); $N._verificar(); 1" >/dev/null; sleep .4; }
afirma 'ligado, le a memoria de verdade' "let m=$N._medir(); [m.total>2**30,m.livre>0,m.livre<m.total,$N._id>0].join()" true,true,true,true
janela org.cros.Um 1; janela org.cros.Dois 2; sleep 3
js "global.medida=$(medida 9 20); 1" >/dev/null; prepara
mede 9 20; mede 9 20; afirma 'com folga, nada' "$A.length" 0
mede 1 20; afirma 'um instante de aperto nao avisa' "$A.length" 0
mede 1 20; sleep .8; foto memoria
afirma 'aperto seguido avisa uma vez, por cima de tudo' "[$A.length,$A[0].urgency===3,!!$T._banner].join()" 1,true,true
afirma 'oferece os dois mais pesados, em ordem' "$A[0].actions.map(a=>a.label).join('|')" 'Fechar org.cros.Dois|Fechar org.cros.Um'
afirma 'diz quanto o maior usa' "$A[0].body.includes('org.cros.Dois usa 2,9 GB')" true
mede 1 20; mede 1 20; afirma 'nao repete' "$A.length" 1
js "$A[0].actions[0].activate(); 1" >/dev/null; sleep 1.2
afirma 'fechar pede ao app para fechar todas as janelas' "[$W.filter(w=>w.title?.includes('Dois')).length,$W.filter(w=>w.title?.includes('Um')).length,$A.length].join()" 0,1,0
mede 1 20; mede 1 20; afirma 'nao insiste logo depois' "$A.length" 0
prepara; mede 2.5 1; mede 2.5 1; sleep .6; foto memoria-swap
afirma 'swap no fim: conta o que esta no swap, ate sem janela' "$A[0].actions.map(a=>a.label).join('|')" 'Parar Imagens|Fechar org.cros.Um'
mede 9 20; sleep .4; afirma 'quando folga, o aviso some sozinho' "$A.length" 0
prepara; mede 2.5 1; mede 2.5 1; js "$A[0].actions[0].activate(); 1" >/dev/null; sleep .4; afirma 'parar um servico' "global.paradas.join()" imagens.service
js "$EXT._foco.iniciar(25)" >/dev/null; prepara; mede 1 20; mede 1 20; sleep .8; afirma 'aparece mesmo no modo foco' "!!$T._banner" true
js "$EXT._foco.parar(); $A.forEach(n=>n.destroy()); 1" >/dev/null; sleep .5
js "$W.find(w=>w.title?.includes('Um')).delete(global.get_current_time())" >/dev/null; sleep .8
prepara; mede 1 20; mede 1 20; afirma 'sem app conhecido, avisa sem botao' "[$A.length,$A[0].actions.length].join()" 1,0
js "$S.set_boolean('memory-warning',false)" >/dev/null; sleep .4; afirma 'desligar para tudo e tira o aviso' "[$N._id,$A.length].join()" 0,0
js "$S.set_boolean('memory-warning',true)" >/dev/null; sleep .3; afirma 'religar volta a medir' "$N._id>0" true
prepara; mede 1 20; mede 1 20; js "$EXT.disable(); 1" >/dev/null; sleep .5; afirma 'desativar a barra tira o aviso' "$A.length" 0
rm -r "$R"
if grep -nE "$UUID|this.bin is undefined|JS ERROR" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
