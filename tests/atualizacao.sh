#!/usr/bin/env bash
export LANGUAGE=pt_BR
# Procura e instala uma versão nova a partir de um pacote local, sem usar a internet.
RAIZ=$(cd "$(dirname "$0")/.." && pwd); T=$(mktemp -d); trap 'rm -rf "$T"' EXIT; export RAIZ T; F=0
export XDG_CONFIG_HOME="$T/c" XDG_DATA_HOME="$T/d" XDG_STATE_HOME="$T/s" XDG_CACHE_HOME="$T/k"
export BEIRA_VERSAO="file://$T/pacote/beira-main/extension/metadata.json" BEIRA_PACOTE="file://$T/beira.tar.gz"
E="$T/d/gnome-shell/extensions/chromeos-shelf@local"
ver(){ if eval "$2"; then echo "ok    $1"; else echo "FALHA $1"; F=1; fi; }
mkdir -p "$T/pacote/beira-main"; cp -r "$RAIZ"/{extension,sistema,*.sh,*.py} "$T/pacote/beira-main/"
numero(){ sed -i "s/\"version-name\": \".*\"/\"version-name\": \"$1\"/" "$2"; }
empacotar(){ tar czf "$T/beira.tar.gz" -C "$T/pacote" beira-main; }
N="$T/pacote/beira-main/extension/metadata.json"
dbus-run-session -- "$RAIZ/instalar.sh" >/dev/null 2>&1
P(){ dbus-run-session -- "$E/ferramentas/atualizar.py" "$@" 2>"$T/erro"; }
numero 1.9 "$E/metadata.json"; numero 1.9 "$N"; empacotar
"$E/ferramentas/relatorio.py" >"$T/relatorio"
ver 'relatorio com a versao e sem a pasta da pessoa' 'grep -q "^Beira: 1.9" "$T/relatorio" && ! grep -qF "$HOME" "$T/relatorio" && ! grep -qw "$(id -un)" "$T/relatorio"'
ver 'mesma versao: nada a fazer' '[ -z "$(P procurar)" ]'
ver 'mesma versao: nao reinstala' '! P instalar && grep -q "mais recente" "$T/erro"'
numero 1.8 "$N"; ver 'versao antiga nao conta' '[ -z "$(P procurar)" ]'
numero 1.10 "$N"; empacotar; ver '1.10 e mais nova que 1.9' '[ "$(P procurar)" = 1.10 ]'
echo novo >"$T/pacote/beira-main/extension/novo.js"; empacotar
ver 'instala' 'P instalar && [ -f "$E/novo.js" ] && grep -q 1.10 "$E/metadata.json" && [ -f "$E/schemas/gschemas.compiled" ]'
numero 2.0 "$N"; sed -i 's/"50"/"99"/' "$N"; empacotar
ver 'GNOME sem suporte: explica e mantem a atual' '! P instalar && grep -q "precisa do GNOME" "$T/erro" && grep -q 1.10 "$E/metadata.json"'
echo '<html>' >"$N"; ver 'resposta estranha e recusada' '! P procurar'
rm "$T/beira.tar.gz"; ver 'sem internet: explica' '! P instalar && grep -q internet "$T/erro"'
exit $F
