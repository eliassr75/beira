import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import Pango from 'gi://Pango';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {alturaDaBarra, previasQueCabem} from './logica.js';
import {reflexo} from './miniatura.js';
import {tr} from './textos.js';

const ESPERA_ABRIR = 400;
const ESPERA_FECHAR = 250;
const DURACAO = 120;
const DISTANCIA = 8;
const MARGEM = 8;
// Margens internas do cartão e do painel, iguais às do CSS.
const BORDA_CARTAO = 16;
const BORDA_PAINEL = 16;

// Miniaturas das janelas de um app, ao passar o mouse no ícone dele.
export class Previas {
    constructor(settings) {
        this._settings = settings;
        this._icone = null;
        this._cartoes = [];
        this._abrirId = 0;
        this._fecharId = 0;
        this.aberta = false;

        this._caixa = new St.BoxLayout({
            style_class: 'chromeos-previas', reactive: true, track_hover: true, visible: false,
        });
        Main.layoutManager.addTopChrome(this._caixa);
        this._caixa.connect('notify::hover', () => this._seguirMouse());

        Main.overview.connectObject(
            'showing', () => this.fechar(),
            'item-drag-begin', () => this.fechar(), this);
        Main.layoutManager.connectObject('monitors-changed', () => this.fechar(), this);
        settings.connectObject('changed::window-previews', () => this.fechar(), this);
    }

    destroy() {
        this.fechar();
        Main.overview.disconnectObject(this);
        Main.layoutManager.disconnectObject(this);
        this._settings.disconnectObject(this);
        this._caixa.destroy();
        this._caixa = null;
    }

    // Chamado quando o mouse entra ou sai de um ícone. Devolve true se a
    // prévia substitui a dica com o nome do app.
    aoPassar(icone) {
        if (!icone.shouldShowTooltip()) {
            if (icone === this._icone)
                this._seguirMouse();
            return false;
        }
        if (this.privado || Main.overview.visible || !this._settings.get_boolean('window-previews') ||
            this._janelas(icone).length === 0) {
            this.fechar();
            return false;
        }
        if (icone === this._icone) {
            this._cancelar('_fecharId');
            return true;
        }
        const imediato = this.aberta;
        this._soltar();
        this._icone = icone;
        icone.connectObject(
            'clicked', () => this.fechar(),
            'menu-state-changed', () => this.fechar(),
            'destroy', () => this.fechar(), this);
        if (imediato)
            this._mostrar();
        else
            this._agendar('_abrirId', ESPERA_ABRIR, () => this._mostrar());
        return true;
    }

    fechar() {
        this._soltar();
        if (!this.aberta)
            return;
        this.aberta = false;
        this._caixa.remove_all_transitions();
        this._caixa.hide();
        this._limpar();
    }

    _soltar() {
        this._cancelar('_abrirId');
        this._cancelar('_fecharId');
        this._icone?.disconnectObject(this);
        this._icone = null;
    }

    _limpar() {
        this._cartoes = [];
        this._caixa.destroy_all_children();
    }

    _agendar(qual, tempo, acao) {
        this._cancelar(qual);
        this[qual] = GLib.timeout_add(GLib.PRIORITY_DEFAULT, tempo, () => {
            this[qual] = 0;
            acao();
            return GLib.SOURCE_REMOVE;
        });
    }

    _cancelar(qual) {
        if (this[qual])
            GLib.source_remove(this[qual]);
        this[qual] = 0;
    }

    // A espera dá tempo de levar o mouse do ícone até a prévia.
    _seguirMouse() {
        if (!this._icone)
            return;
        if (this._caixa.hover || this._icone.hover)
            this._cancelar('_fecharId');
        else
            this._agendar('_fecharId', ESPERA_FECHAR, () => this.fechar());
    }

    _janelas(icone) {
        return icone.app.get_windows()
            .filter(w => !w.skip_taskbar && w.get_compositor_private())
            .sort((a, b) => a.get_stable_sequence() - b.get_stable_sequence());
    }

    get _lado() {
        return this._settings.get_string('shelf-layout') === 'macos'
            ? this._settings.get_string('dock-position') : 'bottom';
    }

    _mostrar() {
        const monitor = Main.layoutManager.findMonitorForActor(this._icone);
        const janelas = this._janelas(this._icone);
        if (!monitor || janelas.length === 0) {
            this.fechar();
            return;
        }
        const {scaleFactor} = St.ThemeContext.get_for_stage(global.stage);
        const reserva = this._lado === 'bottom' ? 0 : alturaDaBarra(this._settings) + DISTANCIA;
        const livre = monitor.width / scaleFactor - 2 * MARGEM - BORDA_PAINEL - reserva;
        const {quantidade, largura} = previasQueCabem(janelas.length, livre, BORDA_CARTAO);

        this._limpar();
        this._cartoes = janelas.slice(0, quantidade)
            .map(janela => this._cartao(janela, largura * scaleFactor));
        this._cartoes.forEach(cartao => this._caixa.add_child(cartao));

        const surgindo = !this.aberta;
        this.aberta = true;
        this._caixa.show();
        this._posicionar();
        if (surgindo) {
            this._caixa.opacity = 0;
            this._caixa.ease({
                opacity: 255, duration: DURACAO, mode: Clutter.AnimationMode.EASE_OUT_QUAD,
            });
        }
    }

    _posicionar() {
        const monitor = Main.layoutManager.findMonitorForActor(this._icone);
        const {scaleFactor} = St.ThemeContext.get_for_stage(global.stage);
        const [, , largura, altura] = this._caixa.get_preferred_size();
        const [x] = this._icone.get_transformed_position();
        const margem = MARGEM * scaleFactor;
        const lado = this._lado;
        if (lado !== 'bottom') {
            const distancia = (alturaDaBarra(this._settings) + DISTANCIA) * scaleFactor;
            const y = this._icone.get_transformed_position()[1] + (this._icone.height - altura) / 2;
            this._caixa.set_position(Math.round(monitor.x + (lado === 'left' ? distancia : monitor.width - distancia - largura)),
                Math.round(Math.clamp(y, monitor.y + margem, monitor.y + monitor.height - altura - margem)));
            return;
        }
        const centro = x + (this._icone.width - largura) / 2;
        const maximo = monitor.x + monitor.width - largura - margem;
        this._caixa.set_position(
            Math.round(Math.max(monitor.x + margem, Math.min(centro, maximo))),
            Math.round(monitor.y + monitor.height - alturaDaBarra(this._settings) * scaleFactor - altura - DISTANCIA * scaleFactor));
    }

    _cartao(janela, largura) {
        const cartao = new St.Button({
            style_class: 'chromeos-previa', reactive: true, track_hover: true,
        });
        const conteudo = new St.BoxLayout({orientation: Clutter.Orientation.VERTICAL});
        const topo = new St.BoxLayout({style_class: 'chromeos-previa-topo'});
        const titulo = new St.Label({
            text: janela.title ?? '', x_expand: true, y_align: Clutter.ActorAlign.CENTER,
        });
        titulo.clutter_text.ellipsize = Pango.EllipsizeMode.END;
        const fechar = new St.Button({
            style_class: 'chromeos-previa-fechar',
            accessible_name: tr('Fechar janela'),
            y_align: Clutter.ActorAlign.CENTER,
            child: new St.Icon({icon_name: 'window-close-symbolic', icon_size: 14}),
        });
        topo.add_child(titulo);
        topo.add_child(fechar);
        topo.width = largura;
        conteudo.add_child(topo);
        conteudo.add_child(reflexo(janela, largura));
        cartao.child = conteudo;
        cartao.label_actor = titulo;
        cartao._titulo = titulo;
        cartao._fechar = fechar;

        cartao.connect('clicked', () => {
            this.fechar();
            Main.activateWindow(janela);
        });
        fechar.connect('clicked', () => janela.delete(global.get_current_time()));
        janela.connectObject(
            'notify::title', () => (titulo.text = janela.title ?? ''),
            'unmanaging', () => this._retirar(cartao), cartao);
        return cartao;
    }

    _retirar(cartao) {
        this._cartoes = this._cartoes.filter(c => c !== cartao);
        cartao.destroy();
        if (this._cartoes.length === 0)
            this.fechar();
        else
            this._posicionar();
    }
}
