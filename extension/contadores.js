import Gio from 'gi://Gio';
import GLib from 'gi://GLib';

import * as Signals from 'resource:///org/gnome/shell/misc/signals.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

const NOME = 'com.canonical.Unity';

// O bloqueio de tela desativa a extensão, e os apps não repetem o que já disseram.
let guardados = new Map();

// Quantas mensagens não lidas cada app diz ter, pelo protocolo que a dock do
// Ubuntu também usa. Emite "mudou" com o id do app.
export class Contadores extends Signals.EventEmitter {
    constructor(settings) {
        super();
        this._settings = settings;
        // app -> (processo no D-Bus -> {quantidade, visivel})
        this._apps = guardados;
        guardados = new Map();
        const bus = Gio.DBus.session;
        const nenhum = Gio.DBusSignalFlags.NONE;
        this._assinaturas = [
            bus.signal_subscribe(null, `${NOME}.LauncherEntry`, 'Update', null, null, nenhum,
                (_c, processo, _o, _i, _s, dados) => this._aoInformar(processo, dados)),
            bus.signal_subscribe('org.freedesktop.DBus', 'org.freedesktop.DBus', 'NameOwnerChanged',
                '/org/freedesktop/DBus', null, nenhum, (_c, _p, _o, _i, _s, dados) => {
                    const [nome, , novo] = dados.deepUnpack();
                    if (!novo)
                        this._esquecer(nome);
                }),
        ];
        // Vários apps só informam o número se este nome existir.
        this._nomeId = bus.own_name(NOME, Gio.BusNameOwnerFlags.ALLOW_REPLACEMENT, null, null);
        settings.connectObject('changed::unread-badges', () => this.emit('mudou', null), this);
        this._conferirGuardados();
    }

    destroy() {
        guardados = Main.sessionMode.isLocked ? this._apps : new Map();
        this._settings.disconnectObject(this);
        this._assinaturas.forEach(id => Gio.DBus.session.signal_unsubscribe(id));
        Gio.DBus.session.unown_name(this._nomeId);
        this._apps = new Map();
        this.disconnectAll();
    }

    de(app) {
        if (!this._settings.get_boolean('unread-badges'))
            return 0;
        return [...this._apps.get(app)?.values() ?? []]
            .reduce((soma, {quantidade, visivel}) => soma + (visivel ? Math.max(0, quantidade) : 0), 0);
    }

    _aoInformar(processo, dados) {
        if (dados.get_type_string() !== '(sa{sv})')
            return;
        const [endereco, valores] = dados.recursiveUnpack();
        const app = endereco.replace(/^application:\/\//, '');
        const processos = this._apps.get(app) ?? new Map();
        const atual = processos.get(processo) ?? {quantidade: 0, visivel: false};
        // Cada mensagem traz só o que mudou.
        const quantidade = Number(valores['count'] ?? atual.quantidade);
        const visivel = Boolean(valores['count-visible'] ?? atual.visivel);
        processos.set(processo, {quantidade: Number.isFinite(quantidade) ? quantidade : 0, visivel});
        this._apps.set(app, processos);
        this.emit('mudou', app);
    }

    _esquecer(processo) {
        for (const [app, processos] of this._apps) {
            if (!processos.delete(processo))
                continue;
            if (processos.size === 0)
                this._apps.delete(app);
            this.emit('mudou', app);
        }
    }

    // Um app pode ter fechado enquanto a tela estava bloqueada.
    _conferirGuardados() {
        const processos = new Set([...this._apps.values()].flatMap(p => [...p.keys()]));
        for (const processo of processos) {
            Gio.DBus.session.call('org.freedesktop.DBus', '/org/freedesktop/DBus', 'org.freedesktop.DBus',
                'NameHasOwner', new GLib.Variant('(s)', [processo]), null, Gio.DBusCallFlags.NONE, -1, null,
                (con, res) => {
                    try {
                        if (!con.call_finish(res).deepUnpack()[0])
                            this._esquecer(processo);
                    } catch (e) {
                        console.warn(`Contador de não lidas: ${e.message}`);
                    }
                });
        }
    }
}
