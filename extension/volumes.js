import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GObject from 'gi://GObject';
import Pango from 'gi://Pango';
import Shell from 'gi://Shell';
import St from 'gi://St';

import {InjectionManager} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';
import {Slider} from 'resource:///org/gnome/shell/ui/slider.js';

import {aoMontar, desistir} from './rapidas.js';
import {tr} from './textos.js';

// Os próprios controles de som, que não tocam nada.
const DE_FORA = ['org.gnome.VolumeControl', 'org.PulseAudio.pavucontrol'];
const VOLUME_AO_RELIGAR = 0.25;

function appDoSom(som) {
    const sistema = Shell.AppSystem.get_default();
    const id = som.get_application_id();
    const nome = som.get_name() ?? '';
    return (id && sistema.lookup_app(`${id.replace(/\.desktop$/, '')}.desktop`)) ||
        sistema.get_running().find(a => a.get_name().toLowerCase() === nome.toLowerCase()) ||
        (nome && sistema.lookup_desktop_wmclass(nome)) || null;
}

// Um app e todos os sons dele: um navegador tem um para cada aba.
const LinhaDeVolume = GObject.registerClass(
class ChromeosShelfLinhaDeVolume extends PopupMenu.PopupBaseMenuItem {
    _init(nome, gicon, maximo) {
        super._init({activate: false, reactive: false, can_focus: false});
        this._maximo = maximo;
        this._sons = [];
        this._nome = nome;
        this.icone = new St.Button({
            style_class: 'icon-button flat', can_focus: true, y_align: Clutter.ActorAlign.CENTER,
            child: new St.Icon({gicon, icon_size: 20}),
        });
        this.icone.connect('clicked', () => this._silenciar(!this._mudo));
        const rotulo = new St.Label({
            text: nome, style_class: 'chromeos-volume-nome', y_align: Clutter.ActorAlign.CENTER,
        });
        rotulo.clutter_text.ellipsize = Pango.EllipsizeMode.END;
        this.controle = new Slider(0);
        this.controle.set({
            accessible_name: tr('Volume de {}', nome), x_expand: true, y_align: Clutter.ActorAlign.CENTER,
        });
        this.controle.connect('notify::value', () => this._mudar());
        [this.icone, rotulo, this.controle].forEach(a => this.add_child(a));
        this.connect('destroy', () => this._soltar());
    }

    set sons(sons) {
        this._soltar();
        this._sons = sons;
        for (const som of sons) {
            som.connectObject('notify::volume', () => this._mostrar(),
                'notify::is-muted', () => this._mostrar(), this);
        }
        this._mostrar();
    }

    get _mudo() {
        return this._sons.every(s => s.is_muted);
    }

    _soltar() {
        this._sons.forEach(s => s.disconnectObject(this));
        this._sons = [];
    }

    _mostrar() {
        if (this._mudando)
            return;
        const mudo = this._mudo;
        this._lendo = true;
        this.controle.value = mudo ? 0
            : Math.min(1, Math.max(...this._sons.filter(s => !s.is_muted).map(s => s.volume)) / this._maximo);
        this._lendo = false;
        this.icone.opacity = mudo ? 110 : 255;
        this.icone.accessible_name = mudo
            ? tr('Ativar o som de {}', this._nome) : tr('Silenciar o som de {}', this._nome);
    }

    _mudar() {
        if (this._lendo)
            return;
        const volume = Math.round(this.controle.value * this._maximo);
        // Cada som avisa ao mudar; no meio do caminho, a linha voltaria atrás.
        this._mudando = true;
        for (const som of this._sons) {
            som.volume = volume;
            som.push_volume();
            if (som.is_muted !== (volume === 0))
                som.change_is_muted(volume === 0);
        }
        this._mudando = false;
        this.icone.opacity = volume ? 255 : 110;
    }

    _silenciar(mudo) {
        for (const som of this._sons) {
            if (!mudo && som.volume === 0) {
                som.volume = VOLUME_AO_RELIGAR * this._maximo;
                som.push_volume();
            }
            som.change_is_muted(mudo);
        }
    }
});

// O volume de cada app que está tocando, no menu ao lado do volume geral.
export class Volumes {
    enable() {
        this._injecoes = new InjectionManager();
        this._linhas = new Map();
        aoMontar('_volumeOutput', this, indicador => this._montar(indicador));
    }

    disable() {
        desistir(this);
        this._injecoes.clear();
        this._controle?.disconnectObject(this);
        this._secao?.destroy();
        this._geral?._sync();
        this._linhas.clear();
        this._controle = this._secao = this._geral = null;
    }

    _montar(indicador) {
        [this._geral] = indicador.quickSettingsItems;
        this._secao = new PopupMenu.PopupMenuSection();
        this._secao.addMenuItem(new PopupMenu.PopupSeparatorMenuItem(tr('Volume dos apps')));
        // Depois da lista de saídas de som.
        this._geral.menu.addMenuItem(this._secao, 1);
        const linhas = this._linhas;
        // Com uma saída só, o GNOME esconde a seta que abre o menu.
        this._injecoes.overrideMethod(this._geral, '_sync', original => function () {
            original.call(this);
            this.menuEnabled ||= linhas.size > 0;
        });
        this._ouvir(this._geral._control);
    }

    _ouvir(controle) {
        this._controle?.disconnectObject(this);
        this._controle = controle;
        controle.connectObject('stream-added', () => this._atualizar(),
            'stream-removed', () => this._atualizar(),
            'state-changed', () => this._atualizar(), this);
        this._atualizar();
    }

    _atualizar() {
        const porApp = new Map();
        for (const som of this._controle.get_sink_inputs()) {
            if (som.is_event_stream || DE_FORA.includes(som.get_application_id()))
                continue;
            const app = appDoSom(som);
            const nome = app?.get_name() ?? som.get_name() ?? tr('Outro som');
            const chave = app?.get_id() ?? nome;
            if (!porApp.has(chave)) {
                porApp.set(chave, {
                    nome, sons: [],
                    gicon: app?.get_icon() ?? new Gio.ThemedIcon({
                        names: [som.get_icon_name(), 'audio-x-generic-symbolic'].filter(n => n),
                    }),
                });
            }
            porApp.get(chave).sons.push(som);
        }
        // As linhas que continuam não são refeitas: podem estar sendo arrastadas.
        for (const [chave, linha] of this._linhas) {
            if (!porApp.has(chave)) {
                linha.destroy();
                this._linhas.delete(chave);
            }
        }
        for (const [chave, {nome, gicon, sons}] of porApp) {
            if (!this._linhas.has(chave)) {
                const linha = new LinhaDeVolume(nome, gicon, this._controle.get_vol_max_norm());
                this._secao.addMenuItem(linha);
                this._linhas.set(chave, linha);
            }
            this._linhas.get(chave).sons = sons;
        }
        this._secao.actor.visible = this._linhas.size > 0;
        this._geral._sync();
        if (!this._geral.menuEnabled)
            this._geral.menu.close();
    }
}
