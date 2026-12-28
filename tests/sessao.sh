FALHAS=0
G='gsettings set'
$G org.gnome.shell disable-user-extensions false
$G org.gnome.shell welcome-dialog-last-shown-version 999
$G org.gnome.shell disabled-extensions "${DESATIVADAS:-['ubuntu-dock@ubuntu.com','ding@rastersoft.com']}"
[ "${SEM_EXTENSAO:-0}" = 0 ] && $G org.gnome.shell enabled-extensions "['$UUID']"
$G org.gnome.shell favorite-apps "['nao-existe.desktop','org.gnome.Nautilus.desktop','org.gnome.Settings.desktop']"
$G org.gnome.desktop.interface accent-color blue
# Sem isto, buscar abriria o app Arquivos de verdade; caso-busca.sh usa um falso.
$G org.gnome.desktop.search-providers disabled "['org.gnome.Nautilus.desktop']"
$G org.gnome.desktop.interface color-scheme "${ESQUEMA:-prefer-dark}"
[ "$(basename "$CASOS")" = caso-monitores.sh ] && MONITORES="--virtual-monitor 1920x1080 --virtual-monitor 1280x800"
[ "$(basename "$CASOS")" = caso-encaixes-monitores.sh ] && MONITORES="--virtual-monitor 1920x1080 --virtual-monitor 800x1280"
# A janela de boas-vindas ficaria na frente de todos os testes.
[ "${SEM_EXTENSAO:-0}" = 0 ] && [ "${BOAS_VINDAS:-0}" = 0 ] && gsettings --schemadir "$XDG_DATA_HOME/gnome-shell/extensions/$UUID/schemas" set org.gnome.shell.extensions.chromeos-shelf welcome-shown true
iniciar(){ gnome-shell --headless --no-x11 --unsafe-mode --wayland-display=cros-test ${MONITORES:---virtual-monitor 1920x1080} >>"$SAIDA/shell.log" 2>&1 &
PID=$!; }
: >"$SAIDA/shell.log"; iniciar
js(){ gdbus call --session --timeout 20 --dest org.gnome.Shell --object-path /org/gnome/Shell --method org.gnome.Shell.Eval "$1" 2>&1; }
val(){ js "$1" | sed -E "s/^\((true|false), '(.*)'\)$/\2/; s/^\"(.*)\"$/\1/; s/\\\\+\"/\"/g"; }
afirma(){ local o; o=$(val "$2"); if [ "$o" = "$3" ]; then echo "ok    $1"; else echo "FALHA $1: obtido [$o], esperado [$3]"; FALHAS=$((FALHAS+1)); fi; }
foto(){ gdbus call --session --dest org.gnome.Shell.Screenshot --object-path /org/gnome/Shell/Screenshot --method org.gnome.Shell.Screenshot.Screenshot false false "$SAIDA/$1.png" >/dev/null; }
janela(){ WAYLAND_DISPLAY=cros-test GDK_BACKEND=wayland GSK_RENDERER=cairo gjs -m "$RAIZ/tests/janela.js" "$1" "$2" >/dev/null 2>&1 & }
pronto(){ for _ in $(seq 60); do js '1+1' | grep -q true && break; sleep .5; done; sleep 3; }
pronto; js 'Main.overview.hide()' >/dev/null; sleep 1
EXT="Main.extensionManager.lookup('$UUID').stateObj"
. "$CASOS"
echo "falhas: $FALHAS"
kill $PID; wait $PID 2>/dev/null
exit $((FALHAS > 0))
