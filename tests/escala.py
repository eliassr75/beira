#!/usr/bin/env python3
"""Muda a escala dos monitores do GNOME de teste. Uso: escala.py 1.25 [2 ...], uma por monitor."""
import sys
from gi.repository import Gio, GLib

pedidas = [float(e) for e in sys.argv[1:]]
bus = Gio.bus_get_sync(Gio.BusType.SESSION, None)
NOME, CAMINHO = 'org.gnome.Mutter.DisplayConfig', '/org/gnome/Mutter/DisplayConfig'


def chamar(metodo, args=None):
    return bus.call_sync(NOME, CAMINHO, NOME, metodo, args, None, 0, 10000, None).unpack()


serie, monitores, logicos, _props = chamar('GetCurrentState')
novos, x = [], 0
for i, ((conector, *_), modos, _p) in enumerate(monitores):
    modo = next(m for m in modos if m[6].get('is-current'))
    pedida = pedidas[min(i, len(pedidas) - 1)]
    # Só valem as escalas que dão um número inteiro de pixels.
    escala = min(modo[5], key=lambda e: abs(e - pedida))
    novos.append((x, 0, escala, 0, i == 0, [(conector, modo[0], {})]))
    x += round(modo[1] / escala)
    print(f'{conector} {modo[1]}x{modo[2]} escala {escala:.3f}')
chamar('ApplyMonitorsConfig', GLib.Variant('(uua(iiduba(ssa{sv}))a{sv})', (serie, 1, novos, {})))
