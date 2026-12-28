import Gio from 'gi://Gio';
import GLib from 'gi://GLib';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as MessageTray from 'resource:///org/gnome/shell/ui/messageTray.js';

import {passoDaBateria} from './logica.js';
import {tr} from './textos.js';

const UPOWER = 'org.freedesktop.UPower';
const APARELHO = '/org/freedesktop/UPower/devices/DisplayDevice';
const PERFIS = 'org.freedesktop.UPower.PowerProfiles';
const CAMINHO = '/org/freedesktop/UPower/PowerProfiles';
const ECONOMIA = 'power-saver';
const DESCARREGANDO = 2;

// O bloqueio de tela desativa a extensão, mas a economia continua valendo.
let guardado = null;

// Liga a economia de energia no nível escolhido e a solta ao carregar. O
// sistema devolve sozinho o modo de antes.
export class Bateria {
    constructor(settings) {
        this._settings = settings;
        this._barramento = Gio.DBus.system;
    }

    enable() {
        this._pedido = guardado?.pedido ?? null;
        this._dispensada = guardado?.dispensada ?? false;
        guardado = null;
        this._settings.connectObject(
            'changed::battery-saver', () => this._aplicar(),
            'changed::battery-saver-level', () => this._verificar(), this);
        this._aplicar();
    }

    disable() {
        this._settings.disconnectObject(this);
        if (Main.sessionMode.isLocked)
            guardado = {pedido: this._pedido, dispensada: this._dispensada};
        else
            this._soltar();
        this._desligar();
    }

    _aplicar() {
        if (!this._settings.get_boolean('battery-saver')) {
            this._soltar();
            this._dispensada = false;
            this._desligar();
        } else if (!this._leitura) {
            this._ligar().catch(e => {
                if (!e.matches?.(Gio.IOErrorEnum, Gio.IOErrorEnum.CANCELLED))
                    console.warn(`Economia de bateria: ${e.message}`);
            });
        }
    }

    async _ligar() {
        const leitura = this._leitura = new Gio.Cancellable();
        const [aparelho, perfis] = await Promise.all([
            this._proxy(UPOWER, APARELHO, `${UPOWER}.Device`, leitura),
            this._proxy(PERFIS, CAMINHO, PERFIS, leitura),
        ]);
        if (leitura.is_cancelled())
            return;
        this._aparelho = aparelho;
        this._perfis = perfis;
        aparelho.connectObject('g-properties-changed', () => this._verificar(), this);
        perfis.connectObject('g-signal::ProfileReleased', (_p, _quem, _sinal, dados) => {
            // Quem escolhe outro modo à mão dispensa a economia até carregar.
            if (this._pedido !== null && dados.deepUnpack()[0] === this._pedido) {
                this._pedido = null;
                this._dispensada = true;
            }
        }, this);
        this._verificar();
    }

    _desligar() {
        this._leitura?.cancel();
        this._leitura = null;
        this._aparelho?.disconnectObject(this);
        this._perfis?.disconnectObject(this);
        this._aparelho = null;
        this._perfis = null;
        this._pedido = null;
    }

    _proxy(nome, caminho, interface_, leitura) {
        return new Promise((resolver, falhar) => {
            Gio.DBusProxy.new(this._barramento, Gio.DBusProxyFlags.NONE, null, nome, caminho, interface_, leitura,
                (_o, res) => {
                    try {
                        resolver(Gio.DBusProxy.new_finish(res));
                    } catch (e) {
                        falhar(e);
                    }
                });
        });
    }

    _verificar() {
        const ler = (proxy, nome) => proxy?.get_cached_property(nome)?.deepUnpack();
        const nivel = ler(this._aparelho, 'Percentage');
        // Sem bateria, ou sem o serviço de perfis, não há o que fazer.
        if (nivel === undefined || !ler(this._aparelho, 'IsPresent') || !ler(this._perfis, 'ActiveProfile'))
            return;
        const descarregando = ler(this._aparelho, 'State') === DESCARREGANDO;
        if (!descarregando)
            this._dispensada = false;
        const passo = passoDaBateria({
            nivel, descarregando, limite: this._settings.get_int('battery-saver-level'),
            ligada: this._pedido !== null,
        });
        if (passo === 'soltar')
            this._soltar();
        else if (passo === 'ligar' && !this._dispensada && !this._pedindo && ler(this._perfis, 'ActiveProfile') !== ECONOMIA)
            this._pedir(nivel).catch(e => console.warn(`Economia de bateria: ${e.message}`));
    }

    async _pedir(nivel) {
        const perfis = this._perfis;
        this._pedindo = true;
        try {
            const [pedido] = await this._chamar(perfis, 'HoldProfile',
                new GLib.Variant('(sss)', [ECONOMIA, tr('Bateria baixa'), 'org.gnome.Shell']));
            // Pode ter sido desligada enquanto o pedido ia.
            if (this._perfis !== perfis) {
                this._chamar(perfis, 'ReleaseProfile', new GLib.Variant('(u)', [pedido])).catch(() => {});
                return;
            }
            this._pedido = pedido;
        } finally {
            this._pedindo = false;
        }
        const source = new MessageTray.Source({title: 'Beira', iconName: 'battery-low-symbolic'});
        Main.messageTray.add(source);
        const aviso = new MessageTray.Notification({
            source, title: tr('Economia de bateria ligada'), isTransient: true,
            body: tr('Restam {}%. O modo de antes volta quando você ligar o carregador.', Math.round(nivel)),
        });
        source.addNotification(aviso);
        this._verificar();
    }

    _soltar() {
        const pedido = this._pedido;
        this._pedido = null;
        if (pedido !== null && this._perfis) {
            this._chamar(this._perfis, 'ReleaseProfile', new GLib.Variant('(u)', [pedido]))
                .catch(e => console.warn(`Economia de bateria: ${e.message}`));
        }
    }

    _chamar(proxy, metodo, argumentos) {
        return new Promise((resolver, falhar) => {
            proxy.call(metodo, argumentos, Gio.DBusCallFlags.NONE, -1, null, (p, res) => {
                try {
                    resolver(p.call_finish(res).deepUnpack());
                } catch (e) {
                    falhar(e);
                }
            });
        });
    }
}
