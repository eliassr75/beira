G="Main.layoutManager.overviewGroup"; B="Main.overview.searchEntry"
cor(){ echo "$1.get_theme_node().get_background_color().to_string()"; }
janela org.cros.Tres 2; sleep 2
js "global.f0=Main.panel.get_theme_node().get_background_color().to_string(); Main.overview.show(); 1" >/dev/null; sleep 1.5; foto janelas
afirma 'abre com as janelas' "[Main.overview.visible,global.get_window_actors().filter(a=>a.meta_window.title?.startsWith('org.cros.Tres')).length].join()" true,2
afirma 'fundo da mesma cor da barra' "$(cor $G)===global.f0" true
js "global.fundo=$(cor $G); global.campo=$(cor $B); $B.set_text('con'); 1" >/dev/null; sleep 1.5; foto busca
afirma 'a busca funciona' "Main.overview._overview.controls._searchController.searchActive" true
js "$B.set_text(''); Main.overview.dash.showAppsButton.checked=true; 1" >/dev/null; sleep 1.2; foto apps
afirma 'os apps aparecem' "Main.overview._overview.controls.appDisplay.mapped" true
js "Main.extensionManager.disableExtension('$UUID'); 1" >/dev/null; sleep 1
afirma 'desativar devolve o visual do GNOME' "[$(cor $G)===global.fundo,$(cor $B)===global.campo].join()" false,false
js "Main.extensionManager.enableExtension('$UUID'); 1" >/dev/null; sleep 1.5
afirma 'ativar de novo aplica' "[$(cor $G)===global.fundo,$(cor $B)===global.campo].join()" true,true
js "Main.overview.hide(); 1" >/dev/null; sleep .8; afirma 'fecha' "Main.overview.visible" false
if grep -nE "$UUID|already disposed|JS ERROR" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
