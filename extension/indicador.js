import * as Main from 'resource:///org/gnome/shell/ui/main.js';

const FOLGA = 16;

// O indicador de volume e brilho fica logo acima da barra, em qualquer altura
// dela. As cores vêm do CSS.
export class Indicador {
    constructor(settings) {
        this._settings = settings;
    }

    enable() {
        this._settings.connectObject('changed::shelf-height', () => this._posicionar(), this);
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
        this._estilo(`margin-bottom: ${this._settings.get_int('shelf-height') + FOLGA}px;`);
    }

    _estilo(estilo) {
        Main.osdWindowManager._osdWindows.forEach(osd => (osd._hbox.style = estilo));
    }
}
