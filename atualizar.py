#!/usr/bin/env python3
"""Procura e instala versões novas da Beira.

atualizar.py procurar   mostra o número da versão nova, ou nada se já é a mais recente
atualizar.py instalar   baixa a versão nova do repositório do projeto e a instala
"""
import json
import os
import re
import subprocess
import sys
import tarfile
import tempfile
import urllib.request
from pathlib import Path

UUID = 'chromeos-shelf@local'
VERSAO = os.environ.get(
    'BEIRA_VERSAO', 'https://raw.githubusercontent.com/eliassr75/beira/main/extension/metadata.json')
PACOTE = os.environ.get(
    'BEIRA_PACOTE', 'https://github.com/eliassr75/beira/archive/refs/heads/main.tar.gz')
DADOS = Path(os.environ.get('XDG_DATA_HOME') or Path.home() / '.local/share')
INSTALADA = DADOS / 'gnome-shell/extensions' / UUID / 'metadata.json'
LIMITE = 50 * 1024 ** 2


# Em português ou, nos outros idiomas, em inglês.
def t(pt, en):
    idioma = next((v for c in ('LANGUAGE', 'LC_ALL', 'LC_MESSAGES', 'LANG') if (v := os.environ.get(c))), '')
    return pt if idioma.startswith('pt') else en


def baixar(endereco):
    pedido = urllib.request.Request(endereco, headers={'User-Agent': 'Beira'})
    with urllib.request.urlopen(pedido, timeout=30) as resposta:
        conteudo = resposta.read(LIMITE + 1)
    if len(conteudo) > LIMITE:
        raise ValueError(t('o arquivo baixado é grande demais', 'the downloaded file is too big'))
    return conteudo


def versao(texto):
    dados = json.loads(texto)
    nome = dados['version-name']
    if dados['uuid'] != UUID or not re.fullmatch(r'\d{1,4}(\.\d{1,4}){1,2}', nome):
        raise ValueError(t('a resposta não parece ser da Beira', 'the response doesn’t look like Beira'))
    return nome


def partes(nome):
    numeros = [int(n) for n in nome.split('.')]
    return numeros + [0] * (3 - len(numeros))


def mais_nova(texto):
    nova = versao(texto)
    return nova if partes(nova) > partes(versao(INSTALADA.read_text())) else ''


def instalar():
    with tempfile.TemporaryDirectory() as pasta:
        pacote = Path(pasta, 'pacote.tar.gz')
        pacote.write_bytes(baixar(PACOTE))
        with tarfile.open(pacote) as tar:
            tar.extractall(Path(pasta, 'novo'), filter='data')
        [raiz] = Path(pasta, 'novo').iterdir()
        if not mais_nova((raiz / 'extension/metadata.json').read_text()):
            raise ValueError(t('você já tem a versão mais recente', 'you already have the latest version'))
        feito = subprocess.run(['bash', str(raiz / 'instalar.sh')], stdout=subprocess.DEVNULL,
                               stderr=subprocess.PIPE, text=True, check=False)
        if feito.returncode:
            linhas = [l for l in feito.stderr.splitlines() if l.strip() and l != 'Nada foi alterado.']
            raise ValueError(linhas[-1] if linhas else t('o instalador falhou', 'the installer failed'))


try:
    if sys.argv[1:] == ['procurar']:
        print(mais_nova(baixar(VERSAO)))
    elif sys.argv[1:] == ['instalar']:
        instalar()
    else:
        sys.exit(__doc__)
except urllib.error.URLError:
    sys.exit(t('não foi possível falar com o GitHub. Verifique a internet',
               'couldn’t reach GitHub. Check your internet connection'))
except (OSError, ValueError, KeyError, tarfile.TarError) as erro:
    sys.exit(str(erro))
