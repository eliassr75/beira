#!/usr/bin/env python3
"""Adiciona ou remove um item de uma lista do org.gnome.shell sem mexer no resto."""
import ast
import subprocess
import sys

chave, acao, item = sys.argv[1:]
texto = subprocess.check_output(['gsettings', 'get', 'org.gnome.shell', chave], text=True)
atual = ast.literal_eval(texto.removeprefix('@as').strip())
nova = [i for i in atual if i != item] + ([item] if acao == 'adicionar' else [])
if set(nova) != set(atual):
    subprocess.check_call(['gsettings', 'set', 'org.gnome.shell', chave, str(nova)])
