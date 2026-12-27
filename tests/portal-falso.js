// Imita um serviço D-Bus: opcionalmente espera outro serviço, depois assume o nome.
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import System from 'system';
const [nome, depende] = System.programArgs;
const bus = Gio.DBus.session;
if (depende) {
    try {
        bus.call_sync('org.freedesktop.DBus', '/org/freedesktop/DBus', 'org.freedesktop.DBus', 'StartServiceByName',
            new GLib.Variant('(su)', [depende, 0]), null, 0, 75000, null);
    } catch (e) { printerr(e.message); }
}
Gio.bus_own_name_on_connection(bus, nome, 0, null, null);
new GLib.MainLoop(null, false).run();
