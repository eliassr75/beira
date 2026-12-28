// UPower e perfis de energia de mentira, no D-Bus do teste. Uso: gjs -m bateria-falsa.js
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
const UPOWER = 'org.freedesktop.UPower';
const estado = {Percentage: 80, State: 2, IsPresent: true, ActiveProfile: 'balanced'};
const tipos = {Percentage: 'd', State: 'u', IsPresent: 'b', ActiveProfile: 's'};
const no = Gio.DBusNodeInfo.new_for_xml(`<node>
<interface name="${UPOWER}.Device"><property name="Percentage" type="d" access="read"/><property name="State" type="u" access="read"/><property name="IsPresent" type="b" access="read"/></interface>
<interface name="${UPOWER}.PowerProfiles"><property name="ActiveProfile" type="s" access="read"/>
<method name="HoldProfile"><arg type="s" direction="in"/><arg type="s" direction="in"/><arg type="s" direction="in"/><arg type="u" direction="out"/></method>
<method name="ReleaseProfile"><arg type="u" direction="in"/></method><signal name="ProfileReleased"><arg type="u"/></signal></interface>
<interface name="org.cros.Teste"><method name="Bateria"><arg type="d" direction="in"/><arg type="u" direction="in"/></method><method name="Escolher"><arg type="s" direction="in"/></method></interface></node>`);
const APARELHO = '/org/freedesktop/UPower/devices/DisplayDevice';
const PERFIS = '/org/freedesktop/UPower/PowerProfiles';
let con; let pedido = 0; let vez = 0;
const ler = nome => new GLib.Variant(tipos[nome], estado[nome]);
const mudou = (caminho, i, ...nomes) => con.emit_signal(null, caminho, 'org.freedesktop.DBus.Properties', 'PropertiesChanged',
    new GLib.Variant('(sa{sv}as)', [i, Object.fromEntries(nomes.map(n => [n, ler(n)])), []]));
const perfil = p => { estado.ActiveProfile = p; mudou(PERFIS, `${UPOWER}.PowerProfiles`, 'ActiveProfile'); };
const soltou = () => { con.emit_signal(null, PERFIS, `${UPOWER}.PowerProfiles`, 'ProfileReleased', new GLib.Variant('(u)', [pedido])); pedido = 0; };
const acoes = {
    HoldProfile: ([p]) => { pedido = ++vez; perfil(p); return new GLib.Variant('(u)', [pedido]); },
    ReleaseProfile: () => { soltou(); perfil('balanced'); return null; },
    Bateria: ([nivel, s]) => { estado.Percentage = nivel; estado.State = s; mudou(APARELHO, `${UPOWER}.Device`, 'Percentage', 'State'); return null; },
    Escolher: ([p]) => { if (pedido) soltou(); perfil(p); return null; },
};
const chamar = (_c, _s, _p, _i, metodo, args, chamada) => chamada.return_value(acoes[metodo](args.deepUnpack()));
Gio.bus_own_name(Gio.BusType.SESSION, UPOWER, Gio.BusNameOwnerFlags.NONE, c => {
    con = c;
    con.register_object(APARELHO, no.interfaces[0], null, (_c, _s, _p, _i, n) => ler(n), null);
    con.register_object(PERFIS, no.interfaces[1], chamar, (_c, _s, _p, _i, n) => ler(n), null);
    con.register_object('/teste', no.interfaces[2], chamar, null, null);
}, null, null);
Gio.bus_own_name(Gio.BusType.SESSION, `${UPOWER}.PowerProfiles`, Gio.BusNameOwnerFlags.NONE, null, null, null);
new GLib.MainLoop(null, false).run();
