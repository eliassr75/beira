#!/usr/bin/env python3
"""Monta o pacote para o site de extensões do GNOME, em dist/. Não publica nada.

Parte de extension/ e deixa fora o que o site não aceita: o atualizador, os
scripts e o que está entre as marcas <github> e </github>. Os arquivos de loja/
entram no lugar dos de mesmo nome.
"""
import json
import re
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

RAIZ = Path(__file__).resolve().parent
FORA = {'atualizar.js', 'icones.js', 'telabloqueio.js', 'nautilus.js', 'nautilus.css', 'gschemas.compiled'}
ABRE, FECHA = r'^[ \t]*(?://|<!--|/\*) ', r'(?: -->| \*/)?\n'
MARCA = re.compile(f'{ABRE}<github>{FECHA}.*?{ABRE}</github>{FECHA}', re.M | re.S)
# O site não aceita atalho padrão que mexa na área de transferência.
ATALHO = ("""<default><![CDATA[['<Super><Shift>t']]]></default>""", '<default>[]</default>')
SO_NO_SHELL = {'Clutter', 'Meta', 'St', 'Shell', 'Mtk', 'Cogl'}
SO_NAS_PREFS = {'Gtk', 'Gdk', 'Adw'}


def montar():
    arquivos = {}
    for origem in (RAIZ / 'extension', RAIZ / 'loja'):
        for arquivo in sorted(p for p in origem.rglob('*') if p.is_file()):
            nome = arquivo.relative_to(origem).as_posix()
            if arquivo.name in FORA:
                continue
            arquivos[nome] = MARCA.sub('', arquivo.read_text())
    dados = json.loads(arquivos['metadata.json'])
    dados['version-name'] = json.loads((RAIZ / 'extension/metadata.json').read_text())['version-name']
    arquivos['metadata.json'] = json.dumps(dados, ensure_ascii=False, indent=2) + '\n'
    esquema = f'schemas/{dados["settings-schema"]}.gschema.xml'
    assert arquivos[esquema].count(ATALHO[0]) == 1, 'o atalho de copiar texto mudou de lugar'
    arquivos[esquema] = arquivos[esquema].replace(*ATALHO)
    # As traduções do que ficou de fora também saem.
    usados = {texto for nome, codigo in arquivos.items() if nome.endswith('.js')
              for texto in re.findall(r"\btr\('((?:[^'\\]|\\.)*)'", codigo)}
    arquivos['textos.js'] = re.sub(r"^    '((?:[^'\\]|\\.)*)':\s*'(?:[^'\\]|\\.)*',\n",
                                   lambda m: m[0] if m[1] in usados else '', arquivos['textos.js'], flags=re.M)
    for licenca in ('LICENSE', 'LICENSE-UNICODE'):
        arquivos[licenca] = (RAIZ / licenca).read_text()
    return dados, arquivos


def alcancados(arquivos, inicio):
    vistos, fila = set(), [inicio]
    while fila:
        nome = fila.pop()
        if nome in vistos:
            continue
        vistos.add(nome)
        fila += re.findall(r"from '\./([\w-]+\.js)'", arquivos.get(nome, ''))
    return vistos


def conferir(dados, arquivos):
    """As regras do site que dá para verificar sozinho."""
    erros = []

    def exigir(certo, texto):
        if not certo:
            erros.append(texto)

    codigo = {n: t for n, t in arquivos.items() if n.endswith('.js')}
    exigir(re.fullmatch(r'[\w.-]+@[\w.-]+', dados['uuid']) and not dados['uuid'].endswith('gnome.org'), 'uuid inválido')
    exigir(re.fullmatch(r'(?![. ]+$)[a-zA-Z0-9 .]{1,16}', dados['version-name']), 'version-name inválido')
    exigir('clipboard' in dados['description'].lower(), 'a descrição precisa declarar a área de transferência')
    exigir(not {'version', 'session-modes'} & dados.keys(), 'campo desnecessário no metadata.json')
    exigir(dados.get('url', '').startswith('https://'), 'falta o endereço do projeto')

    shell, prefs = alcancados(arquivos, 'extension.js'), alcancados(arquivos, 'prefs.js')
    for nome in sorted((shell | prefs) - codigo.keys()):
        erros.append(f'importado, mas fora do pacote: {nome}')
    # leitor.js roda sozinho, chamado por texto.js.
    for nome in sorted(codigo.keys() - shell - prefs - {'leitor.js'}):
        erros.append(f'sem uso: {nome}')
    for grupo, proibidos, onde in ((shell, SO_NAS_PREFS, 'no Shell'), (prefs, SO_NO_SHELL, 'nas configurações')):
        for nome in sorted(grupo & codigo.keys()):
            usados = set(re.findall(r"from 'gi://(\w+)", codigo[nome]))
            exigir(not usados & proibidos, f'{nome}: {usados & proibidos} não pode ser usado {onde}')

    for nome, texto in arquivos.items():
        if nome.startswith(('LICENSE', 'emojis')) and not nome.endswith('.js'):
            continue
        exigir('github>' not in texto, f'{nome}: marca <github> sem par')
        for ruim in ('ferramentas', 'pkexec', 'python', '.sh\'', 'run_dispose', 'update-check'):
            exigir(ruim not in texto, f'{nome}: contém {ruim}')
        # A opção da Beira só existe na edição do GitHub; a do GNOME, de mesmo nome, pode ser usada.
        exigir(not re.search(r'''settings\.\w+\('icon-theme'|name="icon-theme"''', texto), f'{nome}: usa a opção icon-theme')
    return erros


def main():
    dados, arquivos = montar()
    erros = conferir(dados, arquivos)
    with tempfile.TemporaryDirectory() as pasta:
        for nome, texto in arquivos.items():
            destino = Path(pasta, nome)
            destino.parent.mkdir(parents=True, exist_ok=True)
            destino.write_text(texto)
        teste = subprocess.run(['glib-compile-schemas', '--strict', '--dry-run', f'{pasta}/schemas'],
                               capture_output=True, text=True, check=False)
        if teste.returncode:
            erros.append(teste.stderr.strip())
    if erros:
        sys.exit('O pacote não foi criado:\n- ' + '\n- '.join(erros))
    saida = Path(sys.argv[1]) if len(sys.argv) > 1 else RAIZ / 'dist' / f'{dados["uuid"]}.shell-extension.zip'
    saida.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(saida, 'w', zipfile.ZIP_DEFLATED) as pacote:
        for nome, texto in sorted(arquivos.items()):
            # Data fixa: o mesmo código gera sempre o mesmo pacote.
            pacote.writestr(zipfile.ZipInfo(nome, (2026, 1, 1, 0, 0, 0)), texto, zipfile.ZIP_DEFLATED)
    print(f'{saida}: {len(arquivos)} arquivos, {saida.stat().st_size // 1024} KB')


main()
