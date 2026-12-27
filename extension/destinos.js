import GLib from 'gi://GLib';
import Mtk from 'gi://Mtk';
import Shell from 'gi://Shell';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';

// Informa a cada janela onde está o seu ícone, para a animação de minimizar
// ir até ele. Sem isso, o Shell usa o canto superior esquerdo.
export class Destinos {
    constructor(apps) {
        this._apps = apps;
        this._id = 0;
    }

    enable() {
        const agendar = () => this._agendar();
        const {_box: box} = this._apps;
        const observar = item => item.connectObject('notify::allocation', agendar, this);

        box.get_children().forEach(observar);
        box.connectObject(
            'child-added', (_box, item) => observar(item),
            'notify::allocation', agendar, this);
        this._apps.connectObject('notify::allocation', agendar, this);
        Main.layoutManager.panelBox.connectObject('notify::allocation', agendar, this);
        Shell.WindowTracker.get_default().connectObject('tracked-windows-changed', agendar, this);
        this._agendar();
    }

    disable() {
        if (this._id)
            GLib.source_remove(this._id);
        this._id = 0;
        const {_box: box} = this._apps;
        box.get_children().forEach(item => item.disconnectObject(this));
        box.disconnectObject(this);
        this._apps.disconnectObject(this);
        Main.layoutManager.panelBox.disconnectObject(this);
        Shell.WindowTracker.get_default().disconnectObject(this);
        global.get_window_actors().forEach(a => a.meta_window?.set_icon_geometry(null));
    }

    // Espera o layout terminar e junta mudanças seguidas numa só passada.
    _agendar() {
        if (this._id)
            return;
        this._id = GLib.idle_add(GLib.PRIORITY_DEFAULT_IDLE, () => {
            this._id = 0;
            this._atualizar();
            return GLib.SOURCE_REMOVE;
        });
    }

    _atualizar() {
        for (const {child} of this._apps._box.get_children()) {
            const icone = child?.app && child.icon?.icon;
            if (!icone)
                continue;
            const [x, y] = icone.get_transformed_position();
            const [width, height] = icone.get_transformed_size();
            if (!Number.isFinite(x) || !width)
                continue;
            const destino = new Mtk.Rectangle({
                x: Math.round(x),
                // Com a barra recolhida, vale a posição que ela tem quando aparece.
                y: Math.round(y - Main.panel.translation_y),
                width: Math.round(width),
                height: Math.round(height),
            });
            child.app.get_windows().forEach(w => w.set_icon_geometry(destino));
        }
    }
}
