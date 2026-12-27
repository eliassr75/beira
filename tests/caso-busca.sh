L="$EXT._barras.principal.launcher"; N="$L._painel"; M="$N.menu"; S="$EXT._settings"
gjs -m "$RAIZ/tests/arquivos-falso.js" >"$SAIDA/consultas.txt" 2>&1 & FALSO=$!
js 'global.vk=global.stage.context.get_backend().get_default_seat().create_virtual_device(imports.gi.Clutter.InputDeviceType.KEYBOARD_DEVICE); 1' >/dev/null
tecla(){ js "global.vk.notify_keyval(global.get_current_time(),imports.gi.Clutter.KEY_$1,1); global.vk.notify_keyval(global.get_current_time(),imports.gi.Clutter.KEY_$1,0)" >/dev/null; sleep .4; }
abre(){ js "$M.open()" >/dev/null; sleep .8; }
busca(){ js "$N._busca.set_text('$1')" >/dev/null; sleep "${2:-1.3}"; }
LIN="$N._resultados.filter(b=>b.uri).map(b=>b.label_actor.text)"
gsettings reset org.gnome.desktop.search-providers disabled; sleep 1; abre
busca '12*12' .3; foto conta
afirma 'conta aparece primeiro' "$N._resultados[0].label_actor.text" '12*12 = 144'
tecla Return; sleep .6
js "global.colado=null; imports.gi.St.Clipboard.get_default().get_text(1,(c,t)=>{global.colado=t}); 1" >/dev/null; sleep .4
afirma 'Enter copia o resultado e fecha' "[global.colado,$M.isOpen].join()" 144,false
abre; busca '1000*1000' .3; js "$N._resultados[0].ativar()" >/dev/null; sleep .4
js "imports.gi.St.Clipboard.get_default().get_text(1,(c,t)=>{global.colado=t}); 1" >/dev/null; sleep .4
afirma 'copia sem ponto de milhar' "global.colado" 1000000
abre; busca '10 km em milhas' .3; foto conversao
afirma 'converte unidades' "$N._resultados[0].label_actor.text" '10 km em milhas = 6,21371192237 milhas'
busca relatorio 2; foto arquivos
afirma 'acha arquivos mesmo com o servico recem-aberto' "$LIN[0]" 'relatorio de vendas.pdf'
afirma 'no maximo 5, sem ocultos nem node_modules' "[$LIN.length,$N._resultados.some(b=>/oculto|node_modules/.test(b.uri??''))].join()" 5,false
afirma 'primeiro arquivo vira o padrao' "[$N._resultados[0].uri?.endsWith('vendas.pdf'),$N._resultados.filter(b=>b.has_style_class_name('padrao')).length].join()" true,1
afirma 'busca completa continua no fim' "$N._resultados.at(-1).label_actor.text.startsWith('Buscar')" true
js "global.aberto=null; $N._abrirArquivo=u=>{global.aberto=u}; 1" >/dev/null; tecla Return; sleep .5
afirma 'Enter abre o arquivo e fecha' "[global.aberto?.endsWith('relatorio%20de%20vendas.pdf'),$M.isOpen].join()" true,false
js "delete $N._abrirArquivo" >/dev/null
abre; busca calc; afirma 'app vem antes de arquivo' "$N._resultados[0].app?.get_id()" org.gnome.Calculator.desktop
: >"$SAIDA/antes"; A=$(wc -l <"$SAIDA/consultas.txt")
for t in rel rela relat relato relatorio; do js "$N._busca.set_text('$t')" >/dev/null; done; sleep 1.3
[ $(($(wc -l <"$SAIDA/consultas.txt")-A)) = 1 ] && echo 'ok    digitar rapido faz uma consulta so' || { echo 'FALHA consultas demais'; FALHAS=$((FALHAS+1)); }
busca lento .6; busca relatorio 2.2
afirma 'resposta atrasada nao se mistura' "[$LIN.length,$LIN.includes('lento.txt')].join()" 5,false
A=$(wc -l <"$SAIDA/consultas.txt"); busca r; busca '12*12'
[ "$(wc -l <"$SAIDA/consultas.txt")" = "$A" ] && echo 'ok    uma letra ou uma conta nao consulta arquivos' || { echo 'FALHA consultou sem precisar'; FALHAS=$((FALHAS+1)); }
busca lento .5; js "$M.close()" >/dev/null; sleep 1.8
afirma 'fechar no meio da consulta' "[$M.isOpen,$N._resultados.length].join()" false,0
ROT="$N._resultados.map(b=>b.label_actor.text)"
js "global.site=null; $N._abrirSite=u=>{global.site=u}; 1" >/dev/null
abre; busca 'zzqq nada' .4; foto web
afirma 'sem app, Enter pesquisa na web' "$ROT[0]" 'Pesquisar “zzqq nada” no Google'
tecla Return; sleep .4; afirma 'abre a pesquisa e fecha' "[global.site,$M.isOpen].join()" 'https://www.google.com/search?q=zzqq%20nada,false'
abre; busca 'github.com' .4; afirma 'endereco de site abre direto' "$ROT[0]" 'Abrir github.com'
tecla Return; sleep .4; afirma 'com https' "global.site" 'https://github.com'
abre; busca calc .4; afirma 'app continua antes da web' "$N._resultados[0].app?.get_id()" org.gnome.Calculator.desktop
js "$S.set_enum('web-search',3)" >/dev/null; busca 'zzqq nada' .4; afirma 'desligada: nada de web' "$ROT.some(t=>t.startsWith('Pesquisar'))" false
js "$S.reset('web-search'); delete $N._abrirSite; $M.close()" >/dev/null; sleep .4
js "$S.set_boolean('launcher-files',false)" >/dev/null; abre; busca relatorio
afirma 'opcao desligada nao busca arquivos' "$LIN.length" 0
js "$S.set_boolean('launcher-files',true)" >/dev/null
gsettings set org.gnome.desktop.search-providers disabled "['org.gnome.Nautilus.desktop']"; sleep .3; busca ''; busca relatorio
afirma 'respeita a busca desligada no sistema' "$LIN.length" 0
gsettings reset org.gnome.desktop.search-providers disabled; sleep .3
busca lento .5; js "$EXT.disable(); 1" >/dev/null; sleep 1.8
afirma 'desativar no meio da consulta' "Main.modalCount" 0
js "$EXT.enable(); 1" >/dev/null; sleep .8
kill $FALSO
if grep -nE "$UUID|this.bin is undefined|JS ERROR" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
