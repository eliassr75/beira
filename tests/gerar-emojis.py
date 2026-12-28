#!/usr/bin/env python3
"""Recria extension/emojis.json e emojis-en.json com os nomes do Unicode CLDR.

Usa os dicionários do pacote ibus-data. Só é preciso rodar quando sair uma
versão nova dos emojis.
"""
import json, os, unicodedata
from gi.repository import GLib

GRUPOS = {
    'Smileys & Emotion': 'Rostos', 'People & Body': 'Pessoas', 'Animals & Nature': 'Natureza',
    'Food & Drink': 'Comida', 'Activities': 'Atividades', 'Travel & Places': 'Viagem',
    'Objects': 'Objetos', 'Symbols': 'Símbolos', 'Flags': 'Bandeiras',
}
INGLES = {
    'Smileys & Emotion': 'Smileys', 'People & Body': 'People', 'Animals & Nature': 'Nature',
    'Food & Drink': 'Food', 'Activities': 'Activities', 'Travel & Places': 'Travel',
    'Objects': 'Objects', 'Symbols': 'Symbols', 'Flags': 'Flags',
}
AQUI = os.path.dirname(os.path.abspath(__file__))


def ler(idioma):
    with open(f'/usr/share/ibus/dicts/emoji-{idioma}.dict', 'rb') as f:
        dados = GLib.Variant.new_from_bytes(GLib.VariantType('(sqv)'), GLib.Bytes(f.read()), False)
    for item in dados.unpack()[2]:
        # (tipo, extras, emoji, quantidade, palavras..., nome, grupo)
        n = item[3]
        yield item[2], item[4:4 + n], item[4 + n], item[5 + n]


def sem_acento(t):
    return ''.join(c for c in unicodedata.normalize('NFD', t.lower()) if not unicodedata.combining(c))


def gerar(idioma, arquivo, nomes):
    grupos = {nome: {} for nome in nomes.values()}
    for emoji, palavras, nome, grupo in ler(idioma):
        tom = any(0x1F3FB <= ord(c) <= 0x1F3FF for c in emoji)
        if grupo not in nomes or tom or not nome:
            continue
        chave = emoji.replace('\ufe0f', '')
        atual = grupos[nomes[grupo]].get(chave)
        # A forma com U+FE0F é a que aparece colorida em todos os apps.
        if atual and len(atual[0]) >= len(emoji):
            continue
        termos = dict.fromkeys(p for t in (nome, *palavras) for p in sem_acento(t).replace(':', ' ').split())
        grupos[nomes[grupo]][chave] = [emoji, nome, ' '.join(termos)]
    saida = [{'nome': n, 'itens': list(i.values())} for n, i in grupos.items()]
    with open(f'{AQUI}/../extension/{arquivo}', 'w') as f:
        json.dump(saida, f, ensure_ascii=False, separators=(',', ':'))
    print([(g['nome'], len(g['itens'])) for g in saida])


gerar('pt', 'emojis.json', GRUPOS)
gerar('en', 'emojis-en.json', INGLES)
