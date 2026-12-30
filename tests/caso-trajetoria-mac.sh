# Como as animações andam, quadro a quadro, para comparar com um vídeo. Uso: tests/rodar.sh tests/caso-trajetoria-mac.sh
S="$EXT._settings"; js "$S.set_string('shelf-layout','macos'); 1" >/dev/null; sleep 1; js 'Main.wm; 1' >/dev/null
janela org.cros.Um 1; sleep 2.2
medir(){ # nome expressão ação: imprime o tempo (ms) e o valor de cada quadro
    js "global.q=[]; global.t0=imports.gi.GLib.get_monotonic_time(); global.qid=global.stage.connect('after-paint',()=>{try{global.q.push([Math.round((imports.gi.GLib.get_monotonic_time()-global.t0)/1000),$2].join(':'))}catch(e){}}); $3; 1" >/dev/null
    sleep 1; echo "$1: $(val "global.stage.disconnect(global.qid); global.q.join(' ')")"; }
L="$EXT._barras.principal.launcher"; M="$L._painel.menu"; D="$EXT._barras.principal.barra"
F="(n=>(+n).toFixed(2))"
medir 'grade abre' "[$F($M.actor.scale_y),$F($M.actor.opacity/255)].join('/')" "$M.open()"
afirma 'termina no tamanho certo' "[$M.actor.scale_x,$M.actor.scale_y,$M.actor.opacity].join()" 1,1,255
medir 'grade fecha' "[$F($M.actor.scale_y),$F($M.actor.opacity/255)].join('/')" "$M.close()"
medir 'zoom da dock' "$F($D._downloads.scale_x)" "{const [x]=$D._downloads.get_transformed_position(); $D._onda(x+20)}"
medir 'zoom sai' "$F($D._downloads.scale_x)" "$D._onda(null)"
js "$M.open(); 1" >/dev/null; sleep .1; js "$M.close(); $M.open(); 1" >/dev/null; sleep .9; afirma 'abrir e fechar depressa nao deforma' "[$M.actor.scale_x,$M.actor.scale_y].join()" 1,1; js "$M.close(); 1" >/dev/null; sleep .4
$G org.gnome.desktop.interface enable-animations false; sleep .4; js "$M.open(); 1" >/dev/null; sleep .1; afirma 'sem animacoes, abre pronta' "$M.actor.scale_y" 1
