import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';

import {tr} from './textos.js';

const PAPEL = 'chromeos-celular';
const SERVICO = 'org.gnome.Shell.Extensions.GSConnect';
const CAMINHO = '/org/gnome/Shell/Extensions/GSConnect';
const APARELHO = `${SERVICO}.Device`;
const ACOES = [
    ['share', tr('Enviar arquivo…')],
    ['clipboardPush', tr('Enviar o que copiei')],
    ['sms', tr('Mensagens')],
    ['ring', tr('Fazer tocar')],
];

// O celular conectado pelo GSConnect, com a bateria. Sem ele, nada aparece.
export class Celular {
    constructor(settings, aoMudar) {
        this._settings = settings;
        this._aoMudar = aoMudar;
        this._botao = null;
        this._vigia = 0;
        this._soltar();
    }

    enable() {
        this._settings.connectObject('changed::phone', () => this._aplicar(), this);
        this._aplicar();
    }

    disable() {
        this._settings.disconnectObject(this);
        this._desligar();
    }

    _aplicar() {
        this._desligar();
        if (!this._settings.get_boolean('phone'))
            return;
        // Só observa: quem inicia o GSConnect é ele mesmo.
        this._vigia = Gio.bus_watch_name(Gio.BusType.SESSION, SERVICO, Gio.BusNameWatcherFlags.NONE,
            (con, _nome, dono) => this._ligar(con, dono), () => this._perder());
    }

    _desligar() {
        if (this._vigia)
            Gio.bus_unwatch_name(this._vigia);
        this._vigia = 0;
        this._perder();
    }

    _ligar(con, dono) {
        this._perder();
        this._con = con;
        this._dono = dono;
        const ouvir = (interfaceDbus, sinal, caminho) => con.signal_subscribe(dono, interfaceDbus, sinal,
            caminho, null, Gio.DBusSignalFlags.NONE, () => this._procurar());
        this._sinais = [
            ouvir('org.freedesktop.DBus.ObjectManager', 'InterfacesAdded', CAMINHO),
            ouvir('org.freedesktop.DBus.ObjectManager', 'InterfacesRemoved', CAMINHO),
            ouvir('org.freedesktop.DBus.Properties', 'PropertiesChanged', null),
        ];
        this._procurar();
    }

    _perder() {
        this._sinais?.forEach(id => this._con.signal_unsubscribe(id));
        this._sinais = null;
        this._dono = null;
        this._soltar();
        this._remover();
    }

    _soltar() {
        this._acoes?.disconnectObject(this);
        this._acoes = null;
        this._caminho = null;
        this._nome = null;
    }

    _procurar() {
        const dono = this._dono;
        this._con.call(dono, CAMINHO, 'org.freedesktop.DBus.ObjectManager', 'GetManagedObjects', null,
            null, Gio.DBusCallFlags.NO_AUTO_START, 3000, null, (con, res) => {
                let objetos;
                try {
                    [objetos] = con.call_finish(res).recursiveUnpack();
                } catch (e) {
                    console.debug(`Celular: ${e.message}`);
                    return;
                }
                // Desligado, ou outro GSConnect no lugar, durante a consulta.
                if (dono && dono === this._dono)
                    this._escolher(objetos);
            });
    }

    _escolher(objetos) {
        const achado = Object.entries(objetos).map(([caminho, faces]) => [caminho, faces[APARELHO]])
            .find(([, a]) => a?.Connected && a.Paired && ['phone', 'tablet'].includes(a.Type));
        if (!achado) {
            this._soltar();
            this._remover();
            return;
        }
        const [caminho, {Name: nome}] = achado;
        if (caminho !== this._caminho) {
            this._soltar();
            this._caminho = caminho;
            this._acoes = Gio.DBusActionGroup.get(this._con, this._dono, caminho);
            const mostrar = () => this._mostrar();
            this._acoes.connectObject('action-added', mostrar, 'action-removed', mostrar,
                'action-enabled-changed', mostrar, 'action-state-changed', mostrar, this);
            // A primeira consulta é que faz o grupo passar a avisar.
            this._acoes.list_actions();
        }
        this._nome = nome;
        this._mostrar();
    }

    get _bateria() {
        const estado = this._acoes?.has_action('battery') && this._acoes.get_action_state('battery');
        if (!estado)
            return null;
        const [carregando, icone, nivel] = estado.deepUnpack();
        return nivel >= 0 ? {carregando, icone, nivel} : null;
    }

    _criar() {
        this._botao = new PanelMenu.Button(0.5, tr('Celular'));
        const caixa = new St.BoxLayout({style_class: 'chromeos-foco'});
        this._porcento = new St.Label({y_align: Clutter.ActorAlign.CENTER});
        caixa.add_child(new St.Icon({icon_name: 'phone-symbolic', style_class: 'system-status-icon'}));
        caixa.add_child(this._porcento);
        this._botao.add_child(caixa);
        this._titulo = new PopupMenu.PopupImageMenuItem('', 'phone-symbolic', {reactive: false, can_focus: false});
        this._botao.menu.addMenuItem(this._titulo);
        this._botao.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
        this._itens = ACOES.map(([acao, texto]) =>
            [acao, this._botao.menu.addAction(texto, () => this._acoes?.activate_action(acao, null))]);
        Main.panel.addToStatusArea(PAPEL, this._botao, 0, 'right');
        this._aoMudar();
    }

    _remover() {
        if (this._botao) {
            this._botao.menu.close(false);
            this._botao.menu.actor.get_allocation_box();
            this._botao.destroy();
        }
        this._botao = null;
    }

    _mostrar() {
        if (!this._botao)
            this._criar();
        const bateria = this._bateria;
        this._porcento.visible = !!bateria;
        this._porcento.text = bateria ? `${bateria.nivel}%` : '';
        this._titulo.label.text = bateria
            ? `${this._nome} · ${bateria.nivel}%${bateria.carregando ? tr(', carregando') : ''}` : this._nome;
        this._titulo.setIcon(bateria?.icone || 'phone-symbolic');
        for (const [acao, item] of this._itens)
            item.visible = this._acoes.has_action(acao) && this._acoes.get_action_enabled(acao);
    }
}
