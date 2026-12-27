C="$EXT._celular"; S="$EXT._settings"; P=Main.panel; B="$P.statusArea['chromeos-celular']"
espera(){ for _ in $(seq 40); do [ "$(val "$2")" = "$3" ] && break; sleep .15; done; afirma "$1" "$2" "$3"; }
F=$(mktemp -d); mkfifo "$F/c"; afirma 'sem GSConnect, nada aparece' "!!$B" false
gjs -m "$RAIZ/tests/celular-falso.js" "$F/acao" <"$F/c" & exec 7>"$F/c"
espera 'servico no ar' "!!$C._dono" true; sleep .5; afirma 'celular desconectado nao aparece' "!!$B" false
echo ligar >&7; espera 'conectou: bateria na barra' "[$C._porcento?.text,$C._porcento?.visible].join()" 80%,true
js "$B.menu.open(); 1" >/dev/null; sleep .8; foto celular
afirma 'nome e bateria no menu' "$C._titulo.label.text" 'Celular de teste · 80%'
afirma 'so as acoes que o celular aceita' "$C._itens.filter(([,i])=>i.visible).map(([a])=>a).join()" share,ring
js "$C._itens[0][1].activate(imports.gi.Clutter.get_current_event()); 1" >/dev/null; sleep .6
[ "$(cat "$F/acao")" = share ] && echo 'ok    enviar arquivo chega ao GSConnect' || { echo 'FALHA enviar arquivo'; FALHAS=$((FALHAS+1)); }
echo 'bateria 15' >&7; espera 'bateria acompanha' "[$C._porcento.text,$C._titulo.label.text].join('|')" '15%|Celular de teste · 15%, carregando'
echo desligar >&7; espera 'desconectou: some' "!!$B" false
echo ligar >&7; espera 'voltou' "!!$B" true
js "$S.set_boolean('phone',false); 1" >/dev/null; sleep .5; afirma 'desligado nas configuracoes: some' "!!$B" false
js "$S.set_boolean('phone',true); 1" >/dev/null; espera 'religado: volta' "!!$B" true
js "$EXT.disable(); 1" >/dev/null; sleep .4; afirma 'desativar tira' "!!$B" false; js "$EXT.enable(); 1" >/dev/null; espera 'ativar devolve' "!!$B" true
echo sair >&7; espera 'GSConnect fechou: some' "!!$B" false; exec 7>&-; rm -r "${F:?}"
js "Main.extensionManager.openExtensionPrefs('$UUID','',{}); 1" >/dev/null; sleep 4; foto preferencias
afirma 'preferencias abrem' "global.get_window_actors().some(a=>a.meta_window.title?.includes('ChromeOS'))" true
if grep -nE "$UUID|this.bin is undefined" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
