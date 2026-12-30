#!/usr/bin/env bash
# Fonte e ícones que combinam com cada tema da Beira, só para este usuário:
# Google Sans Flex e Tela Circle no ChromeOS; Inter e WhiteSur no macOS.
# Uso: visual.sh icones|fonte|aplicar|baixar-icones|baixar-fonte [chromeos|macos], sem-fonte ou desfazer
# Baixa dos repositórios dos autores: cerca de 12 MB de ícones e 4 MB de fonte.
set -euo pipefail
DADOS=${XDG_DATA_HOME:-$HOME/.local/share}
BACKUP=${XDG_STATE_HOME:-$HOME/.local/state}/chromeos-shelf/visual
FONTES=$DADOS/fonts/chromeos-shelf; ICONES=$DADOS/icons
ESQUEMAS=$DADOS/gnome-shell/extensions/chromeos-shelf@local/schemas
I=org.gnome.desktop.interface
if [ "${2:-chromeos}" = macos ]; then
    FONTE=Inter; ARQUIVO=Inter.ttf; TEMA=WhiteSur; NOSSOS=icones-nossos-macos
    ORIGEM=https://raw.githubusercontent.com/google/fonts/d50d12f162efc7bde4ce60f64b03949c56c9f317/ofl/inter; REMOTO='Inter%5Bopsz,wght%5D.ttf'
    SHA=29160a80ff49ddcab2c97711247e08b1fab27a484a329ce8b813d820dc559031
    PACOTE=https://codeload.github.com/vinceliuice/WhiteSur-icon-theme/tar.gz/73d8040da51a9ed74e47c7366e7e9ff437601a5c
else
    FONTE='Google Sans Flex'; ARQUIVO=GoogleSansFlex.ttf; TEMA=Tela-circle; NOSSOS=icones-nossos
    ORIGEM=https://raw.githubusercontent.com/google/fonts/main/ofl/googlesansflex; REMOTO='GoogleSansFlex%5BROND,opsz,slnt,wdth,wght%5D.ttf'
    SHA=a9ac770798857d5e8ac593ced42b22e40a7c08cec98319f92b0eccc2783a77ba
    PACOTE=https://codeload.github.com/vinceliuice/Tela-circle-icon-theme/tar.gz/ee3cf47bcb05c3d99a0860b54254d2ff3d1d2c69
fi
# Em português ou, nos outros idiomas, em inglês.
dizer(){ case "${LANGUAGE:-${LC_ALL:-${LC_MESSAGES:-${LANG:-}}}}" in pt*) echo "$1" ;; *) echo "$2" ;; esac; }
texto(){ gsettings get "$I" "$1" | sed "s/^'//; s/'\$//"; }

preparar(){
    [ -d "$ESQUEMAS" ] || { dizer "Instale a barra antes, com ./instalar.sh" "Install the shelf first, with ./instalar.sh" >&2; exit 1; }
    T=$(mktemp -d); trap 'rm -rf "${T:?}"' EXIT
    mkdir -p "$BACKUP"
}

baixar-fonte(){
    preparar
    [ ! -f "$FONTES/$ARQUIVO" ] || return 0
    if [ -n "${VISUAL_CACHE:-}" ]; then
        cp "$VISUAL_CACHE/$ARQUIVO" "$VISUAL_CACHE/OFL.txt" "$T/"
    else
        curl -fsSL "$ORIGEM/$REMOTO" -o "$T/$ARQUIVO"
        echo "$SHA  $T/$ARQUIVO" | sha256sum -c --quiet
        curl -fsSL "$ORIGEM/OFL.txt" -o "$T/OFL.txt"
    fi
    install -Dm644 "$T/$ARQUIVO" "$FONTES/$ARQUIVO"; install -Dm644 "$T/OFL.txt" "$FONTES/OFL-${ARQUIVO%.ttf}.txt"
    fc-cache "$FONTES" || true
}

guardar-fonte(){
    case "$(texto font-name)" in "Google Sans Flex "*|"Inter "*) ;; *) texto font-name > "$BACKUP/font-name" ;; esac
}

fonte(){
    baixar-fonte
    atual=$(texto font-name)
    case "$atual" in "$FONTE "*) return 0 ;; esac
    guardar-fonte
    tamanho=$(grep -oE '[0-9.]+$' <<<"$atual" || echo 11)
    gsettings set "$I" font-name "$FONTE $tamanho"
}

# Só devolve a fonte se ela ainda for uma das que a Beira aplicou.
sem-fonte(){
    [ -f "$BACKUP/font-name" ] || return 0
    case "$(texto font-name)" in "Google Sans Flex "*|"Inter "*) gsettings set "$I" font-name "$(cat "$BACKUP/font-name")" ;; esac
}

guardar-icones(){
    [ -f "$BACKUP/icon-theme" ] || texto icon-theme > "$BACKUP/icon-theme"
}

baixar-icones(){
    preparar
    guardar-icones
    # Não substitui nem apaga depois um tema que a pessoa já tinha.
    if [ -f "$BACKUP/$NOSSOS" ] || ! compgen -G "$ICONES/$TEMA*" >/dev/null; then
        # Já instalado por aqui e inteiro: nada a baixar.
        if [ "${1:-}" != refazer ] && [ -f "$BACKUP/$NOSSOS" ] && [ -f "$ICONES/$TEMA/index.theme" ] && [ -f "$ICONES/$TEMA-dark/index.theme" ]; then
            return 0
        fi
        if [ -n "${VISUAL_CACHE:-}" ]; then
            cp -r "$VISUAL_CACHE/icones" "$T/icones"
        else
            mkdir "$T/icones"; curl -fsSL "$PACOTE" | tar xz -C "$T/icones" --strip-components=1
        fi
        touch "$BACKUP/$NOSSOS"
        mkdir -p "$ICONES"
        "$T/icones/install.sh" -d "$ICONES" >/dev/null
    fi
}

icones(){
    baixar-icones refazer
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
    if [ -f "$BACKUP/icon-theme" ]; then case "$(texto icon-theme)" in Tela-circle|Tela-circle-dark|WhiteSur|WhiteSur-dark|WhiteSur-light)
        antes=$(cat "$BACKUP/icon-theme")
        # O estilo pode ter mudado de claro para escuro desde então.
        case "$antes" in Yaru*)
            antes=${antes%-dark}
            if [ "$(texto color-scheme)" = prefer-dark ]; then antes=$antes-dark; fi ;;
        esac
        gsettings set "$I" icon-theme "$antes" ;;
    esac; fi
    if [ -d "$ESQUEMAS" ]; then
        for chave in icon-theme font-by-theme icons-by-theme; do
            gsettings --schemadir "$ESQUEMAS" reset org.gnome.shell.extensions.chromeos-shelf "$chave" 2>/dev/null || true
        done
    fi
    rm -rf "${FONTES:?}"
    if [ -f "$BACKUP/icones-nossos" ]; then rm -rf "${ICONES:?}"/Tela-circle{,-dark,-light}; fi
    if [ -f "$BACKUP/icones-nossos-macos" ]; then rm -rf "${ICONES:?}"/WhiteSur{,-dark,-light}; fi
    rmdir --ignore-fail-on-non-empty "$DADOS/fonts" "$ICONES" 2>/dev/null || true
    fc-cache || true
    rm -rf "${BACKUP:?}"
    dizer "Fonte e ícones anteriores de volta." "Previous font and icons are back."
}

case "${1:-}" in
aplicar) (icones); (fonte); dizer "Fonte e ícones aplicados." "Font and icons applied." ;;
baixar-fonte) preparar; guardar-fonte; baixar-fonte ;;
icones|fonte|baixar-icones|sem-fonte|desfazer) "$1" ;;
*) dizer "uso: $0 icones|fonte|aplicar|baixar-icones|baixar-fonte [chromeos|macos], sem-fonte ou desfazer" "usage: $0 icones|fonte|aplicar|baixar-icones|baixar-fonte [chromeos|macos], sem-fonte or desfazer" >&2; exit 2 ;;
esac
