import Clutter from 'gi://Clutter';
import GObject from 'gi://GObject';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';

export const Launcher = GObject.registerClass(
class ChromeosShelfLauncher extends St.Button {
    _init() {
        super._init({
            style_class: 'chromeos-launcher',
            accessible_name: 'Aplicativos',
            can_focus: true,
            y_align: Clutter.ActorAlign.CENTER,
            child: new St.Widget({
                style_class: 'chromeos-launcher-anel',
                x_align: Clutter.ActorAlign.CENTER,
                y_align: Clutter.ActorAlign.CENTER,
            }),
        });
        this.connect('clicked', () => this._alternar());
    }

    _alternar() {
        if (Main.overview.visible && Main.overview.dash.showAppsButton.checked)
            Main.overview.hide();
        else
            Main.overview.showApps();
    }
});
