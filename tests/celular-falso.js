// Um GSConnect de mentira, com um celular: gjs -m celular-falso.js <arquivo onde anota as ações>
// Comandos pela entrada: ligar, desligar, bateria <n>, sair
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import GioUnix from 'gi://GioUnix';
import System from 'system';
const NOME = 'org.gnome.Shell.Extensions.GSConnect';
const RAIZ = '/org/gnome/Shell/Extensions/GSConnect';
const CAMINHO = `${RAIZ}/Device/teste`;
const laco = new GLib.MainLoop(null, false);
const no = Gio.DBusNodeInfo.new_for_xml(`<node><interface name="org.freedesktop.DBus.ObjectManager">
<method name="GetManagedObjects"><arg type="a{oa{sa{sv}}}" direction="out"/></method></interface></node>`);
const v = (t, x) => new GLib.Variant(t, x);
const dados = {Connected: v('b', false), Paired: v('b', true), Name: v('s', 'Celular de teste'), Type: v('s', 'phone')};
const con = Gio.DBus.session;
const acoes = new Gio.SimpleActionGroup();
const bateria = Gio.SimpleAction.new_stateful('battery', new GLib.VariantType('(bsii)'), v('(bsii)', [false, 'battery-good-symbolic', 80, 0]));
acoes.add_action(bateria);
for (const nome of ['share', 'ring', 'sms']) {
    const acao = new Gio.SimpleAction({name: nome, enabled: nome !== 'sms'});
    acao.connect('activate', () => GLib.file_set_contents(System.programArgs[0], nome));
    acoes.add_action(acao);
}
con.register_object(RAIZ, no.interfaces[0], (_c, _s, _p, _i, _m, _a, chamada) =>
    chamada.return_value(v('(a{oa{sa{sv}}})', [{[CAMINHO]: {[`${NOME}.Device`]: dados}}])), null, null);
con.export_action_group(CAMINHO, acoes);
Gio.bus_own_name_on_connection(con, NOME, Gio.BusNameOwnerFlags.NONE, null, null);
const conectar = ligado => {
    dados.Connected = v('b', ligado);
    con.emit_signal(null, CAMINHO, 'org.freedesktop.DBus.Properties', 'PropertiesChanged',
        v('(sa{sv}as)', [`${NOME}.Device`, {Connected: dados.Connected}, []]));
};
const entrada = new Gio.DataInputStream({base_stream: new GioUnix.InputStream({fd: 0})});
const ouvir = () => entrada.read_line_async(0, null, (_f, res) => {
    const [linha] = entrada.read_line_finish_utf8(res);
    const [comando, valor] = (linha ?? 'sair').split(' ');
    if (comando === 'ligar' || comando === 'desligar')
        conectar(comando === 'ligar');
    if (comando === 'bateria')
        bateria.state = v('(bsii)', [true, 'battery-low-charging-symbolic', Number(valor), 0]);
    if (comando === 'sair')
        laco.quit();
    else
        ouvir();
});
ouvir();
laco.run();
