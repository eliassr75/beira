# O pacote do site de extensões, num Ubuntu com a dock original ainda ligada.
M=Main.extensionManager; S="$EXT._settings"; DOCK=ubuntu-dock@ubuntu.com; V="$EXT._boasVindas"
estado(){ echo "$M.lookup('$1')?.state"; }
afirma 'liga junto com a dock do Ubuntu' "[$(estado $UUID),$(estado $DOCK)].join()" 1,1
afirma 'as boas-vindas avisam da outra dock' "$V._dialogo.contentLayout.get_children().some(c=>c.visible&&c.text?.startsWith('A dock do Ubuntu'))" true; foto loja-duas-docks
AVISO="$V._dialogo.contentLayout.get_children().find(c=>c.text?.startsWith('A dock do Ubuntu')).visible"
js "$M.disableExtension('$DOCK'); 1" >/dev/null; sleep 1.5; js "$V.abrir(); 1" >/dev/null; sleep .5; afirma 'sem a dock, o aviso some' "$AVISO" false
js "$M.enableExtension('$DOCK'); 1" >/dev/null; sleep 1.5; afirma 'dock que carrega depois tambem conta' "$AVISO" true
js "$V._concluir(); 1" >/dev/null; sleep .6
afirma 'sem atualizador nem scripts' "[$EXT._atualizar,$EXT._icones,$EXT.dir.get_child('ferramentas').query_exists(null)].join()" ,,false
afirma 'nenhum atalho de copia de fabrica' "$S.get_strv('text-shortcut').length" 0
js "$M.openExtensionPrefs('$UUID','',{}); 1" >/dev/null; sleep 4; foto loja-preferencias
afirma 'configuracoes abrem' "global.get_window_actors().some(a=>a.meta_window.title?.includes('Beira'))" true
# O mesmo pedido que a chave das configurações faz.
pedir(){ gdbus call --session --dest org.gnome.Shell --object-path /org/gnome/Shell --method "org.gnome.Shell.Extensions.$1" "$DOCK" >/dev/null; sleep 1.5; }
pedir DisableExtension; afirma 'a dock desliga e a Beira continua' "[$(estado $UUID),$(estado $DOCK)].join()" 1,2; foto loja-so-beira
pedir EnableExtension; afirma 'e pode voltar' "[$(estado $UUID),$(estado $DOCK)].join()" 1,1
pedir DisableExtension
# O instalador do GNOME aceita o arquivo e prepara as configurações.
"$RAIZ/empacotar.py" "$SAIDA/pacote.zip" >/dev/null; gnome-extensions install --force "$SAIDA/pacote.zip"
[ -f "$XDG_DATA_HOME/gnome-shell/extensions/$UUID/schemas/gschemas.compiled" ] && [ -f "$XDG_DATA_HOME/gnome-shell/extensions/$UUID/prefs.js" ] && echo 'ok    o instalador do GNOME aceita' || { echo 'FALHA instalador do GNOME'; FALHAS=$((FALHAS+1)); }
# A instalação do GitHub ao mesmo tempo: a segunda recusa e a primeira segue.
OUTRA="$XDG_DATA_HOME/gnome-shell/extensions/chromeos-shelf@local"; cp -r "$RAIZ/extension" "$OUTRA"; glib-compile-schemas "$OUTRA/schemas"
js "global.o=$M.createExtensionObject('chromeos-shelf@local',imports.gi.Gio.File.new_for_path('$OUTRA'),2); $M.loadExtension(global.o).then(()=>$M.enableExtension('chromeos-shelf@local')); 1" >/dev/null; sleep 2.5
afirma 'duas Beiras: a segunda recusa' "[$(estado $UUID),$(estado chromeos-shelf@local),global.o.error?.includes('Remova uma')].join()" 1,3,true
js "$M.disableExtension('chromeos-shelf@local'); 1" >/dev/null; sleep .5
js "$M.disableExtension('$UUID'); 1" >/dev/null; sleep 1; afirma 'desativar limpa' "[Main.layoutManager.panelBox.y,Main.panel.has_style_class_name('chromeos-shelf')].join()" 0,false
js "$M.enableExtension('$UUID'); 1" >/dev/null; sleep 1; afirma 'e volta' "$(estado $UUID)" 1
if grep -nE "$UUID|already disposed|JS ERROR" "$SAIDA/shell.log" | grep -v 'Remova uma' | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
