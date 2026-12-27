#!/usr/bin/env bash
# Instala o leitor de texto usado em "Copiar texto da tela", com português e inglês.
# A senha é pedida pela janela do próprio sistema.
set -euo pipefail
command -v apt-get >/dev/null || { echo 'Instale o tesseract pelo gerenciador de pacotes do seu sistema.' >&2; exit 1; }
pkexec apt-get install -y tesseract-ocr tesseract-ocr-por >&2
