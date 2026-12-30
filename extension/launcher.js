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
        if (settings.get_string('shelf-layout') === 'macos') {
            this.child.destroy();
            if (settings.get_string('dock-position') !== 'bottom')
                this.x_align = Clutter.ActorAlign.CENTER;
            this.child = new St.Icon({icon_name: 'view-app-grid-symbolic'});
            const ajustar = () => {
                const lado = settings.get_int('dock-icon-size');
                this.style = `width: ${lado}px; height: ${lado}px; border-radius: ${Math.round(lado * 0.28)}px;`;
                this.child.icon_size = Math.round(lado * 0.66);
            };
            settings.connectObject('changed::dock-icon-size', ajustar, this);
            ajustar();
        }
        this._painel = new Painel(this, settings, pecas);
        this.connect('clicked', () => this._painel.alternar());
        this.connect('destroy', () => this._painel.destroy());
    }

    get painel() {
        return this._painel;
    }
});
