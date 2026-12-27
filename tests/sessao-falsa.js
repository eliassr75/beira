// Um gerente de sessão de mentira, só no D-Bus do teste: anota os pedidos.
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
const no = Gio.DBusNodeInfo.new_for_xml(`<node><interface name="org.gnome.SessionManager">
<method name="Inhibit"><arg type="s" direction="in"/><arg type="u" direction="in"/><arg type="s" direction="in"/><arg type="u" direction="in"/><arg type="u" direction="out"/></method>
<method name="Uninhibit"><arg type="u" direction="in"/></method>
</interface></node>`);
let proximo = 7;
Gio.bus_own_name(Gio.BusType.SESSION, 'org.gnome.SessionManager', Gio.BusNameOwnerFlags.NONE, con => {
    con.register_object('/org/gnome/SessionManager', no.interfaces[0], (_c, _s, _p, _i, metodo, args, chamada) => {
        const dados = args.deepUnpack();
        print(metodo === 'Inhibit' ? `segura ${proximo} ${dados[3]}` : `solta ${dados[0]}`);
        // Devagar, para dar tempo de desligar antes da resposta.
        GLib.timeout_add(0, 200, () => {
            chamada.return_value(metodo === 'Inhibit' ? new GLib.Variant('(u)', [proximo++]) : null);
            return false;
        });
    }, null, null);
}, null, null);
new GLib.MainLoop(null, false).run();
