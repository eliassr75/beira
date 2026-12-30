S="$EXT._settings"; B="$EXT._barras"; P="$B.principal.launcher.painel"
js "$S.set_string('shelf-layout','macos'); 1" >/dev/null; sleep 1
js "$P.buscaRapida(); $P._busca.set_text('sigiloso'); 1" >/dev/null; sleep .6
afirma 'busca aberta' "$P.menu.isOpen" true
js "Main.panel.statusArea.screenSharing.show(); 1" >/dev/null; sleep .5
afirma 'limpa e fecha busca' "[$P.menu.isOpen,$P._busca.get_text()].join()" false,
js "$P.buscaRapida(); Main.notify('privado'); 1" >/dev/null; sleep .5
afirma 'sem aviso, busca e miniaturas' "[Main.messageTray.visible,$P.menu.isOpen,$B.principal.barra._miniaturas.visible,$EXT._previas.privado].join()" false,false,false,true
js "Main.panel.statusArea.screenRecording.show(); Main.panel.statusArea.screenSharing.hide(); 1" >/dev/null
afirma 'gravacao simultanea ainda protege' "$P.privado" true
js "Main.panel.statusArea.screenRecording.hide(); 1" >/dev/null
afirma 'fim do compartilhamento libera recursos' "[Main.messageTray._bannerBlocked,$P.privado,$B.principal.barra._miniaturas.visible].join()" false,false,true
# O GNOME libera os avisos quando um menu do lado direito fecha.
MT=Main.messageTray; PA=Main.panel.statusArea
menu(){ js "$PA.$1.menu.$2(); 1" >/dev/null; sleep .6; }
js "$PA.screenSharing.show(); 1" >/dev/null; sleep .4
for m in dateMenu quickSettings; do
    menu $m open; menu $m close
    js "Main.notify('privado $m'); 1" >/dev/null; sleep .6
    afirma "fechar $m nao libera avisos" "[$MT._bannerBlocked,$MT.visible].join()" true,false
done
menu dateMenu open; js "$PA.screenSharing.hide(); 1" >/dev/null
afirma 'fim com menu aberto respeita o GNOME' "$MT._bannerBlocked" true
menu dateMenu close; afirma 'e o menu libera ao fechar' "$MT._bannerBlocked" false
menu dateMenu open; js "$PA.screenSharing.show(); 1" >/dev/null; menu dateMenu close
afirma 'comecar com menu aberto protege' "$MT._bannerBlocked" true
js "$S.reset('shelf-layout'); 1" >/dev/null; sleep 1
afirma 'trocar de tema devolve o controle ao GNOME' "[$MT._bannerBlocked,Object.hasOwn($MT,'bannerBlocked')].join()" false,false
js "$PA.screenSharing.hide(); $S.set_boolean('clipboard-history',true); $S.set_boolean('quick-note',true); $S.set_string('shelf-layout','macos'); 1" >/dev/null; sleep 1
js "$PA.screenSharing.show(); 1" >/dev/null; sleep .4
P3="[$PA['chromeos-tote'],$PA['chromeos-historico'],$PA['chromeos-nota']].map(b=>b?.menu).concat($B.principal.barra.pilha.menu)"
js "$P3.forEach(m=>m.open()); 1" >/dev/null; sleep .4
afirma 'menus pessoais nao abrem na transmissao' "$P3.map(m=>m?.isOpen).join()" false,false,false,false
js "$S.set_boolean('share-privacy',false); 1" >/dev/null; sleep .3
afirma 'opcao desligada libera' "[$MT._bannerBlocked,$P.privado,$P3.some(m=>Object.hasOwn(m,'open'))].join()" false,false,false
js "$S.set_boolean('share-privacy',true); $PA.screenSharing.hide(); $P3[0].open(); 1" >/dev/null; sleep .5
afirma 'no fim os menus voltam' "$P3[0].isOpen" true
js "$P3[0].close(false); 1" >/dev/null
if grep -nE "$UUID|JS ERROR|CRITICAL" "$SAIDA/shell.log" | head -8 | grep .; then FALHAS=$((FALHAS+1)); fi
