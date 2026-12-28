// Um systemd de mentira, só no D-Bus do teste: gjs -m systemd-falso.js <serviço> <pasta das unidades>
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import System from 'system';
const [servico, pasta] = System.programArgs;
const CAMINHO = '/org/freedesktop/systemd1/unit/teste';
const UNIDADE = 'org.freedesktop.systemd1.Unit';
let estado = 'inactive';
const no = Gio.DBusNodeInfo.new_for_xml(`<node><interface name="org.freedesktop.systemd1.Manager">
<method name="Subscribe"/>
<method name="GetUnit"><arg type="s" direction="in"/><arg type="o" direction="out"/></method>
<method name="LoadUnit"><arg type="s" direction="in"/><arg type="o" direction="out"/></method>
<method name="StartUnit"><arg type="s" direction="in"/><arg type="s" direction="in"/><arg type="o" direction="out"/></method>
<method name="StopUnit"><arg type="s" direction="in"/><arg type="s" direction="in"/><arg type="o" direction="out"/></method>
</interface><interface name="${UNIDADE}">
<property name="ActiveState" type="s" access="read"/><property name="Description" type="s" access="read"/><property name="FragmentPath" type="s" access="read"/>
</interface></node>`);
Gio.bus_own_name(Gio.BusType.SESSION, 'org.freedesktop.systemd1', Gio.BusNameOwnerFlags.NONE, con => {
    const mudar = novo => {
        estado = novo;
        con.emit_signal(null, CAMINHO, 'org.freedesktop.DBus.Properties', 'PropertiesChanged',
            new GLib.Variant('(sa{sv}as)', [UNIDADE, {ActiveState: new GLib.Variant('s', novo)}, []]));
    };
    const aosPoucos = (meio, fim) => {
        mudar(meio);
        GLib.timeout_add(0, 900, () => { mudar(fim); return false; });
    };
    con.register_object('/org/freedesktop/systemd1', no.interfaces[0], (_c, _s, _p, _i, metodo, args, chamada) => {
        const [nome] = args.n_children() ? args.deepUnpack() : [];
        if (metodo === 'Subscribe')
            return chamada.return_value(null);
        if (nome !== servico)
            return chamada.return_dbus_error('org.freedesktop.systemd1.NoSuchUnit', nome);
        chamada.return_value(new GLib.Variant('(o)', [CAMINHO]));
        if (metodo === 'StartUnit') aosPoucos('activating', GLib.file_test(`${pasta}/falhar`, GLib.FileTest.EXISTS) ? 'failed' : 'active');
        if (metodo === 'StopUnit') aosPoucos('deactivating', 'inactive');
    }, null, null);
    con.register_object(CAMINHO, no.interfaces[1], null, (_c, _s, _p, _i, prop) => new GLib.Variant('s',
        {ActiveState: estado, Description: 'Gerador de teste (modo rápido)', FragmentPath: `${pasta}/${servico}`}[prop]), null);
}, null, null);
new GLib.MainLoop(null, false).run();
