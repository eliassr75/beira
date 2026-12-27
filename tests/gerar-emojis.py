#!/usr/bin/env python3
"""Recria extension/emojis.json com os nomes em português do Unicode CLDR.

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


def principal():
    grupos = {nome: {} for nome in GRUPOS.values()}
    for emoji, palavras, nome, grupo in ler('pt'):
        tom = any(0x1F3FB <= ord(c) <= 0x1F3FF for c in emoji)
        if grupo not in GRUPOS or tom or not nome:
            continue
        chave = emoji.replace('\ufe0f', '')
        atual = grupos[GRUPOS[grupo]].get(chave)
        # A forma com U+FE0F é a que aparece colorida em todos os apps.
        if atual and len(atual[0]) >= len(emoji):
            continue
        termos = dict.fromkeys(p for t in (nome, *palavras) for p in sem_acento(t).replace(':', ' ').split())
        grupos[GRUPOS[grupo]][chave] = [emoji, nome, ' '.join(termos)]
    saida = [{'nome': n, 'itens': list(i.values())} for n, i in grupos.items()]
    with open(f'{AQUI}/../extension/emojis.json', 'w') as f:
        json.dump(saida, f, ensure_ascii=False, separators=(',', ':'))
    print([(g['nome'], len(g['itens'])) for g in saida])


principal()
