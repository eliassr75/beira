import Clutter from 'gi://Clutter';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';

// Menu do botão direito numa área vazia da barra ou no launcher.
export class MenuDaBarra {
    constructor(settings, launcher, abrirPreferencias) {
        this._settings = settings;
        this.menu = new PopupMenu.PopupMenu(Main.layoutManager.dummyCursor, 0.5, St.Side.BOTTOM);
        this.menu.actor.hide();
        Main.uiGroup.add_child(this.menu.actor);
        this._manager = new PopupMenu.PopupMenuManager(Main.panel);
        this._manager.addMenu(this.menu);

        this._ocultar = new PopupMenu.PopupSwitchMenuItem('Ocultar automaticamente', false);
        this._ocultar.connect('toggled', (_item, ligado) => settings.set_boolean('autohide', ligado));
        this.menu.addMenuItem(this._ocultar);
        this.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
        this.menu.addAction('Configurações da barra', abrirPreferencias);

        this._gestos = [Main.panel, launcher].map(ator => {
            const gesto = new Clutter.ClickGesture({
                required_button: Clutter.BUTTON_SECONDARY,
                recognize_on_press: true,
            });
            gesto.connect('recognize', () => this._abrir(gesto.get_coords_abs().x));
            ator.add_action_full('chromeos-menu', Clutter.EventPhase.TARGET, gesto);
            return [ator, gesto];
        });
    }

    _abrir(x) {
        this._ocultar.setToggleState(this._settings.get_boolean('autohide'));
        const {y} = Main.layoutManager.panelBox;
        Main.layoutManager.setDummyCursorGeometry(x, y, 0, 0);
        this.menu.open();
    }

    destroy() {
        this._gestos.forEach(([ator, gesto]) => ator.remove_action(gesto));
        this.menu.destroy();
        this.menu = null;
    }
}
