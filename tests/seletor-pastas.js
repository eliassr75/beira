import Adw from 'gi://Adw';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Gtk from 'gi://Gtk?version=4.0';

Gio.resources_register(Gio.Resource.load('/usr/share/gnome-shell/org.gnome.Shell.Extensions.src.gresource'));
const {default: Prefs} = await import(Gio.File.new_for_path(ARGV[0] + '/prefs.js').get_uri());
Adw.init();
const settings = new Gio.Settings({schema_id: 'org.gnome.shell.extensions.chromeos-shelf'});
const janela = new Adw.PreferencesWindow();
const pagina = new Adw.PreferencesPage();
const grupo = new Adw.PreferencesGroup();
const lista = Prefs.prototype._pastasDaDock(settings);
grupo.add(lista);
pagina.add(grupo);
janela.add(pagina);
lista.expanded = true;
janela.present();

function procurar(widget, teste) {
    if (teste(widget))
        return widget;
    for (let filho = widget.get_first_child(); filho; filho = filho.get_next_sibling()) {
        const achado = procurar(filho, teste);
        if (achado)
            return achado;
    }
    return null;
}

const esperar = () => new Promise(resolve => GLib.timeout_add(GLib.PRIORITY_DEFAULT, 100, () => {
    resolve();
    return GLib.SOURCE_REMOVE;
}));
const ler = () => settings.get_strv('dock-folders');
async function escolher(caminho) {
    procurar(lista, w => w instanceof Adw.ActionRow && w.title === 'Fixar pasta…').activate();
    let dialogo;
    for (let i = 0; i < 30 && !dialogo; i++) {
        await esperar();
        dialogo = Gtk.Window.list_toplevels().find(w => w instanceof Gtk.FileChooserDialog && w.visible);
    }
    if (!dialogo)
        throw new Error('Seletor de pasta não abriu');
    if (caminho) {
        dialogo.set_current_folder(Gio.File.new_for_path(caminho));
        for (let i = 0; i < 30 && dialogo.get_current_folder()?.get_path() !== caminho; i++)
            await esperar();
    }
    dialogo.response(caminho ? Gtk.ResponseType.ACCEPT : Gtk.ResponseType.CANCEL);
    // Aguarde o GNOME terminar de clarear a janela pai antes de reabrir ou fechar.
    for (let i = 0; i < 5; i++)
        await esperar();
}
await esperar();
await escolher(null);
if (ler().length)
    throw new Error('Cancelar alterou os atalhos');
await escolher(ARGV[1]);
await escolher(null);
if (ler()[0] !== ARGV[1])
    throw new Error('Cancelar removeu a pasta anterior');
await escolher(ARGV[1]);
if (ler().length !== 1 || ler()[0] !== ARGV[1])
    throw new Error('Seleção incorreta: ' + ler());
procurar(lista, w => w instanceof Gtk.Button && w.icon_name === 'list-remove-symbolic').emit('clicked');
if (ler().length)
    throw new Error('Atalho não removido');
janela.destroy();
