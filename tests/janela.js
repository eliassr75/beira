// Janela GTK de teste: gjs -m janela.js <app-id> <quantidade>
import Gtk from 'gi://Gtk?version=4.0';
import System from 'system';
const [id, n] = System.programArgs;
const app = new Gtk.Application({application_id: id});
app.connect('activate', () => {
    for (let i = 0; i < Number(n); i++)
        new Gtk.ApplicationWindow({application: app, title: `${id} ${i}`, default_width: 500, default_height: 300}).present();
});
app.run([]);
