from pathlib import Path
import sys
import tempfile
import os

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'nautilus'))
with tempfile.TemporaryDirectory() as pasta:
    os.environ['XDG_DATA_HOME'] = pasta
    from beira_etiquetas import EtiquetasBeira
    a = EtiquetasBeira()
    uris = ['file:///tmp/Projeto%20Azul.txt', 'file:///tmp/Outro.txt']
    a.menu(uris)[0].props.menu.get_items()[4].activate()
    a.marcar(uris[:1], 1, True)
    a.db.close()
    b = EtiquetasBeira()
    assert list(b.buscar(4, 'proJeto azul')) == [(uris[0], '/tmp/Projeto Azul.txt')]
    assert len(list(b.buscar(4, ''))) == 2
    b.menu(uris)[0].props.menu.get_items()[4].activate()
    assert not list(b.buscar(4, '')) and len(list(b.buscar(1, ''))) == 1
    print('ok    etiquetas persistem, filtram e saem por cor')
    if os.environ.get('WAYLAND_DISPLAY') == 'cros-test':
        from gi.repository import Gtk
        b.janela(None, 1)
        janela = Gtk.Window.list_toplevels()[-1]
        busca = janela.get_child().get_first_child()
        lista = janela.get_child().get_last_child().get_child().get_child()
        busca.set_text('inexistente')
        busca.emit('search-changed')
        assert isinstance(lista.get_first_child().get_child(), Gtk.Label)
        busca.set_text('projeto')
        busca.emit('search-changed')
        lista.get_first_child().get_child().get_last_child().emit('clicked')
        assert not list(b.buscar(1, ''))
        janela.destroy()
        print('ok    janela de etiquetas filtra e remove')
