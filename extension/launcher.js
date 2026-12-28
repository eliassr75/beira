import Clutter from 'gi://Clutter';
import GObject from 'gi://GObject';
import St from 'gi://St';

import {Painel} from './painel.js';
import {tr} from './textos.js';

export const Launcher = GObject.registerClass(
class ChromeosShelfLauncher extends St.Button {
    _init(settings, pecas) {
        super._init({
            style_class: 'chromeos-launcher',
            accessible_name: tr('Aplicativos'),
            can_focus: true,
            y_align: Clutter.ActorAlign.CENTER,
            child: new St.Widget({
                style_class: 'chromeos-launcher-anel',
                x_align: Clutter.ActorAlign.CENTER,
                y_align: Clutter.ActorAlign.CENTER,
            }),
        });
        this._painel = new Painel(this, settings, pecas);
        this.connect('clicked', () => this._painel.alternar());
        this.connect('destroy', () => this._painel.destroy());
    }

    get painel() {
        return this._painel;
    }
});
