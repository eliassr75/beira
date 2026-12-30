import Clutter from 'gi://Clutter';
import St from 'gi://St';

import {InjectionManager} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as MessageTray from 'resource:///org/gnome/shell/ui/messageTray.js';

// Leva os avisos para o canto inferior direito, logo acima da barra.
export class Avisos {
    constructor(settings) {
        this._settings = settings;
        this._injections = new InjectionManager();
    }

    enable() {
        // O lado direito vem do Shelf, junto com a posição da data.
        const topo = this._settings.get_string('shelf-layout') === 'macos';
        Main.messageTray._bannerBin.y_align = topo ? Clutter.ActorAlign.START : Clutter.ActorAlign.END;

        this._settings.connectObject(
            'changed::autohide', () => this._afastar(),
            'changed::shelf-height', () => this._afastar(), this);
        St.ThemeContext.get_for_stage(global.stage).connectObject('notify::scale-factor',
            () => this._afastar(), this);
        this._afastar();

        Main.messageTray._bannerBin.connectObject('child-added',
            (_bin, aviso) => this._dimensionar(aviso), this);
        this._settings.connectObject('changed::notification-size',
            () => this._dimensionar(Main.messageTray._banner), this);
        this._dimensionar(Main.messageTray._banner);

        if (topo)
            return;
        // O Shell adia o fechamento quando o mouse sobe em direção ao aviso;
        // embaixo, o caminho até ele é descendo.
        this._injections.overrideMethod(MessageTray.MessageTray.prototype, '_notificationTimeout',
            original => function () {
                const [x, y] = global.get_pointer();
                if (y > this._lastSeenMouseY + 10 && !this._notificationHovered) {
                    this._updateNotificationTimeout(1000);
                    this._lastSeenMouseX = x;
                    this._lastSeenMouseY = y;
                    return;
                }
                if (y < this._lastSeenMouseY - 10)
                    this._lastSeenMouseY = y;
                original.call(this);
            });
    }

    disable() {
        this._injections.clear();
        this._settings.disconnectObject(this);
        Main.messageTray._bannerBin.disconnectObject(this);
        this._dimensionar(Main.messageTray._banner, 100);
        St.ThemeContext.get_for_stage(global.stage).disconnectObject(this);
        Main.messageTray._bannerBin.set({
            y_align: Clutter.ActorAlign.START,
            margin_bottom: 0,
        });
    }

    // No tema, a largura do aviso é proporcional à fonte: basta mudar a fonte.
    _dimensionar(aviso, tamanho = this._settings.get_int('notification-size')) {
        if (!aviso)
            return;
        const escala = tamanho / 100;
        const imagem = Math.round(48 * escala);
        aviso.style = escala === 1 ? null : `font-size: ${escala}em;`;
        if (!aviso._icon)
            return;
        if (escala === 1)
            aviso._icon.style = null;
        else if (aviso._icon.is_symbolic)
            aviso._icon.style = `min-width: ${imagem}px; min-height: ${imagem}px;`;
        else
            aviso._icon.style = `icon-size: ${imagem}px;`;
    }

    // Com a barra em modo ocultar, a área útil vai até a borda da tela.
    _afastar() {
        const {scaleFactor} = St.ThemeContext.get_for_stage(global.stage);
        Main.messageTray._bannerBin.margin_bottom = this._settings.get_string('shelf-layout') !== 'macos' && this._settings.get_boolean('autohide')
            ? this._settings.get_int('shelf-height') * scaleFactor : 0;
    }
}
