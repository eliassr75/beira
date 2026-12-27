N="$EXT._papel"; S="$EXT._settings"; P=Main.panel; BG=org.gnome.desktop.background; IF=org.gnome.desktop.interface
COR="let [,c]=$P.get_theme_node().lookup_color('-barra-cor',false); [c.red,c.green,c.blue]"
js "const {GdkPixbuf}=imports.gi; for (let [n,c] of [['azul',0x143cc8ff],['laranja',0xe67814ff],['cinza',0x5a5a5aff]]) { let p=GdkPixbuf.Pixbuf.new(0,false,8,1920,1080); p.fill(c); p.savev('$SAIDA/'+n+'.png','png',[],[]); } 1" >/dev/null
espera(){ for _ in $(seq 40); do [ "$(val "$2")" = "$3" ] && break; sleep .15; done; afirma "$1" "$2" "$3"; }
papel(){ $G $BG picture-uri "file://$1"; $G $BG picture-uri-dark "file://$1"; }
AZULADA="$COR; c.blue>c.red+8"; ALARANJADA="$COR; c.red>c.blue+8"; ORIGINAL="$COR.join()"
$G $IF color-scheme prefer-dark; papel "$SAIDA/cinza.png"; espera 'imagem sem cor: fica o cinza de sempre' "$ORIGINAL" 27,27,31
papel "$SAIDA/azul.png"; espera 'papel azul: barra azulada' "$AZULADA" true
js "$EXT._barras.principal.launcher.painel.menu.open(); 1" >/dev/null; sleep 1; foto cores-azul
afirma 'menus acompanham' "let c=$EXT._barras.principal.launcher.painel.menu.box.get_theme_node().get_background_color(); c.blue>c.red+8" true
js "$EXT._barras.principal.launcher.painel.menu.close(); 1" >/dev/null; sleep .4
QT="$P.statusArea.quickSettings.menu._grid.get_children().find(c=>c.title==='Modo foco')"
js "$P.statusArea.quickSettings.menu.open(); 1" >/dev/null; sleep .8
FB="let c=$QT._box.get_first_child().get_theme_node().get_background_color(); [c.red,c.green,c.blue]"
afirma 'botoes do GNOME tambem' "$FB; c.blue>c.red+8" true
js "$QT.checked=true; 1" >/dev/null; sleep .6; afirma 'botao ligado continua com a cor de destaque' "$FB; let [a]=imports.gi.St.ThemeContext.get_for_stage(global.stage).get_accent_color(); [c.red,c.green,c.blue].join()===[a.red,a.green,a.blue].join()" true
js "$QT.checked=false; $P.statusArea.quickSettings.menu.close(); 1" >/dev/null; sleep .4
js "$P.statusArea.dateMenu.menu.open(); 1" >/dev/null; sleep .8
DIA(){ echo "let d=$P.statusArea.dateMenu._calendar._buttons.find(b=>$1b.has_style_class_name('calendar-today')).get_theme_node().get_background_color(); let [a]=imports.gi.St.ThemeContext.get_for_stage(global.stage).get_accent_color()"; }
afirma 'dias do calendario tambem' "$(DIA '!'); d.blue>d.red+5" true
afirma 'hoje continua em destaque' "$(DIA ''); [d.red,d.green,d.blue].join()===[a.red,a.green,a.blue].join()" true
js "$P.statusArea.dateMenu.menu.close(); 1" >/dev/null; sleep .4
papel "$SAIDA/laranja.png"; espera 'trocar o papel troca o tom' "$ALARANJADA" true
js "$P.statusArea.quickSettings.menu.open(); 1" >/dev/null; sleep 1; foto cores-laranja; js "$P.statusArea.quickSettings.menu.close(); 1" >/dev/null
$G $IF color-scheme default; espera 'modo claro: tom claro da mesma cor' "$COR; c.red>200&&c.red>c.blue+4" true; sleep .5
js "$EXT._barras.principal.launcher.painel.menu.open(); 1" >/dev/null; sleep 1; foto cores-claro; js "$EXT._barras.principal.launcher.painel.menu.close(); 1" >/dev/null
$G $IF color-scheme prefer-dark; espera 'e volta ao escuro' "$COR; c.red<60&&c.red>c.blue+8" true
# o GNOME às vezes troca a imagem mantendo o mesmo nome de arquivo
cp "$SAIDA/azul.png" "$SAIDA/novo.png" && mv "$SAIDA/novo.png" "$SAIDA/laranja.png"; espera 'mesmo arquivo com outra imagem' "$AZULADA" true
js "$S.set_string('bar-color','#224466'); 1" >/dev/null; sleep .4; afirma 'cor escolhida pela pessoa manda na barra' "$P.style.includes('34, 68, 102')" true; js "$S.reset('bar-color'); 1" >/dev/null
js "$S.set_int('opacity',50); 1" >/dev/null; sleep .4; afirma 'transparencia usa a cor do papel' "let m=$P.style.match(/\\\\d+/g); Number(m[2])>Number(m[0])+8" true; js "$S.reset('opacity'); 1" >/dev/null
$G $BG picture-uri-dark "file:///nao/existe.png"; espera 'imagem que sumiu: cinza de sempre' "$ORIGINAL" 27,27,31
$G $BG picture-uri-dark ''; $G $BG picture-options none; $G $BG primary-color '#1e8c32'; espera 'cor solida tambem vale' "$COR; c.green>c.red+5" true
$G $BG picture-options zoom; papel "$SAIDA/azul.png"; espera 'de volta a imagem' "$AZULADA" true
js "$S.set_boolean('wallpaper-colors',false); 1" >/dev/null; espera 'desligado: cinza de sempre' "$ORIGINAL" 27,27,31
js "$S.set_boolean('wallpaper-colors',true); 1" >/dev/null; espera 'religado' "$AZULADA" true
DEST(){ gsettings get $IF accent-color | tr -d "'"; }
igualD(){ for _ in $(seq 40); do [ "$(DEST)" = "$2" ] && break; sleep .15; done; [ "$(DEST)" = "$2" ] && echo "ok    $1" || { echo "FALHA $1: obtido [$(DEST)], esperado [$2]"; FALHAS=$((FALHAS+1)); }; }
$G $IF accent-color pink; papel "$SAIDA/cinza.png"; sleep 1; js "$S.set_boolean('wallpaper-accent',true); 1" >/dev/null; sleep .8; igualD 'destaque: imagem sem cor nao muda nada' pink
# laranja.png foi trocada por outra azul no teste acima
js "const {GdkPixbuf}=imports.gi; let p=GdkPixbuf.Pixbuf.new(0,false,8,64,64); p.fill(0xe67814ff); p.savev('$SAIDA/quente.png','png',[],[]); 1" >/dev/null
papel "$SAIDA/quente.png"; igualD 'destaque acompanha o papel' orange; papel "$SAIDA/azul.png"; igualD 'e muda com ele' blue
js "$S.set_boolean('wallpaper-accent',false); 1" >/dev/null; igualD 'desligar devolve a cor de antes' pink
js "$S.set_boolean('wallpaper-accent',true); 1" >/dev/null; igualD 'religar' blue; $G $IF accent-color green; sleep .6
afirma 'cor escolhida nas Configuracoes desliga a opcao' "[$S.get_boolean('wallpaper-accent'),$S.get_string('accent-before')].join()" false,; igualD 'e a escolha fica' green
js "$S.set_boolean('wallpaper-accent',true); 1" >/dev/null; igualD 'ligado de novo' blue; js "$S.set_boolean('wallpaper-colors',false); 1" >/dev/null; igualD 'sem as cores do papel, sem destaque' green
js "$S.set_boolean('wallpaper-colors',true); 1" >/dev/null; igualD 'volta junto' blue; js "$EXT.disable(); 1" >/dev/null; sleep .5; igualD 'desativar devolve' green
js "$EXT.enable(); 1" >/dev/null; igualD 'ativar aplica' blue; js "$S.set_boolean('wallpaper-accent',false); 1" >/dev/null; igualD 'fim' green
FOLHAS="imports.gi.St.ThemeContext.get_for_stage(global.stage).get_theme().get_custom_stylesheets().filter(f=>f.get_path().includes('/cache/')||f.get_path().includes('cores-')).length"
afirma 'uma folha de cores so' "$FOLHAS" 1
js "$EXT.disable(); 1" >/dev/null; sleep .5; afirma 'desativar tira a folha' "$FOLHAS" 0
js "$EXT.enable(); 1" >/dev/null; espera 'ativar traz de volta' "$AZULADA" true
if grep -nE "$UUID|this.bin is undefined|JS ERROR" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
