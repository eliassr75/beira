// GDM e logind de mentira, para bloquear e desbloquear sem tocar no sistema de verdade.
// Só aceita rodar no barramento do teste. Uso: gjs -m login-falso.js <pasta>   A senha é "certa".
import Gdm from 'gi://Gdm';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import System from 'system';
const [pasta] = System.programArgs;
const endereco = GLib.getenv('DBUS_SYSTEM_BUS_ADDRESS') ?? '';
if (!pasta || !endereco.includes(pasta)) {
    printerr('login-falso: este nao e o barramento do teste');
    System.exit(1);
}
const anotar = texto => {
    const saida = Gio.File.new_for_path(`${pasta}/login.log`).append_to(Gio.FileCreateFlags.NONE, null);
    saida.write_all(new TextEncoder().encode(`${texto}\n`), null);
    saida.close(null);
};
const conversas = new Set();
const SESSAO = '/org/freedesktop/login1/session/teste';
let sistema = null;
const abrir = () => sistema.emit_signal(null, SESSAO, 'org.freedesktop.login1.Session', 'Unlock', null);
const servidor = Gio.DBusServer.new_sync(`unix:dir=${pasta}`,
    Gio.DBusServerFlags.AUTHENTICATION_ALLOW_ANONYMOUS, Gio.dbus_generate_guid(), null, null);
servidor.connect('new-connection', (_s, con) => {
    const v = new Gdm.UserVerifierSkeleton();
    conversas.add([con, v]);
    const perguntar = servico => {
        v.emit_conversation_started(servico);
        v.emit_secret_info_query(servico, 'Password:');
    };
    v.connect('handle-enable-extensions', (_v, chamada) => (v.complete_enable_extensions(chamada), true));
    v.connect('handle-begin-verification-for-user', (_v, chamada, servico) => {
        v.complete_begin_verification_for_user(chamada);
        anotar(`pergunta ${servico}`);
        // Só a senha: digital e cartão não existem no teste.
        if (servico === 'gdm-password')
            perguntar(servico);
        else
            v.emit_service_unavailable(servico, '');
        return true;
    });
    v.connect('handle-answer-query', (_v, chamada, servico, resposta) => {
        v.complete_answer_query(chamada);
        anotar(`resposta ${resposta}`);
        // O PAM de verdade também demora um pouco.
        GLib.timeout_add(0, 300, () => {
            if (resposta === 'certa') {
                v.emit_verification_complete(servico);
                // Como o GDM: com a senha aceita, é o logind que manda abrir a sessão.
                abrir();
            } else {
                v.emit_problem(servico, 'Sorry, that didn’t work. Please try again.');
                v.emit_conversation_stopped(servico);
            }
            return false;
        });
        return true;
    });
    v.connect('handle-cancel', (_v, chamada) => (v.complete_cancel(chamada), true));
    v.export(con, '/org/gnome/DisplayManager/Session');
    return true;
});
servidor.start();

const registrar = (con, caminho, xml, metodos, props = {}) => Gio.DBusNodeInfo.new_for_xml(`<node>${xml}</node>`).interfaces
    .forEach(i => con.register_object(caminho, i,
        (_c, _s, _p, _i, metodo, args, chamada) => chamada.return_value(metodos[metodo](args.deepUnpack())),
        (_c, _s, _p, _i, nome) => props[nome], null));
Gio.bus_own_name(Gio.BusType.SYSTEM, 'org.gnome.DisplayManager', Gio.BusNameOwnerFlags.NONE, con => {
    registrar(con, '/org/gnome/DisplayManager/Manager', `<interface name="org.gnome.DisplayManager.Manager">
<method name="RegisterSession"><arg type="a{sv}" direction="in"/></method><method name="RegisterDisplay"><arg type="a{ss}" direction="in"/></method>
<method name="OpenReauthenticationChannel"><arg type="s" direction="in"/><arg type="s" direction="out"/></method>
<property name="Version" type="s" access="read"/></interface>`, {
        RegisterSession: () => null,
        RegisterDisplay: () => null,
        OpenReauthenticationChannel: () => (anotar('canal'), new GLib.Variant('(s)', [servidor.get_client_address()])),
    }, {Version: new GLib.Variant('s', '50.0')});
}, null, null);
Gio.bus_own_name(Gio.BusType.SYSTEM, 'org.freedesktop.login1', Gio.BusNameOwnerFlags.NONE, con => {
    sistema = con;
    registrar(con, '/org/freedesktop/login1', `<interface name="org.freedesktop.login1.Manager">
<method name="GetSession"><arg type="s" direction="in"/><arg type="o" direction="out"/></method></interface>`,
    {GetSession: () => new GLib.Variant('(o)', [SESSAO])});
    registrar(con, SESSAO, `<interface name="org.freedesktop.login1.Session">
<method name="SetLockedHint"><arg type="b" direction="in"/></method><signal name="Lock"/><signal name="Unlock"/>
<property name="Active" type="b" access="read"/><property name="Id" type="s" access="read"/></interface>`,
    {SetLockedHint: ([sim]) => (anotar(`bloqueada ${sim}`), null)},
    {Active: new GLib.Variant('b', false), Id: new GLib.Variant('s', 'teste')});
    anotar('pronto');
}, null, null);
new GLib.MainLoop(null, false).run();
