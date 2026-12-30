import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {alturaDaBarra} from './logica.js';

const FOLGA = 16;

// O indicador de volume e brilho fica logo acima da barra, em qualquer altura
// dela. As cores vêm do CSS.
export class Indicador {
    constructor(settings) {
        this._settings = settings;
    }

    enable() {
        this._settings.connectObject('changed::shelf-layout', () => this._posicionar(),
            'changed::dock-position', () => this._posicionar(),
            'changed::dock-icon-size', () => this._posicionar(), 'changed::shelf-height', () => this._posicionar(), this);
        // Depois do GNOME, que cria um indicador para cada monitor novo.
        Main.layoutManager.connectObject('monitors-changed', () => this._posicionar(), this);
        this._posicionar();
    }

    disable() {
        this._settings.disconnectObject(this);
        Main.layoutManager.disconnectObject(this);
        this._estilo(null);
    }

    _posicionar() {
        const lateral = this._settings.get_string('shelf-layout') === 'macos' &&
            this._settings.get_string('dock-position') !== 'bottom';
        this._estilo(`margin-bottom: ${(lateral ? 0 : alturaDaBarra(this._settings)) + FOLGA}px;`);
    }

    _estilo(estilo) {
        Main.osdWindowManager._osdWindows.forEach(osd => (osd._hbox.style = estilo));
    }
}
