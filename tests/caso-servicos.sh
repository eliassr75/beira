N="$EXT._servicos"; S="$EXT._settings"; Q=Main.panel.statusArea.quickSettings; B="$N._blocos[0]"
U="$XDG_CONFIG_HOME/systemd/user"; mkdir -p "$U" "$XDG_DATA_HOME/applications"; echo '[Service]' >"$U/gerador.service"; echo '[Service]' >"$U/modelo@.service"
gjs -m "$RAIZ/tests/systemd-falso.js" gerador.service "$U" & FALSO=$!; sleep 1
espera(){ for _ in $(seq 80); do [ "$(val "$2")" = "$3" ] && break; sleep .15; done; afirma "$1" "$2" "$3"; }
ESTADO="[$B.checked,$B.subtitle].join()"
afirma 'ninguem escolhido: nenhum botao' "$N._blocos.length" 0
js "$S.set_strv('service-toggles',['gerador.service'])" >/dev/null
espera 'escolhido: aparece nas configuracoes rapidas' "[$N._blocos.length,$B?.title,$Q.menu._grid.contains($B),$B?.subtitle].join()" '1,Gerador de teste,true,Desligado'
afirma 'sem atalho de app, nao ha o que abrir' "$B.menuEnabled" false
js "$B.emit('clicked',1)" >/dev/null; sleep .3; afirma 'clicar liga, e mostra que esta ligando' "$ESTADO" 'true,Ligando…'
espera 'depois, ligado' "$ESTADO" true,Ligado
R=$(mktemp -d); mkdir "$R/gerador.service"; printf 'anon 1073741824\nshmem 0\n' >"$R/gerador.service/memory.stat"; echo 2147483648 >"$R/gerador.service/memory.swap.current"
js "$N._raiz='$R'; $Q.menu.open(); 1" >/dev/null; sleep .8; foto servicos; afirma 'com o painel aberto, mostra a memoria' "$B.subtitle" 'Ligado, 3,0 GB'
js "$N._refazer(); 1" >/dev/null; sleep .6; afirma 'refazer o botao com o painel aberto mantem a memoria' "$B.subtitle" 'Ligado, 3,0 GB'
js "$Q.menu.close()" >/dev/null; sleep .5
js "$B.emit('clicked',1)" >/dev/null; sleep .3; afirma 'clicar de novo desliga' "$ESTADO" 'false,Desligando…'; espera 'e fica desligado' "$ESTADO" false,Desligado
gdbus call --session --dest org.freedesktop.systemd1 --object-path /org/freedesktop/systemd1 --method org.freedesktop.systemd1.Manager.StartUnit gerador.service replace >/dev/null
espera 'ligado por fora, o botao acompanha' "$ESTADO" true,Ligado
# o serviço pode mudar entre a consulta e a criação do botão
js "global.tarde=new ($B.constructor)('gerador.service',{titulo:'x',estado:'deactivating',caminho:'/org/freedesktop/systemd1/unit/teste'}); 1" >/dev/null
espera 'botao criado com estado velho se corrige' "[global.tarde.checked,global.tarde.subtitle].join()" true,Ligado
js "global.tarde.destroy(); 1" >/dev/null
# com um atalho de mesmo nome: usa o nome, o icone e o comando dele
printf '[Desktop Entry]\nType=Application\nName=Meu Gerador\nIcon=applications-graphics\nExec=touch %s/abriu\n' "$R" >"$XDG_DATA_HOME/applications/gerador.desktop"
espera 'com atalho: nome dele e botao de abrir' "[$B?.title,$B?.menuEnabled].join()" 'Meu Gerador,true'
# se falhar, diz se foi o GNOME que não viu o atalho novo ou o botão que não se refez
[ "$(val "$B?.title")" = 'Meu Gerador' ] || echo "      o GNOME conhece o atalho: $(val "!!imports.gi.Shell.AppSystem.get_default().lookup_app('gerador.desktop')")"
js "$Q.menu.open(); $B.menu.open(); 1" >/dev/null; sleep 1; foto servicos-menu
js "$B.menu._getMenuItems().find(i=>i.label?.text==='Abrir').activate(imports.gi.Clutter.get_current_event()); 1" >/dev/null; sleep 1
afirma 'Abrir usa o atalho e fecha o painel' "[imports.gi.GLib.file_test('$R/abriu',imports.gi.GLib.FileTest.EXISTS),$Q.menu.isOpen].join()" true,false
rm "$R/abriu"; js "$B.emit('clicked',1)" >/dev/null; espera 'desliga' "$ESTADO" false,Desligado
js "$B.emit('clicked',1)" >/dev/null; sleep 1; afirma 'ligar tambem usa o atalho' "imports.gi.GLib.file_test('$R/abriu',imports.gi.GLib.FileTest.EXISTS)" true
js "$S.set_strv('service-toggles',['gerador.service','sumiu.service'])" >/dev/null; sleep 1; afirma 'servico que nao existe e ignorado' "$N._blocos.length" 1
js "global.bl=$B; $EXT.disable(); 1" >/dev/null; sleep .5; afirma 'desativar tira o botao' "$Q.menu._grid.get_children().filter(c=>c.title==='Meu Gerador').length" 0
js "$EXT.enable(); 1" >/dev/null; sleep 1; afirma 'e ativar traz de volta' "$N._blocos.length" 1
WAYLAND_DISPLAY=cros-test GSK_RENDERER=cairo gnome-extensions prefs "$UUID"
for _ in $(seq 40); do [ "$(val 'global.display.focus_window?.title')" = 'Barra ChromeOS' ] && break; sleep .5; done; afirma 'preferencias abrem' 'global.display.focus_window?.title' 'Barra ChromeOS'
kill $FALSO; sleep .5; rm -r "$R"
if grep -nE "$UUID|this.bin is undefined|JS ERROR" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
