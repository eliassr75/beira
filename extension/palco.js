import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import Meta from 'gi://Meta';
import Mtk from 'gi://Mtk';
import Shell from 'gi://Shell';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {guardar, retomar} from './bloqueio.js';
import {noPalco} from './nopalco.js';
import {reflexo} from './miniatura.js';
import {tr} from './textos.js';

const LARGURA = 176;
const MINIATURA = 148;
const ALTURA_DO_GRUPO = 124;

const app = janela => Shell.WindowTracker.get_default().get_window_app(janela);
const abertas = () => global.display.list_all_windows();

// O grupo em uso fica na tela; os outros esperam, em miniatura, na lateral. Por
// baixo, são janelas minimizadas: se algo falhar, continuam todas na barra.
export class Palco {
    constructor(settings) {
        this._settings = settings;
        this._ligado = false;
    }

    enable() {
        this._settings.connectObject('changed::side-groups', () => this._aplicar(),
            'changed::shelf-layout', () => this._aplicar(),
            'changed::dock-position', () => this._ligado && this._arrumar(), this);
        this._aplicar();
    }

    disable() {
        this._settings.disconnectObject(this);
        this._desligar();
    }

    _aplicar() {
        const sim = this._settings.get_boolean('side-groups') && this._settings.get_string('shelf-layout') === 'macos';
        if (sim && !this._ligado)
            this._ligar();
        else if (!sim)
            this._desligar();
    }

    _ligar() {
        this._ligado = true;
        this._faixa = new St.BoxLayout({
            name: 'beiraPalco', style_class: 'beira-palco', orientation: Clutter.Orientation.VERTICAL,
            width: LARGURA * this._escala, visible: false,
        });
        Main.layoutManager.addChrome(this._faixa, {affectsStruts: true, trackFullscreen: true});
        Main.ctrlAltTabManager.addGroup(this._faixa, tr('Grupos de janelas'), 'focus-windows-symbolic');
        // Cada grupo é uma lista de janelas; o último usado vem primeiro.
        const vivas = new Set(abertas());
        const antes = retomar('palco');
        this._grupos = (antes?.grupos ?? []).map(g => g.filter(j => vivas.has(j))).filter(g => g.length);
        this._guardadas = noPalco;
        (antes?.guardadas ?? []).filter(j => vivas.has(j)).forEach(j => noPalco.add(j));
        this._lugares = new Map((antes?.lugares ?? []).filter(([j]) => vivas.has(j)));
        global.display.connectObject('notify::focus-window', () => this._depois(), 'window-created', () => this._depois(),
            'workareas-changed', () => this._posicionar(), this);
        global.workspace_manager.connectObject('active-workspace-changed', () => this._depois(), this);
        global.window_manager.connectObject('minimize', () => this._depois(), 'destroy', () => this._depois(), this);
        Main.layoutManager.connectObject('monitors-changed', () => this._depois(), this);
        this._arrumar();
    }

    _desligar() {
        if (!this._ligado)
            return;
        this._ligado = false;
        if (this._espera)
            GLib.source_remove(this._espera);
        this._espera = 0;
        for (const alvo of [global.display, global.workspace_manager, global.window_manager, Main.layoutManager])
            alvo.disconnectObject(this);
        const vivas = new Set(abertas());
        const guardou = guardar('palco', {
            grupos: this._grupos, guardadas: [...this._guardadas], lugares: [...this._lugares],
        });
        Main.ctrlAltTabManager.removeGroup(this._faixa);
        Main.layoutManager.removeChrome(this._faixa);
        this._faixa.destroy();
        this._faixa = null;
        if (!guardou) {
            const foco = global.display.focus_window;
            [...this._guardadas].filter(j => vivas.has(j)).forEach(j => j.unminimize());
            for (const [janela, r] of this._lugares) {
                if (vivas.has(janela) && !janela.is_maximized() && !janela.fullscreen)
                    janela.move_resize_frame(true, r.x, r.y, r.width, r.height);
            }
            if (foco && vivas.has(foco))
                foco.raise();
        }
        this._grupos = [];
        this._guardadas.clear();
        this._lugares.clear();
    }

    get _escala() {
        return St.ThemeContext.get_for_stage(global.stage).scaleFactor;
    }

    _serve(janela) {
        return janela.window_type === Meta.WindowType.NORMAL && !janela.skip_taskbar && !janela.on_all_workspaces &&
            !!janela.get_compositor_private() && janela.get_monitor() === Main.layoutManager.primaryIndex &&
            janela.get_workspace() === global.workspace_manager.get_active_workspace();
    }

    // Uma ação mexe em várias janelas: arruma uma vez só, quando assentar.
    _depois() {
        this._espera ||= GLib.idle_add_once(GLib.PRIORITY_DEFAULT_IDLE, () => {
            this._espera = 0;
            this._arrumar();
        });
    }

    _arrumar() {
        const vivas = new Set(abertas());
        this._grupos = this._grupos.map(g => g.filter(j => vivas.has(j))).filter(g => g.length);
        for (const janela of [...this._guardadas].filter(j => !vivas.has(j) || !j.minimized))
            this._guardadas.delete(janela);
        for (const janela of [...this._lugares.keys()].filter(j => !vivas.has(j)))
            this._lugares.delete(janela);

        for (const janela of global.display.get_tab_list(Meta.TabList.NORMAL_ALL, null).filter(j => this._serve(j))) {
            if (this._grupos.some(g => g.includes(janela)))
                continue;
            this._lugares.set(janela, janela.get_frame_rect().copy());
            const mesmo = this._grupos.find(g => g.some(j => app(j) === app(janela) && this._serve(j)));
            if (mesmo)
                mesmo.push(janela);
            else
                this._grupos.push([janela]);
        }

        const foco = global.display.focus_window;
        const atual = this._grupos.find(g => g.includes(foco)) ??
            this._grupos.find(g => g.some(j => this._serve(j) && !j.minimized));
        if (atual) {
            this._grupos = [atual, ...this._grupos.filter(g => g !== atual)];
            // A última usada fica na frente: é ela que aparece na miniatura.
            if (atual.includes(foco))
                atual.sort((a, b) => (b === foco) - (a === foco));
            // Quem foi minimizada à mão continua só na barra.
            const voltam = atual.filter(j => this._guardadas.has(j));
            voltam.forEach(j => {
                this._guardadas.delete(j);
                j.unminimize();
            });
            if (voltam.length && atual.includes(foco))
                foco.raise();
        }
        this._mostrar(atual);
        for (const grupo of this._grupos.filter(g => g !== atual)) {
            for (const janela of grupo.filter(j => this._serve(j) && !j.minimized && !j.fullscreen && j.can_minimize())) {
                this._guardadas.add(janela);
                const botao = this._botoes.get(grupo);
                if (botao) {
                    const [x, y] = botao.get_transformed_position();
                    janela.set_icon_geometry(new Mtk.Rectangle({
                        x: Math.round(x), y: Math.round(y), width: botao.width, height: botao.height,
                    }));
                }
                janela.minimize();
            }
        }
    }

    _mostrar(atual) {
        const focado = [...this._botoes ?? []].find(([, b]) => b.has_key_focus())?.[0];
        this._faixa.destroy_all_children();
        this._botoes = new Map();
        const area = this._posicionar();
        if (!area)
            return;
        const cabem = Math.max(1, Math.floor(area.height / (ALTURA_DO_GRUPO * this._escala)));
        const lado = this._grupos.filter(g => g !== atual &&
            g.some(j => this._serve(j) && (this._guardadas.has(j) || !j.minimized))).slice(0, cabem);
        for (const grupo of lado) {
            const janelas = grupo.filter(j => this._serve(j));
            const botao = this._botao(janelas, () => this._trazer(grupo), () => this._juntar(grupo, atual));
            this._faixa.add_child(botao);
            this._botoes.set(grupo, botao);
        }
        this._faixa.visible = lado.length > 0;
        this._botoes.get(focado)?.grab_key_focus();
    }

    _botao(janelas, trazer, juntar) {
        const [janela] = janelas;
        const conteudo = new St.Widget({layout_manager: new Clutter.BinLayout()});
        conteudo.add_child(reflexo(janela, MINIATURA * this._escala));
        const icone = app(janela)?.create_icon_texture(32);
        if (icone) {
            icone.set({
                x_expand: true, y_expand: true, x_align: Clutter.ActorAlign.START, y_align: Clutter.ActorAlign.END,
            });
            conteudo.add_child(icone);
        }
        const nome = app(janela)?.get_name() ?? janela.title ?? '';
        const botao = new St.Button({
            style_class: 'beira-palco-grupo', can_focus: true, track_hover: true, child: conteudo,
            button_mask: St.ButtonMask.ONE | St.ButtonMask.THREE, y_expand: false, x_align: Clutter.ActorAlign.CENTER,
            accessible_name: janelas.length > 1 ? tr('{}, {} janelas', nome, janelas.length) : nome,
        });
        botao.connect('clicked', (_b, qual) => qual === Clutter.BUTTON_SECONDARY ? juntar() : trazer());
        botao.connect('popup-menu', juntar);
        return botao;
    }

    _trazer(grupo) {
        const agora = global.get_current_time();
        const janelas = grupo.filter(j => this._serve(j));
        for (const janela of janelas) {
            this._guardadas.delete(janela);
            janela.unminimize();
        }
        janelas[0]?.activate(agora);
    }

    // Botão direito: as janelas passam a fazer parte do grupo que está na tela.
    _juntar(grupo, atual) {
        if (atual) {
            this._grupos = this._grupos.filter(g => g !== grupo);
            atual.push(...grupo);
        }
        this._trazer(atual ?? grupo);
    }

    // Só a altura vem da área livre: a largura dela já desconta esta faixa.
    _posicionar() {
        const {primaryMonitor: m, primaryIndex} = Main.layoutManager;
        if (!m || !this._faixa)
            return null;
        const area = Main.layoutManager.getWorkAreaForMonitor(primaryIndex);
        const largura = LARGURA * this._escala;
        const esquerda = this._settings.get_string('dock-position') !== 'left';
        this._faixa.set_size(largura, area.height);
        this._faixa.set_position(esquerda ? m.x : m.x + m.width - largura, area.y);
        return area;
    }
}
