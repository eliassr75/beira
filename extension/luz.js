import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import GObject from 'gi://GObject';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';
import * as QuickSettings from 'resource:///org/gnome/shell/ui/quickSettings.js';
import {Slider} from 'resource:///org/gnome/shell/ui/slider.js';

import {dentroDoHorario, horaLegivel, intensidadeDaLuz, temperaturaDaLuz} from './logica.js';

const ICONE = 'night-light-symbolic';
// O GNOME só aceita prévias de até 120 s: renovando antes, ela não acaba.
const PREVIA = 120;
const RENOVAR = 60;
const AMOSTRA = 5;

// Ligada antes da hora. Sobrevive ao bloqueio da tela, mas não a um novo login.
let antesDaHora = false;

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
        this.jaLigada = new PopupMenu.PopupSwitchMenuItem('Aplicar agora, sem esperar o horário', false);
        this.menu.addMenuItem(this.jaLigada);
        this.menu.addSettingsAction('Horário da luz noturna', 'gnome-display-panel.desktop');
        cor.bind('night-light-enabled', this, 'checked', Gio.SettingsBindFlags.DEFAULT);
    }
});

// O botão de luz noturna do GNOME, com a intensidade e quando ela começa.
// O do GNOME, ligado de dia, não muda nada até anoitecer; este aplica na hora.
export class Luz {
    enable() {
        // Logo depois do login, o GNOME ainda está montando os botões dele.
        this._grade = Main.panel.statusArea.quickSettings.menu._grid;
        this._grade.connectObject('child-added', () => this._montar(), this);
        this._montar();
    }

    _montar() {
        const {quickSettings} = Main.panel.statusArea;
        const [original] = quickSettings._nightLight?.quickSettingsItems ?? [];
        if (!original?.get_parent())
            return;
        this._grade.disconnectObject(this);
        this._doGnome = quickSettings._nightLight;
        this._original = original;
        this._monitores = global.backend.get_monitor_manager();
        this._cor = new Gio.Settings({schema_id: 'org.gnome.settings-daemon.plugins.color'});
        this._bloco = new BlocoDaLuz(this._cor);
        quickSettings.menu.insertItemBefore(this._bloco, this._original);
        this._monitores.bind_property('night-light-supported',
            this._bloco, 'visible', GObject.BindingFlags.SYNC_CREATE);
        this._original.connectObject('notify::visible', () => this._original.hide(), this);
        this._original.hide();

        this._bloco.intensidade.connect('notify::value', () => {
            if (this._lendo)
                return;
            this._cor.set_uint('night-light-temperature', temperaturaDaLuz(this._bloco.intensidade.value));
            if (!antesDaHora && !(this._ligada() && this._noHorario()))
                this._previa(AMOSTRA);
        });
        this._bloco.connect('clicked', () => this._aplicarJa(this._bloco.checked));
        this._bloco.jaLigada.connect('toggled', (_item, sim) => this._aplicarJa(sim));
        this._bloco.menu.connect('open-state-changed', (_menu, aberto) => {
            if (aberto)
                this._mostrar();
        });
        this._cor.connectObject('changed', () => this._mostrar(), this);
        this._doGnome._proxy.connectObject('g-properties-changed', () => this._mostrar(), this);
        this._mostrar();
        if (antesDaHora)
            this._manter();
    }

    disable() {
        this._grade.disconnectObject(this);
        this._grade = null;
        if (!this._original)
            return;
        this._parar();
        if (!Main.sessionMode.isLocked && antesDaHora) {
            antesDaHora = false;
            this._previa(1);
        }
        this._cor.disconnectObject(this);
        this._doGnome._proxy.disconnectObject(this);
        this._original.disconnectObject(this);
        this._original.visible = this._monitores.night_light_supported;
        this._bloco.destroy();
        this._bloco = this._original = this._doGnome = this._cor = this._monitores = null;
    }

    _ligada() {
        return this._cor.get_boolean('night-light-enabled');
    }

    _noHorario() {
        const ler = nome => this._doGnome._proxy.get_cached_property(nome)?.unpack() ?? -1;
        let [de, ate] = [ler('Sunset'), ler('Sunrise')];
        // Sem saber onde o computador está, o GNOME também usa o horário marcado.
        if (!this._cor.get_boolean('night-light-schedule-automatic') || de <= 0 || ate <= 0) {
            de = this._cor.get_double('night-light-schedule-from');
            ate = this._cor.get_double('night-light-schedule-to');
        }
        const d = new Date();
        return dentroDoHorario(d.getHours() + d.getMinutes() / 60, de, ate);
    }

    _previa(segundos) {
        this._doGnome._proxy.call('NightLightPreview', new GLib.Variant('(u)', [segundos]),
            Gio.DBusCallFlags.NONE, -1, null, (proxy, res) => {
                try {
                    proxy.call_finish(res);
                } catch (e) {
                    console.warn(`Luz noturna: ${e.message}`);
                }
            });
    }

    _aplicarJa(sim) {
        // Acertar o interruptor pelo código também o faz avisar.
        if (sim === antesDaHora)
            return;
        const antes = antesDaHora;
        antesDaHora = sim && this._ligada() && !this._noHorario();
        if (antesDaHora)
            this._manter();
        else if (antes)
            this._largar();
        this._mostrar();
    }

    _parar() {
        if (this._id)
            GLib.source_remove(this._id);
        this._id = 0;
    }

    _largar() {
        antesDaHora = false;
        this._parar();
        this._previa(1);
    }

    _manter() {
        this._parar();
        this._previa(PREVIA);
        this._id = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, RENOVAR, () => {
            // Na hora marcada, quem cuida é o próprio GNOME.
            this._mostrar();
            if (!antesDaHora)
                return GLib.SOURCE_REMOVE;
            this._previa(PREVIA);
            return GLib.SOURCE_CONTINUE;
        });
    }

    _mostrar() {
        const ligada = this._ligada();
        const noHorario = this._noHorario();
        if (antesDaHora && (!ligada || noHorario))
            this._largar();
        const intensidade = intensidadeDaLuz(this._cor.get_uint('night-light-temperature'));
        if (Math.abs(intensidade - this._bloco.intensidade.value) > 0.01) {
            this._lendo = true;
            this._bloco.intensidade.value = intensidade;
            this._lendo = false;
        }
        // Ligada de dia, ela só começa mais tarde: sem dizer, pareceria quebrada.
        let quando = null;
        if (ligada) {
            if (antesDaHora || this._doGnome._proxy.NightLightActive)
                quando = 'Ligada';
            else if (this._cor.get_boolean('night-light-schedule-automatic'))
                quando = 'Ao anoitecer';
            else
                quando = `Às ${horaLegivel(this._cor.get_double('night-light-schedule-from'))}`;
        }
        this._bloco.subtitle = quando;
        this._bloco.jaLigada.visible = ligada && !noHorario;
        this._bloco.jaLigada.setToggleState(antesDaHora);
    }
}
