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
    constructor(settings) {
        this._settings = settings;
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
        Main.layoutManager.panelBox.clip_to_allocation = true;
        Main.panel.track_hover = true;
        Main.panel.connectObject('notify::hover', () => this._hoverMudou(), this);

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
        this._settings.connectObject('changed::shelf-height', agendar, this._borda);

        // Atalhos de teclado abrem os menus mesmo com a barra oculta.
        this._injections = new InjectionManager();
        const autohide = this;
        this._injections.overrideMethod(Panel.Panel.prototype, '_toggleMenu',
            original => function (indicator) {
                autohide._revelar(false);
                original.call(this, indicator);
            });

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
        Main.panel.disconnectObject(this);
        this._settings.disconnectObject(this._borda);
        this._borda.destroy();
        this._borda = null;

        Main.panel.track_hover = false;
        Main.panel.remove_transition('translation-y');
        Main.panel.translation_y = 0;
        Main.layoutManager.panelBox.clip_to_allocation = false;
        this._reservarEspaco(true);
    }

    _reservarEspaco(reservar) {
        const lm = Main.layoutManager;
        const dados = lm._trackedActors[lm._findActor(lm.panelBox)];
        if (dados)
            dados.affectsStruts = reservar;
        lm._queueUpdateRegions();
    }

    _posicionarBorda() {
        const m = Main.layoutManager.primaryMonitor;
        if (!m)
            return;
        this._borda.set_position(m.x, m.y + m.height - 2);
        this._borda.set_size(m.width, 2);
    }

    _hoverMudou() {
        if (Main.panel.hover)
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
            if (!Main.panel.hover) {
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
        const {panelBox} = Main.layoutManager;
        const barra = new Mtk.Rectangle({
            x: panelBox.x, y: panelBox.y,
            width: panelBox.width, height: panelBox.height,
        });
        return global.get_window_actors().some(({meta_window: w}) =>
            w && !w.minimized && !w.skip_taskbar &&
            w.showing_on_its_workspace() &&
            w.get_window_type() !== Meta.WindowType.DESKTOP &&
            w.get_frame_rect().overlap(barra));
    }

    _atualizar(animar) {
        const mostrar = Main.overview.visible || this._revelada || !this._coberta();
        const destino = mostrar ? 0 : Main.panel.height;
        this._borda.visible = !mostrar;
        if (!animar) {
            Main.panel.remove_transition('translation-y');
            Main.panel.translation_y = destino;
            return;
        }
        Main.panel.ease({
            translation_y: destino,
            duration: DURACAO,
            mode: Clutter.AnimationMode.EASE_OUT_QUAD,
        });
    }
}
