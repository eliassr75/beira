import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import Meta from 'gi://Meta';
import Shell from 'gi://Shell';
import St from 'gi://St';

import * as Layout from 'resource:///org/gnome/shell/ui/layout.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

// O mesmo esforço que o GNOME pede no canto dele: só passar por ali não basta.
const PRESSAO = 100;
const TEMPO = 1000;
const TAMANHO = 48;
const ACOES = ['none', 'overview', 'desktop', 'launcher'];
const CANTOS = {
    'corner-top-left': [0, 0], 'corner-top-right': [1, 0],
    'corner-bottom-left': [0, 1], 'corner-bottom-right': [1, 1],
};
const CHAVES = Object.keys(CANTOS);

// Empurrar o mouse num canto da tela principal faz o que a pessoa escolheu.
export class Cantos {
    constructor(settings, {abrirLauncher}) {
        this._settings = settings;
        this._abrirLauncher = abrirLauncher;
        this._pressoes = [];
        this._recolhidas = [];
    }

    enable() {
        this._sistema = new Gio.Settings({schema_id: 'org.gnome.desktop.interface'});
        const refazer = () => this._refazer();
        this._settings.connectObject(...CHAVES.flatMap(c => [`changed::${c}`, refazer]), this);
        this._sistema.connectObject('changed::enable-hot-corners', refazer, this);
        Main.layoutManager.connectObject('monitors-changed', refazer, this);
        this._refazer();
    }

    disable() {
        this._settings.disconnectObject(this);
        this._sistema.disconnectObject(this);
        this._sistema = null;
        Main.layoutManager.disconnectObject(this);
        this._limpar();
        this._recolhidas = [];
    }

    _limpar() {
        for (const {pressao, barreiras} of this._pressoes) {
            pressao.destroy();
            barreiras.forEach(b => b.destroy());
        }
        this._pressoes = [];
    }

    _refazer() {
        this._limpar();
        Main.layoutManager._updatePanelBarrier();
        const m = Main.layoutManager.primaryMonitor;
        if (!m)
            return;
        const tamanho = TAMANHO * St.ThemeContext.get_for_stage(global.stage).scaleFactor;
        for (const [chave, [direita, baixo]] of Object.entries(CANTOS)) {
            const acao = ACOES[this._settings.get_enum(chave)];
            // O canto ativo do GNOME é este mesmo: os dois juntos abririam e fechariam.
            if (acao === 'none' ||
                chave === 'corner-top-left' && this._sistema.get_boolean('enable-hot-corners'))
                continue;
            const x = m.x + direita * m.width;
            const y = m.y + baixo * m.height;
            const {POSITIVE_X, NEGATIVE_X, POSITIVE_Y, NEGATIVE_Y} = Meta.BarrierDirection;
            const {backend} = global;
            const barreiras = [
                new Meta.Barrier({
                    backend, x1: x, x2: x,
                    y1: baixo ? y - tamanho : y, y2: baixo ? y : y + tamanho,
                    directions: direita ? NEGATIVE_X : POSITIVE_X,
                }),
                new Meta.Barrier({
                    backend, y1: y, y2: y,
                    x1: direita ? x - tamanho : x, x2: direita ? x : x + tamanho,
                    directions: baixo ? NEGATIVE_Y : POSITIVE_Y,
                }),
            ];
            const pressao = new Layout.PressureBarrier(PRESSAO, TEMPO,
                Shell.ActionMode.NORMAL | Shell.ActionMode.OVERVIEW);
            // Sair do canto depressa também bate na barreira: só vale empurrar para fora.
            pressao.setEventFilter(({dx, dy}) =>
                (direita ? dx < 0 : dx > 0) || (baixo ? dy < 0 : dy > 0));
            barreiras.forEach(b => pressao.addBarrier(b));
            pressao.connect('trigger', () => this._agir(acao));
            this._pressoes.push({chave, pressao, barreiras});
        }
    }

    _agir(acao) {
        const [, , teclas] = global.get_pointer();
        // Arrastando uma janela, o canto é dos encaixes; em tela cheia, do jogo ou vídeo.
        if (teclas & Clutter.ModifierType.BUTTON1_MASK ||
            Main.layoutManager.primaryMonitor?.inFullscreen && !Main.overview.visible)
            return;
        if (acao === 'launcher') {
            this._abrirLauncher();
        } else if (acao === 'overview') {
            if (Main.overview.shouldToggleByCornerOrButton())
                Main.overview.toggle();
        } else {
            this._mesaLimpa();
        }
    }

    // Recolhe as janelas da área atual; de novo, devolve as mesmas.
    _mesaLimpa() {
        if (Main.overview.visible)
            return;
        const {display, workspace_manager: areas} = global;
        const todas = display.sort_windows_by_stacking(
            display.get_tab_list(Meta.TabList.NORMAL_ALL, areas.get_active_workspace()));
        const abertas = todas.filter(j => !j.minimized && j.can_minimize());
        if (abertas.length) {
            this._recolhidas = abertas;
            abertas.forEach(j => j.minimize());
            return;
        }
        const voltar = this._recolhidas.filter(j => todas.includes(j));
        this._recolhidas = [];
        voltar.forEach(j => j.unminimize());
        voltar.at(-1)?.activate(global.get_current_time());
    }
}
