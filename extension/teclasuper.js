import Gio from 'gi://Gio';
import GObject from 'gi://GObject';
import Shell from 'gi://Shell';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';

const MODOS = Shell.ActionMode.NORMAL | Shell.ActionMode.OVERVIEW;

// Opção para a tecla Super abrir o launcher no lugar da visão geral.
export class TeclaSuper {
    // `barras` devolve [{monitor, launcher, autohide}], com a principal primeiro.
    constructor(settings, barras) {
        this._settings = settings;
        this._barras = barras;
        this._original = 0;
    }

    enable() {
        this._settings.connectObject('changed::super-launcher', () => this._aplicar(), this);
        this._aplicar();
    }

    disable() {
        this._settings.disconnectObject(this);
        this._desligar();
    }

    _aplicar() {
        if (this._settings.get_boolean('super-launcher'))
            this._ligar();
        else
            this._desligar();
    }

    _ligar() {
        if (this._original)
            return;
        this._original = GObject.signal_handler_find(global.display, {signalId: 'overlay-key'});
        if (!this._original)
            return;
        GObject.signal_handler_block(global.display, this._original);
        this._acessibilidade = new Gio.Settings({schema_id: 'org.gnome.desktop.a11y.keyboard'});
        global.display.connectObject('overlay-key', () => this._aoTocar(), this);
        // Com o painel aberto, a tecla também precisa chegar aqui para fechá-lo.
        Main.wm.allowKeybinding('overlay-key', MODOS | Shell.ActionMode.POPUP);
    }

    _desligar() {
        if (!this._original)
            return;
        global.display.disconnectObject(this);
        GObject.signal_handler_unblock(global.display, this._original);
        this._original = 0;
        this._acessibilidade = null;
        Main.wm.allowKeybinding('overlay-key', MODOS);
    }

    _aoTocar() {
        if (this._acessibilidade.get_boolean('stickykeys-enable'))
            return;
        const barras = this._barras();
        const aberto = barras.map(b => b.launcher.painel.menu).find(menu => menu.isOpen);
        const atual = global.display.get_current_monitor();
        const {launcher, autohide} = barras.find(b => b.monitor === atual) ?? barras[0];
        if (aberto) {
            aberto.close();
        } else if (Main.actionMode === Shell.ActionMode.POPUP) {
            // Outro menu está aberto.
        } else if (Main.overview.visible || !launcher.mapped) {
            // Em tela cheia não há barra para o painel acompanhar.
            Main.overview.toggle();
        } else {
            autohide.revelar();
            launcher.painel.menu.open();
        }
    }
}
