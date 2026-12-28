#!/usr/bin/env python3
"""Mostra as versões do sistema e os erros da Beira. Não envia nada."""
import getpass
import json
import os
import re
import socket
import subprocess
from datetime import datetime
from pathlib import Path

UUID = 'chromeos-shelf@local'
AQUI = Path(__file__).resolve().parent.parent
MAXIMO = 10
TAMANHO = 1500


# Em português ou, nos outros idiomas, em inglês.
def t(pt, en):
    idioma = next((v for c in ('LANGUAGE', 'LC_ALL', 'LC_MESSAGES', 'LANG') if (v := os.environ.get(c))), '')
    return pt if idioma.startswith('pt') else en


def rodar(*comando):
    try:
        return subprocess.run(comando, capture_output=True, text=True, timeout=20, check=False).stdout.strip()
    except (OSError, subprocess.TimeoutExpired):
        return ''


def sistema():
    try:
        dados = dict(l.split('=', 1) for l in Path('/etc/os-release').read_text().splitlines() if '=' in l)
        return dados.get('PRETTY_NAME', '').strip('"')
    except OSError:
        return ''


def beira():
    try:
        return json.loads((AQUI / 'metadata.json').read_text()).get('version-name', '')
    except (OSError, ValueError):
        return ''


def sem_dados_pessoais(texto):
    texto = texto.replace(str(Path.home()), '~')
    for nome, troca in ((getpass.getuser(), 'usuario'), (socket.gethostname(), 'computador')):
        if len(nome) > 2:
            texto = re.sub(rf'\b{re.escape(nome)}\b', troca, texto, flags=re.IGNORECASE)
    return re.sub(r'0x[0-9a-f]{6,}|\b[0-9a-f]{10,16}\b', '0x…', texto)


def erros():
    achados = {}
    saida = rodar('journalctl', '--user', '-b', '-o', 'json', '--output-fields=MESSAGE', '_COMM=gnome-shell', '-n', '20000')
    for linha in saida.splitlines():
        try:
            registro = json.loads(linha)
        except ValueError:
            continue
        texto = registro.get('MESSAGE') or ''
        # O journal entrega como bytes o que tem caracteres de controle.
        if isinstance(texto, list):
            texto = bytes(b for b in texto if isinstance(b, int)).decode('utf-8', 'replace')
        if UUID in texto:
            texto = sem_dados_pessoais(texto)[:TAMANHO]
            vezes, _ = achados.pop(texto, (0, 0))
            # Reinserido, fica em ordem do mais antigo para o mais recente.
            achados[texto] = (vezes + 1, int(registro['__REALTIME_TIMESTAMP']) / 1e6)
    return achados


print(f'Beira: {beira() or "?"}')
print(f'{t("Sistema", "System")}: {sistema() or "?"}')
print(f'GNOME: {rodar("gnome-shell", "--version").removeprefix("GNOME Shell ") or "?"}')
print(f'{t("Sessão", "Session")}: {os.environ.get("XDG_SESSION_TYPE", "?")}')
lista = erros()
titulo = t('Erros da barra desde que o computador foi ligado', 'Shelf errors since the computer was turned on')
print(f'\n{titulo}: {len(lista) or t("nenhum", "none")}')
for texto, (vezes, quando) in list(lista.items())[-MAXIMO:]:
    print(f'\n[{datetime.fromtimestamp(quando):%d/%m %H:%M}, {vezes}x] {texto}')
