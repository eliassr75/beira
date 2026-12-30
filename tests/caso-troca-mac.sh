C="$EXT._celular"; S="$EXT._settings"; P=Main.panel; B="$P.statusArea['chromeos-celular']"
espera(){ for _ in $(seq 40); do [ "$(val "$2")" = "$3" ] && break; sleep .15; done; afirma "$1" "$2" "$3"; }
F=$(mktemp -d); mkfifo "$F/c"; afirma 'sem GSConnect, nada aparece' "!!$B" false
gjs -m "$RAIZ/tests/celular-falso.js" "$F/acao" <"$F/c" & exec 7>"$F/c"
espera 'servico no ar' "!!$C._dono" true; sleep .5; afirma 'celular desconectado nao aparece' "!!$B" false
echo ligar >&7; espera 'conectou: bateria na barra' "[$C._porcento?.text,$C._porcento?.visible].join()" 80%,true
js "for (const k of ['clipboard-history','task-list','named-desks']) $S.set_boolean(k,true); $S.set_value('task-items',new imports.gi.GLib.Variant('a(bsx)',[[false,'Comprar',0]])); $EXT._perfis.alternar('work'); 1" >/dev/null
sleep .7
js "$EXT._foco.iniciar(25); imports.gi.St.Clipboard.get_default().set_text(imports.gi.St.ClipboardType.CLIPBOARD,'Teste'); 1" >/dev/null
sleep .7
estado="[$EXT._historico._itens[0]?.texto,$EXT._foco._bloco.checked,$EXT._tarefas._lista.get_children().length,$EXT._perfis.atual,$C._porcento.text,$EXT._mesas._botao.visible].join()"
for tema in chromeos macos chromeos; do
    js "$S.set_string('shelf-layout','$tema')" >/dev/null; sleep 1
    afirma "recursos ativos em $tema" "$estado" 'Teste,true,1,work,80%,true'
    foto "recursos-$tema"
done
echo sair >&7; espera 'remove indicador antes de sair' "!!$B" false; exec 7>&-; rm -r "${F:?}"
if grep -nE "$UUID|JS ERROR|CRITICAL" "$SAIDA/shell.log" | head -8 | grep .; then FALHAS=$((FALHAS+1)); fi
