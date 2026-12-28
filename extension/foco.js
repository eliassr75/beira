import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import GObject from 'gi://GObject';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as QuickSettings from 'resource:///org/gnome/shell/ui/quickSettings.js';

import {minutosRestantes} from './logica.js';
import {tr} from './textos.js';

const PAPEL = 'chromeos-foco';
const ICONE = 'preferences-system-time-symbolic';
const DURACOES = [25, 50];
const MAIS = 10;
// Depois disso, avisar que o foco acabou só confundiria.
const ATRASO_MAXIMO = 3600;

const agora = () => Math.floor(Date.now() / 1000);

const BlocoDeFoco = GObject.registerClass(
class ChromeosShelfBlocoDeFoco extends QuickSettings.QuickMenuToggle {
    _init(foco) {
        super._init({title: tr('Modo foco'), iconName: ICONE, toggleMode: false});
        this.menu.setHeader(ICONE, tr('Modo foco'), tr('Silencia as notificações por um tempo'));
        for (const minutos of DURACOES)
            this.menu.addAction(tr('{} minutos', minutos), () => foco.iniciar(minutos));
        this.connect('clicked', () => foco.alternar());
    }
});

// Cronômetro que liga o "Não perturbe" do GNOME e o devolve como estava.
export class Foco {
    constructor(settings, aoMudar) {
        this._settings = settings;
        this._aoMudar = aoMudar;
        this._id = 0;
    }

    enable() {
        this._banners = new Gio.Settings({schema_id: 'org.gnome.desktop.notifications'});
        this._bloco = new BlocoDeFoco(this);
        this._indicador = new QuickSettings.SystemIndicator();
        this._indicador.quickSettingsItems.push(this._bloco);
        Main.panel.statusArea.quickSettings.addExternalIndicator(this._indicador);

        this._botao = new PanelMenu.Button(0.5, tr('Modo foco'));
        const caixa = new St.BoxLayout({style_class: 'chromeos-foco'});
        this._tempo = new St.Label({y_align: Clutter.ActorAlign.CENTER});
        caixa.add_child(new St.Icon({icon_name: ICONE, style_class: 'system-status-icon'}));
        caixa.add_child(this._tempo);
        this._botao.add_child(caixa);
        this._botao.menu.addAction(tr('Mais {} minutos', MAIS), () => this._mais(MAIS));
        this._botao.menu.addAction(tr('Terminar agora'), () => this.parar());
        this._botao.hide();
        Main.panel.addToStatusArea(PAPEL, this._botao, 0, 'right');
        this._aoMudar();
        this._retomar();
    }

    disable() {
        // O bloqueio de tela também desativa a extensão: o foco continua valendo.
        if (!Main.sessionMode.isLocked)
            this.parar();
        this._cancelar();
        this._botao.menu.close(false);
        this._botao.menu.actor.get_allocation_box();
        this._botao.destroy();
        this._botao = null;
        this._indicador.quickSettingsItems.forEach(i => i.destroy());
        this._indicador.destroy();
        this._indicador = null;
        this._bloco = null;
        this._banners = null;
    }

    get _fim() {
        return this._settings.get_int64('focus-until');
    }

    alternar() {
        if (this._fim)
            this.parar();
        else
            this.iniciar(DURACOES[0]);
    }

    iniciar(minutos) {
        // O estado fica gravado: se a sessão cair, os avisos não ficam mudos.
        if (!this._fim)
            this._settings.set_boolean('focus-had-banners', this._banners.get_boolean('show-banners'));
        this._settings.set_int64('focus-until', agora() + minutos * 60);
        this._banners.set_boolean('show-banners', false);
        this._atualizar();
    }

    _mais(minutos) {
        if (!this._fim)
            return;
        this._settings.set_int64('focus-until', this._fim + minutos * 60);
        this._atualizar();
    }

    parar() {
        if (this._fim) {
            this._settings.set_int64('focus-until', 0);
            if (this._settings.get_boolean('focus-had-banners'))
                this._banners.set_boolean('show-banners', true);
        }
        this._atualizar();
    }

    _retomar() {
        this._atualizar();
    }

    _cancelar() {
        if (this._id)
            GLib.source_remove(this._id);
        this._id = 0;
    }

    _atualizar() {
        this._cancelar();
        const fim = this._fim;
        const falta = fim - agora();
        if (fim && falta <= 0) {
            this.parar();
            if (-falta < ATRASO_MAXIMO)
                Main.notify(tr('Tempo de foco concluído'), tr('As notificações voltaram ao normal.'));
            return;
        }
        const ativo = fim > 0;
        this._bloco.checked = ativo;
        this._botao.visible = ativo;
        if (!ativo) {
            this._bloco.subtitle = null;
            return;
        }
        const texto = `${minutosRestantes(falta)} min`;
        this._tempo.text = texto;
        this._bloco.subtitle = tr('Faltam {}', texto);
        // Só acorda quando o número de minutos muda.
        this._id = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, falta % 60 || 60, () => {
            this._id = 0;
            this._atualizar();
            return GLib.SOURCE_REMOVE;
        });
    }
}
