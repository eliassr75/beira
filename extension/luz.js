import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GObject from 'gi://GObject';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';
import * as QuickSettings from 'resource:///org/gnome/shell/ui/quickSettings.js';
import {Slider} from 'resource:///org/gnome/shell/ui/slider.js';

import {horaLegivel, intensidadeDaLuz, temperaturaDaLuz} from './logica.js';

const ICONE = 'night-light-symbolic';

const BlocoDaLuz = GObject.registerClass(
class ChromeosShelfBlocoDaLuz extends QuickSettings.QuickMenuToggle {
    _init(cor) {
        super._init({title: 'Luz noturna', iconName: ICONE, toggleMode: true});
        this.menu.setHeader(ICONE, 'Luz noturna', 'Deixa as cores mais quentes à noite');
        const item = new PopupMenu.PopupBaseMenuItem({activate: false});
        this.intensidade = new Slider(0);
        this.intensidade.accessible_name = 'Intensidade da luz noturna';
        this.intensidade.x_expand = true;
        this.intensidade.y_align = Clutter.ActorAlign.CENTER;
        item.add_child(this.intensidade);
        this.menu.addMenuItem(item);
        this.menu.addSettingsAction('Horário da luz noturna', 'gnome-display-panel.desktop');
        cor.bind('night-light-enabled', this, 'checked', Gio.SettingsBindFlags.DEFAULT);
    }
});

// O botão de luz noturna do GNOME, com a intensidade e quando ela começa.
export class Luz {
    enable() {
        const {quickSettings} = Main.panel.statusArea;
        this._doGnome = quickSettings._nightLight;
        [this._original] = this._doGnome?.quickSettingsItems ?? [];
        if (!this._original)
            return;
        this._monitores = global.backend.get_monitor_manager();
        this._cor = new Gio.Settings({schema_id: 'org.gnome.settings-daemon.plugins.color'});
        this._bloco = new BlocoDaLuz(this._cor);
        quickSettings.menu.insertItemBefore(this._bloco, this._original);
        this._monitores.bind_property('night-light-supported',
            this._bloco, 'visible', GObject.BindingFlags.SYNC_CREATE);
        this._original.connectObject('notify::visible', () => this._original.hide(), this);
        this._original.hide();

        this._bloco.intensidade.connect('notify::value', () => {
            if (!this._lendo)
                this._cor.set_uint('night-light-temperature', temperaturaDaLuz(this._bloco.intensidade.value));
        });
        this._cor.connectObject('changed', () => this._mostrar(), this);
        this._doGnome._proxy.connectObject('g-properties-changed', () => this._mostrar(), this);
        this._mostrar();
    }

    disable() {
        if (!this._original)
            return;
        this._cor.disconnectObject(this);
        this._doGnome._proxy.disconnectObject(this);
        this._original.disconnectObject(this);
        this._original.visible = this._monitores.night_light_supported;
        this._bloco.destroy();
        this._bloco = this._original = this._doGnome = this._cor = this._monitores = null;
    }

    _mostrar() {
        const intensidade = intensidadeDaLuz(this._cor.get_uint('night-light-temperature'));
        if (Math.abs(intensidade - this._bloco.intensidade.value) > 0.01) {
            this._lendo = true;
            this._bloco.intensidade.value = intensidade;
            this._lendo = false;
        }
        // Ligada de dia, ela só começa mais tarde: sem dizer, pareceria quebrada.
        let quando = null;
        if (this._cor.get_boolean('night-light-enabled')) {
            if (this._doGnome._proxy.NightLightActive)
                quando = 'Ligada';
            else if (this._cor.get_boolean('night-light-schedule-automatic'))
                quando = 'Ao anoitecer';
            else
                quando = `Às ${horaLegivel(this._cor.get_double('night-light-schedule-from'))}`;
        }
        this._bloco.subtitle = quando;
    }
}
