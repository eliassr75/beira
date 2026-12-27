. "$RAIZ/tests/encaixes-comum.sh"
rodada assistente
# opcao e limpeza
js "$S.set_boolean('snap-layouts',false)" >/dev/null; sleep .4; solto "$um" 300; pega "$um"; leva; afirma 'desligado: arrastar nao mostra' "!!$N._painel" false; mouse 900 500; solta
js "$um.activate(global.get_current_time())" >/dev/null; sleep .3; tecla Super_L z; afirma 'desligado: atalho tambem nao' "!!$N._painel" false
js "$S.set_boolean('snap-layouts',true)" >/dev/null; sleep .4; tecla Super_L z; js "$EXT.disable(); 1" >/dev/null; sleep .6
afirma 'desativar com o painel aberto limpa tudo' "[Main.modalCount,Main.uiGroup.get_children().filter(c=>c.name==='chromeosEncaixes').length].join()" 0,0
js "$EXT.enable(); 1" >/dev/null; sleep .8; js "$um.activate(global.get_current_time())" >/dev/null; sleep .3; tecla Super_L z; afirma 'e volta a funcionar' "!!$N._painel" true; tecla Escape
sem_erros
