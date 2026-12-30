"""Menu opcional do Nautilus. Mantém as etiquetas fora dos documentos."""
import sqlite3
from pathlib import Path

import gi

gi.require_version('Nautilus', '4.1')
gi.require_version('Gtk', '4.0')
from gi.repository import Gio, GLib, GObject, Gtk, Nautilus

PT = GLib.get_language_names()[0].startswith('pt')
CORES = ('🔴 Vermelho', '🟠 Laranja', '🟡 Amarelo', '🟢 Verde', '🔵 Azul', '🟣 Roxo') if PT else (
    '🔴 Red', '🟠 Orange', '🟡 Yellow', '🟢 Green', '🔵 Blue', '🟣 Purple')


class EtiquetasBeira(GObject.Object, Nautilus.MenuProvider):
    def __init__(self):
        super().__init__()
        pasta = Path(GLib.get_user_data_dir()) / 'beira'
        pasta.mkdir(mode=0o700, exist_ok=True)
        self.db = sqlite3.connect(pasta / 'etiquetas.db', timeout=0.2)
        self.db.execute('CREATE TABLE IF NOT EXISTS etiquetas (uri TEXT, cor INTEGER, PRIMARY KEY(uri,cor))')

    def marcar(self, uris, cor, adicionar):
        comando = ('INSERT OR IGNORE INTO etiquetas VALUES (?,?)' if adicionar
                   else 'DELETE FROM etiquetas WHERE uri=? AND cor=?')
        with self.db:
            self.db.executemany(comando, [(uri, cor) for uri in uris])
        self.emit_items_updated_signal()

    def buscar(self, cor, termo):
        termo = termo.casefold()
        for uri, in self.db.execute('SELECT uri FROM etiquetas WHERE cor=? ORDER BY uri', (cor,)):
            caminho = Gio.File.new_for_uri(uri).get_path()
            if caminho and termo in caminho.casefold():
                yield uri, caminho

    def janela(self, _item, cor):
        janela = Gtk.Window(title=CORES[cor], default_width=540, default_height=380)
        caixa = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=8)
        busca = Gtk.SearchEntry()
        lista = Gtk.ListBox(selection_mode=Gtk.SelectionMode.NONE)
        caixa.append(busca)
        caixa.append(Gtk.ScrolledWindow(child=lista, vexpand=True))
        janela.set_child(caixa)

        def atualizar(*_):
            lista.remove_all()
            for uri, caminho in self.buscar(cor, busca.get_text()):
                linha = Gtk.Box()
                abrir = Gtk.Button(hexpand=True, tooltip_text=caminho)
                abrir.set_child(Gtk.Label(label=caminho, xalign=0, ellipsize=2))
                abrir.connect('clicked', lambda _, u=uri: Gio.DBus.session.call(
                    'org.freedesktop.FileManager1', '/org/freedesktop/FileManager1',
                    'org.freedesktop.FileManager1', 'ShowItems', GLib.Variant('(ass)', ([u], '')),
                    None, Gio.DBusCallFlags.NONE, -1, None, None))
                tirar = Gtk.Button(icon_name='list-remove-symbolic',
                                   tooltip_text='Remover etiqueta' if PT else 'Remove tag')
                tirar.connect('clicked', remover, uri)
                linha.append(abrir)
                linha.append(tirar)
                lista.append(linha)
            if not lista.get_first_child():
                lista.append(Gtk.Label(label='Sem resultados' if PT else 'No results'))

        def remover(_, uri):
            self.marcar([uri], cor, False)
            atualizar()

        busca.connect('search-changed', atualizar)
        atualizar()
        janela.present()

    def get_background_items(self, _pasta):
        return self.menu([])

    def get_file_items(self, arquivos):
        return self.menu([f.get_uri() for f in arquivos]) if all(f.get_uri_scheme() == 'file' for f in arquivos) else []

    def menu(self, uris):
        raiz = Nautilus.MenuItem.new('Beira::tags', 'Etiquetas' if PT else 'Tags')
        menu = Nautilus.Menu.new()
        raiz.set_submenu(menu)
        comuns = set(range(len(CORES)))
        for uri in uris:
            comuns.intersection_update(c for c, in self.db.execute('SELECT cor FROM etiquetas WHERE uri=?', (uri,)))
            if not comuns:
                break
        for cor, nome in enumerate(CORES):
            if uris:
                item = Nautilus.MenuItem.new(f'Beira::tag{cor}', ('✓ ' if cor in comuns else '') + nome)
                item.connect('activate', lambda _, c=cor: self.marcar(uris, c, c not in comuns))
                menu.append_item(item)
        for cor, nome in enumerate(CORES):
            item = Nautilus.MenuItem.new(f'Beira::find{cor}', ('Buscar ' if PT else 'Find ') + nome)
            item.connect('activate', self.janela, cor)
            menu.append_item(item)
        return [raiz]
