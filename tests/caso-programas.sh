N="$EXT._programas"; S="$EXT._settings"; P="Main.panel.statusArea['chromeos-programas']"; L="$N._programas[0]"
U="$XDG_CONFIG_HOME/systemd/user"; mkdir -p "$U" "$XDG_DATA_HOME/applications"; echo '[Service]' >"$U/gerador.service"
gjs -m "$RAIZ/tests/systemd-falso.js" gerador.service "$U" & FALSO=$!; sleep 1
R=$(mktemp -d); mkdir "$R/bin" "$R/gerador.service"; printf 'anon 1073741824\nshmem 0\n' >"$R/gerador.service/memory.stat"; echo 2147483648 >"$R/gerador.service/memory.swap.current"
printf '#!/bin/sh\necho "$@" >%s/pedido\necho "Carregando o modelo"\necho "RuntimeError: memoria insuficiente na placa de video"\n' "$R" >"$R/bin/journalctl"; chmod +x "$R/bin/journalctl"
js "imports.gi.GLib.setenv('PATH','$R/bin:$PATH',true); 1" >/dev/null
espera(){ for _ in $(seq 80); do [ "$(val "$2")" = "$3" ] && break; sleep .15; done; afirma "$1" "$2" "$3"; }
ESTADO="[$L.chave.child.state,$L.detalhe.text].join()"; NAS="$EXT._servicos._blocos.length"
js "$S.set_strv('service-toggles',['gerador.service'])" >/dev/null
espera 'de inicio, segue nas configuracoes rapidas' "[$NAS,!!$P].join()" 1,false
js "$S.set_string('service-place','icon')" >/dev/null; espera 'icone proprio: sai de la e vem para a barra' "[$NAS,!!$P].join()" 0,true
afirma 'fica ao lado dos downloads' "let c=Main.panel._rightBox.get_children(); let p=Main.panel.statusArea; c.indexOf(p['chromeos-tote'].container)-c.indexOf($P.container)" 1
js "$S.set_boolean('clipboard-history',true); $S.set_boolean('quick-note',true); 1" >/dev/null; sleep .6
afirma 'icones com o mesmo espaco, dentro ou fora de uma caixa' "let p=Main.panel.statusArea; [...new Set(['nota','historico','programas','tote'].map(n=>p['chromeos-'+n].container.width))].join()" 34
afirma 'desligado: sem ponto e sem Abrir' "[$N._ponto.visible,$L.abrir.visible,$L.motivo.visible,$L.titulo].join()" 'false,false,false,Gerador de teste'
js "$N._raiz='$R'; $P.menu.open(); 1" >/dev/null; sleep .8; foto programas-desligado
afirma 'menu acima da barra' "let a=$P.menu.actor; let [x,y]=a.get_transformed_position(); [y+a.height<=1034,x+a.width<=1920].join()" true,true
js "$L.chave.emit('clicked',1)" >/dev/null; sleep .3; afirma 'a chave liga, e mostra que esta ligando' "$ESTADO" 'true,Ligando…'
espera 'ligado, com a memoria' "[$ESTADO,$N._total.text].join('|')" 'true,Ligado, 3,0 GB|3,0 GB em uso'; foto programas-ligado
afirma 'o ponto aparece e o menu continua aberto' "[$N._ponto.visible,$P.menu.isOpen].join()" true,true
echo 0 >"$R/gerador.service/memory.swap.current"; espera 'aberto, a memoria se atualiza' "$L.detalhe.text" 'Ligado, 1,0 GB'
js "imports.gi.Shell.AppSystem.get_default().emit('installed-changed'); 1" >/dev/null; sleep .8; afirma 'outro app instalado nao fecha o menu' "$P.menu.isOpen" true
js "$P.menu.close()" >/dev/null; sleep .5; afirma 'fechado, para de medir' "$N._medirId" 0
js "$L.chave.emit('clicked',1)" >/dev/null; espera 'a chave desliga' "[$ESTADO,$N._ponto.visible].join()" false,Desligado,false
# erro
touch "$U/falhar"; js "$P.menu.open(); $L.chave.emit('clicked',1); 1" >/dev/null
espera 'falhou: o icone muda e oferece o motivo' "[$L.detalhe.text,$N._icone.gicon.names?.[0],$L.motivo.visible,$N._ponto.visible].join()" 'Parou com erro,dialog-warning-symbolic,true,false'
js "$L.motivo.emit('clicked',1)" >/dev/null; espera 'mostra o que o programa disse' "[$L.erro.visible,$L.erro.text.includes('memoria insuficiente')].join()" true,true; sleep .3; foto programas-erro
grep -q -- '--user --unit gerador.service' "$R/pedido" && echo 'ok    so as mensagens dele' || { echo 'FALHA pedido ao journal'; FALHAS=$((FALHAS+1)); }
afirma 'o menu continua dentro da tela' "let a=$P.menu.actor; let [x,y]=a.get_transformed_position(); [y>=0,y+a.height<=1034].join()" true,true
js "$L.motivo.emit('clicked',1)" >/dev/null; sleep .3; afirma 'clicar de novo esconde' "$L.erro.visible" false
rm "$U/falhar"; js "$L.chave.emit('clicked',1)" >/dev/null; espera 'ligar de novo limpa o erro' "[$L.detalhe.text,$L.motivo.visible,$N._icone.gicon.file?.get_basename()].join()" 'Ligado, 1,0 GB,false,beira-programas-symbolic.svg'
# atalho de mesmo nome
printf '[Desktop Entry]\nType=Application\nName=Meu Gerador\nIcon=org.gnome.Settings\nExec=touch %s/abriu\n' "$R" >"$XDG_DATA_HOME/applications/gerador.desktop"
espera 'com atalho: nome dele e Abrir' "[$L?.titulo,$L?.abrir.visible].join()" 'Meu Gerador,true'
js "$N._raiz='$R'; $P.menu.open(); 1" >/dev/null; sleep .8; foto programas-atalho
js "$L.abrir.emit('clicked',1)" >/dev/null; sleep 1; afirma 'Abrir usa o atalho e fecha' "[imports.gi.GLib.file_test('$R/abriu',imports.gi.GLib.FileTest.EXISTS),$P.menu.isOpen].join()" true,false
js "$P.menu.open(); 1" >/dev/null; sleep .5; js "$P.menu.box.get_first_child().get_last_child().emit('clicked',1)" >/dev/null
TIT='global.display.focus_window?.title'; for _ in $(seq 40); do [ "$(val "$TIT")" = Beira ] && break; sleep .3; done; sleep 1.5; foto programas-preferencias
afirma 'Escolher programas abre as configuracoes' "[$TIT,$S.get_string('preferences-at')].join()" Beira,
js "$EXT.disable(); $EXT.enable(); 1" >/dev/null; espera 'desativar e ativar traz de volta' "!!$P" true
js "$S.set_strv('service-toggles',[])" >/dev/null; espera 'sem escolhidos, o icone some' "!!$P" false
js "$S.set_strv('service-toggles',['gerador.service']); $S.set_string('service-place','quick')" >/dev/null; espera 'e da para voltar as configuracoes rapidas' "[$NAS,!!$P].join()" 1,false
kill $FALSO; rm -r "${R:?}"
if grep -nE "$UUID|already disposed|JS ERROR" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
