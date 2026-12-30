import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import Pango from 'gi://Pango';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {MODULOS} from './listacentral.js';
import {ordemDosModulos, semBuracos} from './logica.js';
import {aoMontar, desistir} from './rapidas.js';
import {tr} from './textos.js';

const COLUNAS = 2;
// Todo bloco do GNOME herda "checked", mas estes não ligam nem desligam.
const DESLIZANTES = ['volumeOutput', 'volumeInput', 'brightness'];
const OPCOES = ['control-order', 'control-hidden', 'control-pinned'];

// Capa, música e botões do que está tocando. Some quando nada toca.
class Midia {
    constructor(fonte, aoMudar) {
        this._fonte = fonte;
        this._aoMudar = aoMudar;
        this.ator = new St.BoxLayout({style_class: 'beira-midia', x_expand: true, visible: false});
        this._capa = new St.Icon({icon_size: 44, y_align: Clutter.ActorAlign.CENTER});
        this.ator.add_child(this._capa);
        const textos = new St.BoxLayout({
            orientation: Clutter.Orientation.VERTICAL, x_expand: true, y_align: Clutter.ActorAlign.CENTER,
        });
        this._titulo = new St.Label({style_class: 'beira-midia-titulo'});
        this._artista = new St.Label({style_class: 'chromeos-tote-detalhe'});
        for (const rotulo of [this._titulo, this._artista]) {
            rotulo.clutter_text.ellipsize = Pango.EllipsizeMode.END;
            textos.add_child(rotulo);
        }
        this.ator.add_child(textos);
        this._anterior = this._botao('media-skip-backward-symbolic', tr('Anterior'), p => p.previous());
        this._tocar = this._botao('media-playback-start-symbolic', tr('Tocar ou pausar'), p => p.playPause());
        this._proxima = this._botao('media-skip-forward-symbolic', tr('Próxima'), p => p.next());
        fonte?.connectObject('player-added', () => this._trocar(), 'player-removed', () => this._trocar(), this);
        this._trocar();
    }

    _botao(icone, nome, acao) {
        const botao = new St.Button({
            style_class: 'chromeos-tote-acao', accessible_name: nome, can_focus: true, track_hover: true,
            y_align: Clutter.ActorAlign.CENTER, child: new St.Icon({icon_name: icone, icon_size: 16}),
        });
        botao.connect('clicked', () => this._atual && acao(this._atual));
        this.ator.add_child(botao);
        return botao;
    }

    alternar() {
        this._atual?.playPause();
    }

    _trocar() {
        for (const p of this._ouvidos ?? [])
            p.disconnectObject(this);
        this._ouvidos = this._fonte?.players ?? [];
        for (const p of this._ouvidos)
            p.connectObject('changed', () => this._mostrar(), this);
        this._mostrar();
    }

    _mostrar() {
        const lista = this._ouvidos;
        this._atual = lista.find(p => p.status === 'Playing') ?? lista.find(p => p === this._atual) ?? lista[0] ?? null;
        this.ator.visible = !!this._atual;
        if (this._atual) {
            const {trackTitle, trackArtists, trackCoverUrl, status, canGoNext, canGoPrevious} = this._atual;
            this._titulo.text = trackTitle;
            this._artista.text = trackArtists.join(', ');
            // Só capas locais: a Beira não baixa nada da internet por conta própria.
            this._capa.gicon = trackCoverUrl.startsWith('file://')
                ? new Gio.FileIcon({file: Gio.File.new_for_uri(trackCoverUrl)})
                : new Gio.ThemedIcon({name: 'audio-x-generic-symbolic'});
            this._tocar.child.icon_name = status === 'Playing' ? 'media-playback-pause-symbolic' : 'media-playback-start-symbolic';
            for (const [botao, pode] of [[this._anterior, canGoPrevious], [this._proxima, canGoNext]]) {
                botao.reactive = botao.can_focus = !!pode;
                botao.opacity = pode ? 255 : 90;
            }
        }
        this._aoMudar();
    }

    destruir() {
        this._fonte?.disconnectObject(this);
        for (const p of this._ouvidos)
            p.disconnectObject(this);
        this.ator.destroy();
    }
}

// No tema macOS, os blocos das configurações rápidas na ordem escolhida, com o
// que está tocando e atalhos fixados no painel.
export class Central {
    constructor(settings, blocos) {
        this._settings = settings;
        // Os blocos da própria Beira: {id: () => bloco}.
        this._blocos = blocos;
        this._fora = new Map();
        this._fixos = [];
    }

    enable() {
        this._settings.connectObject('changed::shelf-layout', () => this._aplicar(), this);
        for (const chave of OPCOES)
            this._settings.connectObject(`changed::${chave}`, () => this._arrumar(), this);
        this._aplicar();
    }

    disable() {
        this._settings.disconnectObject(this);
        this._desligar();
    }

    _aplicar() {
        this._desligar();
        if (this._settings.get_string('shelf-layout') === 'macos')
            aoMontar('_backgroundApps', this, () => this._ligar());
    }

    _ligar() {
        const {quickSettings, dateMenu} = Main.panel.statusArea;
        this._rapidas = quickSettings;
        this._grade = quickSettings.menu._grid;
        this._antes = this._grade.get_children();
        const grade = this._grade.layout_manager;
        grade._getRows = caixa => semBuracos(caixa.get_children().filter(f => f.visible && f !== grade._overlay),
            f => grade._getColSpan(caixa, f), grade.nColumns);
        this._grade.queue_relayout();
        this._midia = new Midia(dateMenu?._messageList?._messageView?._mediaSource, () => this._acender?.());
        quickSettings.menu.insertItemBefore(this._midia.ator, quickSettings._backgroundApps.quickSettingsItems[0], COLUNAS);
        this._arrumar();
    }

    _desligar() {
        desistir(this);
        if (!this._grade)
            return;
        this._soltarFixos();
        this._devolver();
        this._midia.destruir();
        delete this._grade.layout_manager._getRows;
        this._grade.queue_relayout();
        let anterior = null;
        for (const item of this._antes) {
            if (item.get_parent() !== this._grade)
                continue;
            if (anterior)
                this._grade.set_child_above_sibling(item, anterior);
            else
                this._grade.set_child_at_index(item, 0);
            anterior = item;
        }
        this._midia = this._grade = this._rapidas = this._antes = null;
    }

    _itens(id) {
        if (id === 'media')
            return [this._midia.ator];
        const daBeira = this._blocos[id]?.();
        return daBeira ? [daBeira] : this._rapidas[`_${id}`]?.quickSettingsItems ?? [];
    }

    _devolver() {
        for (const [item, colunas] of this._fora) {
            this._grade.add_child(item);
            this._grade.layout_manager.child_set_property(this._grade, item, 'column-span', colunas);
        }
        this._fora.clear();
    }

    _arrumar() {
        if (!this._grade)
            return;
        this._devolver();
        const escondidos = this._settings.get_strv('control-hidden');
        // A bateria e os botões de desligar e bloquear ficam sempre em primeiro.
        let anterior = this._rapidas._system.quickSettingsItems.at(-1);
        for (const id of ordemDosModulos(this._settings.get_strv('control-order'), MODULOS.map(m => m.id))) {
            for (const item of this._itens(id)) {
                if (item.get_parent() !== this._grade)
                    continue;
                if (escondidos.includes(id)) {
                    this._fora.set(item, this._grade.layout_manager.get_child_meta(this._grade, item).columnSpan);
                    this._grade.remove_child(item);
                    continue;
                }
                this._grade.set_child_above_sibling(item, anterior);
                anterior = item;
            }
        }
        this._fixar();
    }

    _soltarFixos() {
        for (const {botao, item} of this._fixos) {
            item.disconnectObject(botao);
            botao.destroy();
        }
        this._fixos = [];
        this._acender = null;
    }

    _fixar() {
        this._soltarFixos();
        for (const id of this._settings.get_strv('control-pinned')) {
            const modulo = MODULOS.find(m => m.id === id);
            // Rede pode ter vários blocos (cabo, Wi-Fi, VPN): vale o primeiro visível.
            const item = modulo && (this._itens(id).find(i => i.visible) ?? this._itens(id)[0]);
            if (!item)
                continue;
            const icone = new St.Icon({icon_name: modulo.icone, style_class: 'system-status-icon'});
            const botao = new St.Button({
                style_class: 'panel-button beira-fixo', accessible_name: modulo.nome, can_focus: true, track_hover: true, child: icone,
            });
            botao.connect('clicked', () => this._acionar(id, item));
            this._fixos.push({botao, icone, item, id});
            Main.panel._rightBox.insert_child_at_index(botao, this._fixos.length - 1);
            if (id !== 'media') {
                item.connectObject('notify::visible', () => this._acender(), botao);
                for (const nome of ['checked', 'icon-name']) {
                    if (item.constructor.find_property(nome))
                        item.connectObject(`notify::${nome}`, () => this._acender(), botao);
                }
            }
        }
        this._acender = () => {
            for (const {botao, icone, item, id} of this._fixos) {
                botao.visible = item.visible;
                if (id === 'media') {
                    icone.icon_name = this._midia._tocar.child.icon_name;
                    continue;
                }
                if (item.icon_name)
                    icone.icon_name = item.icon_name;
                if (item.checked)
                    botao.add_style_class_name('aceso');
                else
                    botao.remove_style_class_name('aceso');
            }
        };
        this._acender();
    }

    _acionar(id, item) {
        if (id === 'media') {
            this._midia.alternar();
        } else if (!DESLIZANTES.includes(id)) {
            if (item.toggle_mode)
                item.checked = !item.checked;
            item.emit('clicked', Clutter.BUTTON_PRIMARY);
        } else {
            // Som e brilho são controles deslizantes: abre a central.
            this._rapidas.menu.open();
        }
    }
}
