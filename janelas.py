#!/usr/bin/env python3
"""Acabamento GTK opcional. Execute com aplicar ou desfazer."""
import argparse
import os
from pathlib import Path
from tempfile import NamedTemporaryFile

from gi.repository import Gio, GLib

CONFIG = Path(GLib.get_user_config_dir())
ESTADO = Path(GLib.get_user_state_dir()) / 'chromeos-shelf' / 'janelas'
LAYOUT = 'close,minimize,maximize:'
CHAVE = 'button-layout'
INICIO = b'/* Beira GTK inicio */'
FIM = b'/* Beira GTK fim */'
CSS = '''
headerbar { padding: 4px 8px; box-shadow: 0 1px 2px rgba(0,0,0,0.12); }
headerbar button, button:not(.circular):not(.titlebutton), entry { border-radius: 8px; }
notebook > header > tabs > tab { border-radius: 7px; padding: 4px 10px; }
.sidebar { background-color: alpha(@theme_bg_color,0.88); }
.sidebar row { border-radius: 7px; margin: 1px 6px; }
scrollbar slider { border-radius: 20px; min-width: 6px; min-height: 6px; }
dialog, popover > contents, filechooser, menu { border-radius: 12px; }
menuitem, modelbutton { border-radius: 5px; padding: 4px 10px; }
'''


def folha(versao):
    seletor = 'headerbar button.titlebutton' if versao == 3 else 'windowcontrols button'
    css = CSS
    if versao == 4:
        css = css.replace('@theme_bg_color', 'var(--window-bg-color, #808080)')
        css += 'window.csd, window.csd > contents { border-radius: 12px; }\n'
    else:
        css += 'decoration { border-radius: 12px 12px 0 0; }\n'
    for botao, cor in [('close', '#ff605c'), ('minimize', '#ffbd44'), ('maximize', '#29c840')]:
        alvo = f'{seletor}.{botao}'
        if versao == 4:
            css += f'''
{alvo} {{
  min-width: 20px; min-height: 24px; margin: 0 2px; padding: 0;
  background: radial-gradient(circle, {cor} 7px, transparent 8px);
  box-shadow: none; border: none; color: transparent;
}}
{alvo} image {{
  min-width: 12px; min-height: 12px; margin: 0; padding: 0;
  background: transparent; box-shadow: none; border: none; -gtk-icon-size: 12px;
  color: transparent;
}}
{alvo}:hover image, {alvo}:focus-visible image {{ color: #292929; }}
'''
            continue
        css += f'''
{alvo} {{
  min-height: 12px; min-width: 12px; padding: 0; margin: 4px;
  border-radius: 100%; background: {cor}; border: 1px solid rgba(0,0,0,0.13);
  box-shadow: none; color: #292929;
}}
{alvo} image {{ opacity: 0; }}
{alvo}:hover image, {alvo}:focus image {{ opacity: 1; }}
'''
    return INICIO + css.encode() + FIM


def gravar(destino, dados):
    destino.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    with NamedTemporaryFile(dir=destino.parent, delete=False) as tmp:
        tmp.write(dados)
    os.replace(tmp.name, destino)


def mudar(ativar):
    layout = Gio.Settings.new('org.gnome.desktop.wm.preferences')
    if not ativar and not ESTADO.exists():
        return
    if ativar and Gio.Settings.new('org.gnome.desktop.a11y.interface').get_boolean('high-contrast'):
        raise SystemExit('Desative o estilo opcional ao usar alto contraste.')
    mudancas = []
    for v in (3, 4):
        arquivo = CONFIG / f'gtk-{v}.0' / 'gtk.css'
        if arquivo.parent.is_symlink() or arquivo.is_symlink() or (arquivo.exists() and not arquivo.is_file()):
            raise SystemExit(f'Preservado caminho não regular: {arquivo}')
        dados = arquivo.read_bytes() if arquivo.exists() else b''
        bloco = folha(v)
        if INICIO in dados or FIM in dados:
            if dados.count(INICIO) != 1 or dados.count(FIM) != 1 or bloco not in dados:
                raise SystemExit(f'Bloco personalizado preservado: {arquivo}')
            if ativar:
                continue
            dados = dados.replace(b'\n' + bloco, b'') if b'\n' + bloco in dados else dados.replace(bloco, b'')
        elif ativar:
            if arquivo.exists() and not dados:
                ESTADO.mkdir(parents=True, exist_ok=True)
                (ESTADO / f'vazio-{v}').touch()
            dados += b'\n' + bloco
        else:
            continue
        mudancas.append((arquivo, dados, v))
    anterior = ESTADO / CHAVE
    if ativar and not anterior.exists():
        valor = layout.get_user_value(CHAVE)
        gravar(anterior, valor.print_(True).encode() if valor else b'')
    for arquivo, dados, v in mudancas:
        if dados or (ESTADO / f'vazio-{v}').exists():
            gravar(arquivo, dados)
        else:
            arquivo.unlink()
    if ativar:
        if not layout.set_string(CHAVE, LAYOUT):
            raise SystemExit('Não foi possível alterar a posição dos botões.')
    elif anterior.exists():
        if layout.get_string(CHAVE) == LAYOUT:
            valor = anterior.read_text()
            if valor:
                layout.set_value(CHAVE, GLib.Variant.parse(GLib.VariantType('s'), valor, None, None))
            else:
                layout.reset(CHAVE)
        anterior.unlink()
        for v in (3, 4):
            (ESTADO / f'vazio-{v}').unlink(missing_ok=True)
        ESTADO.rmdir()
    Gio.Settings.sync()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('acao', choices=['aplicar', 'desfazer'])
    mudar(parser.parse_args().acao == 'aplicar')
