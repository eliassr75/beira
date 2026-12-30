import sys
import gi

versao = sys.argv[1]
gi.require_version('Gtk', '3.0' if versao == '3' else '4.0')
from gi.repository import Gtk, GLib

Gtk.init()
if versao == 'adw':
    gi.require_version('Adw', '1')
    from gi.repository import Adw
    Adw.init()
    janela = Adw.Window()
    barra = Adw.HeaderBar()
    conteudo = Adw.ToolbarView()
    conteudo.add_top_bar(barra)
    janela.set_content(conteudo)
else:
    janela = Gtk.Window()
    barra = Gtk.HeaderBar()
    if versao == '3':
        barra.set_show_close_button(True)
    janela.set_titlebar(barra)
janela.set_title('Beira GTK ' + versao)
janela.set_default_size(530, 270)
if versao == '3':
    janela.show_all()
janela.present()
loop = GLib.MainLoop()
GLib.timeout_add_seconds(18, loop.quit)
loop.run()
