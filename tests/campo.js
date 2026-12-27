// Janela com um campo de texto; o título mostra o que há nele.
import Gtk from 'gi://Gtk?version=4.0';
const app = new Gtk.Application({application_id: 'org.cros.Campo'});
app.connect('activate', () => {
    const campo = new Gtk.Entry();
    const janela = new Gtk.ApplicationWindow({application: app, title: 'campo:', child: campo, default_width: 400});
    campo.connect('changed', () => (janela.title = `campo:${campo.text}`));
    janela.present();
    campo.grab_focus();
});
app.run([]);
