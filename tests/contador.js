// App falso que informa mensagens não lidas. Lê da entrada: "<app> <quantidade> <visivel 0|1>".
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import GioUnix from 'gi://GioUnix';
const entrada = new Gio.DataInputStream({base_stream: new GioUnix.InputStream({fd: 0, close_fd: false})});
const con = Gio.DBusConnection.new_for_address_sync(GLib.getenv('DBUS_SESSION_BUS_ADDRESS'),
    Gio.DBusConnectionFlags.AUTHENTICATION_CLIENT | Gio.DBusConnectionFlags.MESSAGE_BUS_CONNECTION, null, null);
for (;;) {
    const [linha] = entrada.read_line_utf8(null);
    if (linha === null) break;
    const [app, n, visivel] = linha.split(' ');
    con.emit_signal(null, '/com/canonical/unity/launcherentry/1', 'com.canonical.Unity.LauncherEntry', 'Update',
        new GLib.Variant('(sa{sv})', [`application://${app}`, {
            'count': new GLib.Variant('x', Number(n)), 'count-visible': new GLib.Variant('b', visivel === '1'),
        }]));
    con.flush_sync(null);
}
con.close_sync(null);
