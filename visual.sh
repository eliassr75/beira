#!/usr/bin/env bash
# Fonte Google Sans Flex e ícones Tela Circle, só para este usuário.
# Uso: visual.sh icones|fonte|sem-fonte|aplicar|desfazer   (aplicar = icones + fonte)
# Baixa dos repositórios dos autores: cerca de 12 MB de ícones e 4 MB de fonte.
set -euo pipefail
DADOS=${XDG_DATA_HOME:-$HOME/.local/share}
BACKUP=${XDG_STATE_HOME:-$HOME/.local/state}/chromeos-shelf/visual
FONTES=$DADOS/fonts/chromeos-shelf; ICONES=$DADOS/icons
ESQUEMAS=$DADOS/gnome-shell/extensions/chromeos-shelf@local/schemas
I=org.gnome.desktop.interface; FONTE='Google Sans Flex'; TEMA=Tela-circle
OFL=https://raw.githubusercontent.com/google/fonts/main/ofl/googlesansflex
TELA=https://codeload.github.com/vinceliuice/Tela-circle-icon-theme/tar.gz/ee3cf47bcb05c3d99a0860b54254d2ff3d1d2c69
SHA=a9ac770798857d5e8ac593ced42b22e40a7c08cec98319f92b0eccc2783a77ba
# Em português ou, nos outros idiomas, em inglês.
dizer(){ case "${LANGUAGE:-${LC_ALL:-${LC_MESSAGES:-${LANG:-}}}}" in pt*) echo "$1" ;; *) echo "$2" ;; esac; }
texto(){ gsettings get "$I" "$1" | sed "s/^'//; s/'\$//"; }

preparar(){
    [ -d "$ESQUEMAS" ] || { dizer "Instale a barra antes, com ./instalar.sh" "Install the shelf first, with ./instalar.sh" >&2; exit 1; }
    T=$(mktemp -d); trap 'rm -rf "${T:?}"' EXIT
    mkdir -p "$BACKUP"
}

fonte(){
    preparar
    if [ ! -f "$FONTES/GoogleSansFlex.ttf" ]; then
        if [ -n "${VISUAL_CACHE:-}" ]; then
            cp "$VISUAL_CACHE/GoogleSansFlex.ttf" "$VISUAL_CACHE/OFL.txt" "$T/"
        else
            curl -fsSL "$OFL/GoogleSansFlex%5BROND,opsz,slnt,wdth,wght%5D.ttf" -o "$T/GoogleSansFlex.ttf"
            echo "$SHA  $T/GoogleSansFlex.ttf" | sha256sum -c --quiet
            curl -fsSL "$OFL/OFL.txt" -o "$T/OFL.txt"
        fi
        install -Dm644 -t "$FONTES" "$T/GoogleSansFlex.ttf" "$T/OFL.txt"
        fc-cache "$FONTES" || true
    fi
    atual=$(texto font-name)
    case "$atual" in "$FONTE "*) return 0 ;; esac
    printf '%s\n' "$atual" > "$BACKUP/font-name"
    tamanho=$(grep -oE '[0-9.]+$' <<<"$atual" || echo 11)
    gsettings set "$I" font-name "$FONTE $tamanho"
}

# Só devolve a fonte se ela ainda for a que a barra aplicou.
sem-fonte(){
    [ -f "$BACKUP/font-name" ] || return 0
    case "$(texto font-name)" in "$FONTE "*) gsettings set "$I" font-name "$(cat "$BACKUP/font-name")" ;; esac
}

icones(){
    preparar
    # Não substitui nem apaga depois um Tela Circle que a pessoa já tinha.
    if [ -f "$BACKUP/icones-nossos" ] || ! compgen -G "$ICONES/$TEMA*" >/dev/null; then
        if [ -n "${VISUAL_CACHE:-}" ]; then
            cp -r "$VISUAL_CACHE/icones" "$T/icones"
        else
            mkdir "$T/icones"; curl -fsSL "$TELA" | tar xz -C "$T/icones" --strip-components=1
        fi
        touch "$BACKUP/icones-nossos"
        mkdir -p "$ICONES"
        "$T/icones/install.sh" -d "$ICONES" >/dev/null
    fi
    [ -f "$BACKUP/icon-theme" ] || texto icon-theme > "$BACKUP/icon-theme"
    gsettings --schemadir "$ESQUEMAS" set org.gnome.shell.extensions.chromeos-shelf icon-theme "$TEMA"
    if [ "$(texto color-scheme)" = prefer-dark ]; then
        gsettings set "$I" icon-theme "$TEMA-dark"
    else
        gsettings set "$I" icon-theme "$TEMA"
    fi
}

desfazer(){
    [ -d "$BACKUP" ] || return 0
    sem-fonte
    if [ -f "$BACKUP/icon-theme" ]; then case "$(texto icon-theme)" in "$TEMA"|"$TEMA-dark")
        antes=$(cat "$BACKUP/icon-theme")
        # O estilo pode ter mudado de claro para escuro desde então.
        case "$antes" in Yaru*)
            antes=${antes%-dark}
            if [ "$(texto color-scheme)" = prefer-dark ]; then antes=$antes-dark; fi ;;
        esac
        gsettings set "$I" icon-theme "$antes" ;;
    esac; fi
    if [ -d "$ESQUEMAS" ]; then
        gsettings --schemadir "$ESQUEMAS" reset org.gnome.shell.extensions.chromeos-shelf icon-theme || true
    fi
    rm -rf "${FONTES:?}"
    if [ -f "$BACKUP/icones-nossos" ]; then
        rm -rf "${ICONES:?}/${TEMA:?}" "${ICONES:?}/${TEMA:?}-dark" "${ICONES:?}/${TEMA:?}-light"
    fi
    rmdir --ignore-fail-on-non-empty "$DADOS/fonts" "$ICONES" 2>/dev/null || true
    fc-cache || true
    rm -rf "${BACKUP:?}"
    dizer "Fonte e ícones anteriores de volta." "Previous font and icons are back."
}

case "${1:-}" in
aplicar) (icones); (fonte); dizer "Fonte e ícones aplicados." "Font and icons applied." ;;
icones|fonte|sem-fonte|desfazer) "$1" ;;
*) dizer "uso: $0 icones|fonte|sem-fonte|aplicar|desfazer" "usage: $0 icones|fonte|sem-fonte|aplicar|desfazer" >&2; exit 2 ;;
esac
