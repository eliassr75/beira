. "$RAIZ/tests/encaixes-comum.sh"
solto "$um" 300; js "$um.activate(global.get_current_time())" >/dev/null; sleep .4
tecla Super_L z; foto encaixes-teclado; afirma 'Super+Z abre o painel com a primeira parte marcada' "[!!$N._painel,global.stage.get_key_focus()===$CEL[0].ator].join()" true,true
tecla Right; tecla Return; fica 'setas e Enter encaixam' "$um" 960,0,960,1032
tecla Super_L z; tecla Escape; afirma 'Esc fecha sem mexer na janela' "[!!$N._painel,Main.modalCount,$um.get_frame_rect().x].join()" false,0,960
js "$um.maximize()" >/dev/null; sleep .8; tecla Super_L z; tecla Return; fica 'tambem parte de uma janela maximizada' "$um" 0,0,960,1032
# janela flutuante
solto "$um" 300; js "$um.activate(global.get_current_time())" >/dev/null; sleep .4; tecla Super_L z; js "$CEL.at(-1).ator.emit('clicked',1)" >/dev/null; sleep .8; foto encaixes-flutuante
afirma 'flutuante: por cima, no canto de baixo' "let r=$um.get_frame_rect(); [$um.is_above(),r.x+r.width>1880,r.y+r.height>1000&&r.y+r.height<=1032,r.width<800].join()" true,true,true,true
tecla Super_L z; js "$CEL.at(-1).ator.emit('clicked',1)" >/dev/null; sleep .8
afirma 'de novo: volta ao que era' "let r=$um.get_frame_rect(); [$um.is_above(),r.x,r.y,r.width,r.height].join()" false,300,300,500,300
tecla Super_L z; js "$CEL.at(-1).ator.emit('clicked',1)" >/dev/null; sleep .6; js "$um.maximize()" >/dev/null; sleep .6
afirma 'maximizar deixa de flutuar' "$um.is_above()" false
# sugestao
js "$S.set_boolean('snap-suggestions',true)" >/dev/null; solto "$um" 300; solto "$dois" 900; G="$N._sugestao"
js "$um.activate(global.get_current_time())" >/dev/null; sleep .4; tecla Super_L z; tecla Return; sleep 1; foto encaixes-sugestao
afirma 'sugere outra janela para o lado vazio' "let [x]=$G.area.get_transformed_position(); [$G.cartoes.length,$G.cartoes[0]._janela===$dois,x>=960].join()" 1,true,true
tecla Return; fica 'escolher completa o par' "$dois" 960,0,960,1032; sleep .6; foto encaixes-par
afirma 'e a primeira continua no lugar, sem sugerir mais' "[$um.get_frame_rect().width,!!$G,Main.modalCount].join()" 960,false,0
js "$um.activate(global.get_current_time())" >/dev/null; sleep .4; tecla Super_L z; tecla Return; sleep 1; afirma 'lado ja ocupado: nao sugere' "!!$G" false
solto "$dois" 900; js "$um.activate(global.get_current_time())" >/dev/null; sleep .4; tecla Super_L z; tecla Return; sleep 1
mouse 300 500; aperta; solta; afirma 'clicar fora dispensa' "[!!$G,Main.modalCount,$dois.get_frame_rect().width].join()" false,0,500
js "$dois.minimize()" >/dev/null; sleep .6; js "$um.activate(global.get_current_time())" >/dev/null; sleep .3; tecla Super_L z; tecla Return; sleep 1; tecla Return
fica 'minimizada tambem pode completar' "$dois" 960,0,960,1032
solto "$dois" 900; js "$um.activate(global.get_current_time())" >/dev/null; sleep .4; tecla Super_L z; tecla Return; sleep 1; js "$dois.delete(global.get_current_time())" >/dev/null; sleep 1
afirma 'fechar a unica sugerida fecha a sugestao' "[!!$G,Main.modalCount].join()" false,0
sem_erros
