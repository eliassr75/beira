#!/usr/bin/env bash
# Instala o leitor de texto usado em "Copiar texto da tela", com português e inglês.
# A senha é pedida pela janela do próprio sistema.
set -euo pipefail
# Em português ou, nos outros idiomas, em inglês.
dizer(){ case "${LANGUAGE:-${LC_ALL:-${LC_MESSAGES:-${LANG:-}}}}" in pt*) echo "$1" ;; *) echo "$2" ;; esac; }
command -v apt-get >/dev/null || { dizer 'Instale o tesseract pelo gerenciador de pacotes do seu sistema.' \
    'Install tesseract with your system’s package manager.' >&2; exit 1; }
pkexec apt-get install -y tesseract-ocr tesseract-ocr-por >&2
