import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import GObject from 'gi://GObject';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';
import * as QuickSettings from 'resource:///org/gnome/shell/ui/quickSettings.js';

import {PERFIS} from './listaperfis.js';
import {tr} from './textos.js';

const ICONE = 'preferences-other-symbolic';
const ENERGIA = ['org.freedesktop.UPower.PowerProfiles', '/org/freedesktop/UPower/PowerProfiles', 'org.freedesktop.UPower.PowerProfiles'];

// O bloqueio de tela desliga a barra, mas o perfil continua. Um novo login, não.
let ativo = null;

const BlocoDePerfis = GObject.registerClass(
class ChromeosShelfBlocoDePerfis extends QuickSettings.QuickMenuToggle {
    _init(perfis, escolher) {
        super._init({title: tr('Perfil'), iconName: ICONE, toggleMode: false});
        this.menu.setHeader(ICONE, tr('Perfis'), tr('Muda várias opções de uma vez'));
        this.itens = new Map();
        for (const {id, nome, icone} of PERFIS) {
            const item = this.menu.addAction(nome, () => perfis.alternar(id), icone);
            this.itens.set(id, item);
        }
        this.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
        this.menu.addAction(tr('Escolher o que cada um muda'), escolher);
        this.connect('clicked', () => {
            if (perfis.atual)
                perfis.terminar();
            else
                this.menu.open();
        });
    }
});

const IndicadorDePerfis = GObject.registerClass(
class ChromeosShelfIndicadorDePerfis extends QuickSettings.SystemIndicator {
    _init(bloco) {
        super._init();
        this.icone = this._addIndicator();
        this.icone.visible = false;
        this.quickSettingsItems.push(bloco);
    }
});

// Trabalho, Bateria e Apresentação: cada um liga um conjunto de opções e, ao
// terminar, devolve o que mudou.
export class Perfis {
    constructor(settings, {foco, acordado, escolher}) {
        this._settings = settings;
        this._foco = foco;
        this._acordado = acordado;
        this._escolher = escolher;
        this._barramento = Gio.DBus.system;
    }

    enable() {
        this._origens = {
            beira: this._settings,
            avisos: new Gio.Settings({schema_id: 'org.gnome.desktop.notifications'}),
            interface: new Gio.Settings({schema_id: 'org.gnome.desktop.interface'}),
        };
        this._bloco = new BlocoDePerfis(this, this._escolher);
        this._indicador = new IndicadorDePerfis(this._bloco);
        Main.panel.statusArea.quickSettings.addExternalIndicator(this._indicador);
        // A sessão caiu ou terminou com um perfil ligado: devolve o que ele mudou.
        if (!ativo && this._settings.get_string('profile-active'))
            this._devolver();
        this._mostrar();
    }

    disable() {
        if (!Main.sessionMode.isLocked)
            this.terminar();
        this._bloco.destroy();
        this._bloco = null;
        this._indicador.destroy();
        this._indicador = null;
        this._origens = null;
    }

    get atual() {
        return ativo?.id ?? '';
    }

    alternar(id) {
        const mesmo = this.atual === id;
        this.terminar();
        if (!mesmo)
            this._comecar(id);
    }

    terminar() {
        if (!ativo)
            return;
        const {pedido, acordou} = ativo;
        ativo = null;
        if (acordou)
            this._acordado.parar();
        if (pedido)
            this._soltar(pedido);
        this._devolver();
        this._mostrar();
    }

    _comecar(id) {
        const escolhas = this._settings.get_value('profiles').deepUnpack()[id] ?? [];
        const perfil = ativo = {id, pedido: 0, acordou: false};
        const mudancas = [];
        const mudar = (origem, chave, novo) => {
            const settings = this._origens[origem];
            if (settings.get_boolean(chave) !== novo)
                mudancas.push({origem, chave, novo, padrao: settings.get_user_value(chave) === null});
        };
        if (escolhas.includes('silence')) {
            // O foco também mexe nos avisos: termina antes, para saber como eram.
            this._foco.parar();
            mudar('avisos', 'show-banners', false);
        }
        if (escolhas.includes('hide-badges'))
            mudar('beira', 'unread-badges', false);
        if (escolhas.includes('hide-shelf'))
            mudar('beira', 'autohide', true);
        if (escolhas.includes('no-animations'))
            mudar('interface', 'enable-animations', false);
        // Grava como era antes de mudar: se a sessão cair no meio, dá para devolver.
        this._settings.set_string('profile-before', JSON.stringify(mudancas));
        this._settings.set_string('profile-active', id);
        mudancas.forEach(({origem, chave, novo}) => this._origens[origem].set_boolean(chave, novo));
        if (escolhas.includes('awake') && !this._acordado.ligado) {
            perfil.acordou = true;
            this._acordado.iniciar(Infinity);
        }
        if (escolhas.includes('power-saver'))
            this._economizar(perfil).catch(e => console.warn(`Perfis: ${e.message}`));
        this._mostrar();
    }

    _devolver() {
        let mudancas = [];
        try {
            mudancas = JSON.parse(this._settings.get_string('profile-before') || '[]');
        } catch {
            // Sem saber como era, não mexe.
        }
        for (const {origem, chave, novo, padrao} of mudancas) {
            const settings = this._origens[origem];
            // Com o foco ligado por cima do perfil, é ele quem devolve os avisos.
            if (chave === 'show-banners' && this._settings.get_int64('focus-until')) {
                this._settings.set_boolean('focus-had-banners', !novo);
                continue;
            }
            // O que a pessoa mudou durante o perfil fica como ela deixou.
            if (settings.get_boolean(chave) !== novo)
                continue;
            if (padrao)
                settings.reset(chave);
            else
                settings.set_boolean(chave, !novo);
        }
        this._settings.reset('profile-before');
        this._settings.reset('profile-active');
    }

    // O sistema devolve sozinho o modo de energia de antes.
    async _economizar(perfil) {
        const [pedido] = await this._chamar('HoldProfile',
            new GLib.Variant('(sss)', ['power-saver', tr('Perfil da Beira'), 'org.gnome.Shell']));
        // Desligado antes de a resposta chegar.
        if (ativo === perfil)
            perfil.pedido = pedido;
        else
            this._soltar(pedido);
    }

    _soltar(pedido) {
        // Quem escolheu outro modo à mão já desfez o pedido.
        this._chamar('ReleaseProfile', new GLib.Variant('(u)', [pedido])).catch(() => {});
    }

    _chamar(metodo, argumentos) {
        return new Promise((resolver, falhar) => {
            this._barramento.call(...ENERGIA, metodo, argumentos, null, Gio.DBusCallFlags.NONE, -1, null, (con, res) => {
                try {
                    resolver(con.call_finish(res).deepUnpack());
                } catch (e) {
                    falhar(e);
                }
            });
        });
    }

    _mostrar() {
        const perfil = PERFIS.find(p => p.id === this.atual);
        this._bloco.checked = !!perfil;
        this._bloco.subtitle = perfil?.nome ?? null;
        this._indicador.icone.visible = !!perfil;
        if (perfil)
            this._indicador.icone.icon_name = perfil.icone;
        this._bloco.itens.forEach((item, id) =>
            item.setOrnament(id === perfil?.id ? PopupMenu.Ornament.CHECK : PopupMenu.Ornament.NONE));
    }
}
