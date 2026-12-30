import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import Meta from 'gi://Meta';
import Mtk from 'gi://Mtk';
import Shell from 'gi://Shell';
import St from 'gi://St';

import {InjectionManager} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as Panel from 'resource:///org/gnome/shell/ui/panel.js';

const DURACAO = 200;
const ESPERA_SAIDA = 400;
const ESPERA_JANELAS = 100;

// Esconde a barra quando uma janela passa por cima dela; a borda da tela a revela.
export class AutoHide {
    constructor(settings, barra) {
        this._settings = settings;
        this._barra = barra;
        this._eixo = barra.vertical ? 'translation_x' : 'translation_y';
        this._ligado = false;
        // Outra parte da barra pode pedir que ela continue visível.
        this.segurar = () => false;
    }

    enable() {
        this._settings.connectObject('changed::autohide', () => this._aplicar(), this);
        this._aplicar();
    }

    disable() {
        this._settings.disconnectObject(this);
        this._desligar();
    }

    _aplicar() {
        if (this._settings.get_boolean('autohide'))
            this._ligar();
        else
            this._desligar();
    }

    _ligar() {
        if (this._ligado)
            return;
        this._ligado = true;
        this._revelada = false;
        this._saidaId = 0;
        this._janelasId = 0;

        this._reservarEspaco(false);
        this._barra.caixa.clip_to_allocation = !this._barra.flutuante;
        this._barra.painel.track_hover = true;
        this._barra.painel.connectObject('notify::hover', () => this._hoverMudou(), this);

        this._borda = new St.Widget({name: 'chromeos-shelf-borda', reactive: true, visible: false});
        this._borda.connect('enter-event', () => {
            this._revelar(true);
            return Clutter.EVENT_PROPAGATE;
        });
        Main.layoutManager.addChrome(this._borda, {trackFullscreen: true});
        this._posicionarBorda();
        Main.layoutManager.connectObject('monitors-changed', () => {
            this._posicionarBorda();
            this._agendar();
        }, this);

        const agendar = () => this._agendar();
        global.window_manager.connectObject(
            'map', agendar, 'destroy', agendar,
            'minimize', agendar, 'unminimize', agendar,
            'size-changed', agendar, 'switch-workspace', agendar, this);
        global.display.connectObject('grab-op-end', agendar, 'restacked', agendar, this);
        Main.overview.connectObject(
            'showing', () => this._atualizar(true), 'hidden', agendar, this);
        this._settings.connectObject('changed::shelf-height', agendar, 'changed::dock-icon-size', agendar, this._borda);

        // Atalhos de teclado abrem os menus mesmo com a barra oculta. Só a
        // barra principal tem esses menus.
        this._injections = new InjectionManager();
        const autohide = this;
        if (this._barra.principal && !this._barra.flutuante) {
            this._injections.overrideMethod(Panel.Panel.prototype, '_toggleMenu',
                original => function (indicator) {
                    autohide._revelar(false);
                    original.call(this, indicator);
                });
        }

        this._atualizar(true);
    }

    _desligar() {
        if (!this._ligado)
            return;
        this._ligado = false;
        for (const id of ['_saidaId', '_janelasId']) {
            if (this[id])
                GLib.source_remove(this[id]);
            this[id] = 0;
        }
        this._injections.clear();
        this._injections = null;
        global.window_manager.disconnectObject(this);
        global.display.disconnectObject(this);
        Main.overview.disconnectObject(this);
        Main.layoutManager.disconnectObject(this);
        this._barra.painel.disconnectObject(this);
        this._settings.disconnectObject(this._borda);
        this._borda.destroy();
        this._borda = null;

        this._barra.painel.track_hover = false;
        this._barra.painel.remove_transition(this._eixo.replace('_', '-'));
        this._barra.painel[this._eixo] = 0;
        this._barra.painel.remove_transition('opacity');
        this._barra.painel.opacity = 255;
        this._barra.caixa.clip_to_allocation = false;
        this._reservarEspaco(true);
    }

    _reservarEspaco(reservar) {
        const lm = Main.layoutManager;
        const dados = lm._trackedActors[lm._findActor(this._barra.caixa)];
        if (dados)
            dados.affectsStruts = reservar;
        lm._queueUpdateRegions();
    }

    _posicionarBorda() {
        const m = this._barra.monitor;
        if (!m)
            return;
        if (this._barra.vertical) {
            this._borda.set_position(this._barra.posicao === 'left' ? m.x : m.x + m.width - 2, m.y);
            this._borda.set_size(2, m.height);
            return;
        }
        this._borda.set_position(m.x, m.y + m.height - 2);
        this._borda.set_size(m.width, 2);
    }

    _hoverMudou() {
        if (this._barra.painel.hover)
            this._revelada = true;
        else
            this._agendarSaida();
    }

    // Mostra a barra já, para abrir algo a partir dela.
    revelar() {
        if (this._ligado)
            this._revelar(false);
    }

    _revelar(animar) {
        this._revelada = true;
        this._atualizar(animar);
        // Cobre o caso de o mouse sair sem nunca ter entrado na barra.
        this._agendarSaida();
    }

    _agendarSaida() {
        if (this._saidaId)
            return;
        this._saidaId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, ESPERA_SAIDA, () => {
            // Com um menu aberto, espera ele fechar.
            if (Main.actionMode & Shell.ActionMode.POPUP || this.segurar())
                return GLib.SOURCE_CONTINUE;
            this._saidaId = 0;
            if (!this._barra.painel.hover) {
                this._revelada = false;
                this._atualizar(true);
            }
            return GLib.SOURCE_REMOVE;
        });
    }

    // Junta rajadas de eventos de janela numa única verificação.
    _agendar() {
        if (this._janelasId)
            return;
        this._janelasId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, ESPERA_JANELAS, () => {
            this._janelasId = 0;
            this._atualizar(true);
            return GLib.SOURCE_REMOVE;
        });
    }

    _coberta() {
        const {caixa} = this._barra;
        const barra = new Mtk.Rectangle({
            x: caixa.x, y: caixa.y,
            width: caixa.width, height: caixa.height,
        });
        return global.get_window_actors().some(({meta_window: w}) =>
            w && !w.minimized && !w.skip_taskbar &&
            w.showing_on_its_workspace() &&
            w.get_window_type() !== Meta.WindowType.DESKTOP &&
            w.get_frame_rect().overlap(barra));
    }

    _atualizar(animar) {
        const mostrar = Main.overview.visible || this._revelada || !this._coberta();
        const {vertical, caixa, posicao, flutuante} = this._barra;
        const distancia = vertical ? caixa.width * (posicao === 'left' ? -1 : 1) : caixa.height;
        const destino = mostrar ? 0 : distancia;
        // A dock flutuante não encosta na borda: desceria sem sair toda da tela.
        const opacity = mostrar || !flutuante ? 255 : 0;
        this._borda.visible = !mostrar;
        if (!animar) {
            this._barra.painel.remove_transition(this._eixo.replace('_', '-'));
            this._barra.painel[this._eixo] = destino;
            this._barra.painel.remove_transition('opacity');
            this._barra.painel.opacity = opacity;
            return;
        }
        this._barra.painel.ease({
            [this._eixo]: destino,
            opacity,
            duration: DURACAO,
            mode: Clutter.AnimationMode.EASE_OUT_QUAD,
        });
    }
}
