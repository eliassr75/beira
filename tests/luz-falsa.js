// Um serviço de cores de mentira, só no D-Bus do teste: anota as prévias pedidas.
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
const no = Gio.DBusNodeInfo.new_for_xml(`<node><interface name="org.gnome.SettingsDaemon.Color">
<method name="NightLightPreview"><arg type="u" direction="in"/></method>
<property name="NightLightActive" type="b" access="read"/>
</interface></node>`);
// Acrescentando ao arquivo, o teste pode esvaziá-lo no meio.
const saida = Gio.File.new_for_path(GLib.file_read_link('/proc/self/fd/1'));
Gio.bus_own_name(Gio.BusType.SESSION, 'org.gnome.SettingsDaemon.Color', Gio.BusNameOwnerFlags.NONE, con => {
    con.register_object('/org/gnome/SettingsDaemon/Color', no.interfaces[0], (_c, _s, _p, _i, _m, args, chamada) => {
        const fluxo = saida.append_to(Gio.FileCreateFlags.NONE, null);
        fluxo.write_all(`previa ${args.deepUnpack()[0]}\n`, null);
        fluxo.close(null);
        chamada.return_value(null);
    }, () => new GLib.Variant('b', false), null);
}, null, null);
new GLib.MainLoop(null, false).run();
