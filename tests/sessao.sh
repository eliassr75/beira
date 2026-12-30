FALHAS=0
# O Shell indexa os arquivos .desktop ao iniciar.
if [[ "$(basename "$CASOS")" = caso-arrasto-mac.sh ]]; then
    printf '#!/bin/bash\necho "$1" > "$XDG_DATA_HOME/recebido"\n' >"$XDG_DATA_HOME/leitor"
    chmod +x "$XDG_DATA_HOME/leitor"
    printf '[Desktop Entry]\nType=Application\nName=Leitor\nIcon=text-x-generic\nExec=%s/leitor %%f\n' "$XDG_DATA_HOME" >"$XDG_DATA_HOME/applications/org.cros.Leitor.desktop"
fi
if [[ "$(basename "$CASOS")" = caso-recentes.sh || "$(basename "$CASOS")" = caso-arrasto-mac.sh ]]; then
    for n in Um Dois Tres Quatro; do
        case "$n" in
            Um) icone=applications-graphics ;;
            Dois) icone=org.gnome.Calculator ;;
            Tres) icone=org.gnome.TextEditor ;;
            Quatro) icone=org.gnome.Calendar ;;
        esac
        printf '[Desktop Entry]\nType=Application\nName=App %s\nIcon=%s\nExec=env GDK_BACKEND=wayland GSK_RENDERER=cairo gjs -m %s/tests/janela.js org.cros.%s 1\n' "$n" "$icone" "$RAIZ" "$n" >"$XDG_DATA_HOME/applications/org.cros.$n.desktop"
    done
fi
G='gsettings set'
$G org.gnome.desktop.media-handling automount false
$G org.gnome.desktop.media-handling automount-open false
$G org.gnome.shell disable-user-extensions false
$G org.gnome.shell welcome-dialog-last-shown-version 999
$G org.gnome.shell disabled-extensions "${DESATIVADAS:-['ubuntu-dock@ubuntu.com','ding@rastersoft.com']}"
[ "${SEM_EXTENSAO:-0}" = 0 ] && $G org.gnome.shell enabled-extensions "['$UUID']"
$G org.gnome.shell favorite-apps "['nao-existe.desktop','org.gnome.Nautilus.desktop','org.gnome.Settings.desktop']"
$G org.gnome.desktop.interface accent-color blue
# Sem isto, buscar abriria o app Arquivos de verdade; caso-busca.sh usa um falso.
$G org.gnome.desktop.search-providers disabled "['org.gnome.Nautilus.desktop']"
$G org.gnome.desktop.interface color-scheme "${ESQUEMA:-prefer-dark}"
[[ "$(basename "$CASOS")" = caso-monitores.sh || "$(basename "$CASOS")" = caso-miniaturas.sh || "$(basename "$CASOS")" = caso-topo-monitores.sh || "$(basename "$CASOS")" = caso-visao-mac.sh || "$(basename "$CASOS")" = caso-mista-mac.sh ]] && MONITORES="--virtual-monitor 1920x1080 --virtual-monitor 1280x800"
[[ "$(basename "$CASOS")" = caso-estreita.sh || "$(basename "$CASOS")" = caso-menus-compactos.sh ]] && MONITORES="--virtual-monitor 800x720"
[ "$(basename "$CASOS")" = caso-encaixes-monitores.sh ] && MONITORES="--virtual-monitor 1920x1080 --virtual-monitor 800x1280"
# A janela de boas-vindas ficaria na frente de todos os testes.
[ "${SEM_EXTENSAO:-0}" = 0 ] && [ "${BOAS_VINDAS:-0}" = 0 ] && gsettings --schemadir "$XDG_DATA_HOME/gnome-shell/extensions/$UUID/schemas" set org.gnome.shell.extensions.chromeos-shelf welcome-shown true
# Bloquear a tela usa o login do sistema: estes casos só rodam com um de mentira, num barramento próprio.
if [[ "$(basename "$CASOS")" = caso-bloqueio* ]]; then
    printf '<busconfig><type>system</type><listen>unix:path=%s/sistema</listen><auth>EXTERNAL</auth><policy context="default"><allow user="*"/><allow own="*"/><allow send_type="method_call"/><allow send_destination="*"/><allow receive_type="method_call"/><allow receive_type="signal"/><allow receive_type="method_return"/><allow receive_type="error"/></policy></busconfig>' "$XDG_RUNTIME_DIR" >"$XDG_RUNTIME_DIR/sistema.conf"
    export DBUS_SYSTEM_BUS_ADDRESS="unix:path=$XDG_RUNTIME_DIR/sistema" XDG_SESSION_ID=teste LOGIN="$XDG_RUNTIME_DIR/login.log"
    dbus-daemon --config-file="$XDG_RUNTIME_DIR/sistema.conf" --nofork --nopidfile >>"$SAIDA/dbus.log" 2>&1 &
    for _ in $(seq 40); do [ -S "$XDG_RUNTIME_DIR/sistema" ] && break; sleep .1; done
    gjs -m "$RAIZ/tests/login-falso.js" "$XDG_RUNTIME_DIR" >>"$SAIDA/dbus.log" 2>&1 &
    for _ in $(seq 60); do grep -q pronto "$LOGIN" 2>/dev/null && break; sleep .1; done
    grep -q pronto "$LOGIN" 2>/dev/null || { echo 'FALHA sem o login de mentira, a tela nao sera bloqueada'; echo 'falhas: 1'; exit 1; }
fi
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
