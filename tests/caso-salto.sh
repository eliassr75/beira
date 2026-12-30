S="$EXT._settings"; D="$EXT._barras.principal.apps"
printf '[Desktop Entry]\nType=Application\nName=App rapido\nIcon=applications-graphics\nExec=env GDK_BACKEND=wayland GSK_RENDERER=cairo gjs -m %s/tests/janela.js org.cros.Rapido 1\n' "$RAIZ" >"$XDG_DATA_HOME/applications/org.cros.Rapido.desktop"
printf 'echo tentou > "%s/tentou"\nexit 1\n' "$SAIDA" >"$SAIDA/falha.sh"
printf '[Desktop Entry]\nType=Application\nName=App com falha\nIcon=applications-graphics\nStartupNotify=false\nExec=/bin/sh "%s/falha.sh"\n' "$SAIDA" >"$XDG_DATA_HOME/applications/org.cros.Falha.desktop"
A="n=>imports.gi.Shell.AppSystem.get_default().lookup_app('org.cros.'+n+'.desktop')"
for _ in $(seq 80); do [ "$(val "['Rapido','Falha'].every(n=>($A)(n))")" = true ] && break; sleep .15; done
$G org.gnome.shell favorite-apps "['org.cros.Rapido.desktop','org.cros.Falha.desktop']"
js "$S.set_string('shelf-layout','macos')" >/dev/null; sleep 1
for n in Rapido Falha; do
    I="$D._box.get_children().find(c=>c.child?.app?.get_id()==='org.cros.$n.desktop').child"
    afirma "interrompe antes do primeiro quadro em $n" "let i=$I; i.animateLaunch(); i.app.notify('state'); !i.get_transition('translation-y') && i.translation_y===0" true
    sleep .6
    js "$I.activate(1); 1" >/dev/null; sleep 1.5
    afirma "icone em repouso apos $n" "[$I.translation_y,!!$I.get_transition('translation-y')].join()" 0,false
done
afirma 'app iniciou' "($A)('Rapido').get_windows().length" 1
if ! grep -qx tentou "$SAIDA/tentou"; then echo 'FALHA app com erro nao foi executado'; FALHAS=$((FALHAS+1)); fi
if grep -nE "$UUID|already disposed|JS ERROR|Gjs-CRITICAL" "$SAIDA/shell.log" | head -8 | grep .; then FALHAS=$((FALHAS+1)); fi
