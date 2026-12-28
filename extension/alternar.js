import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GObject from 'gi://GObject';
import Meta from 'gi://Meta';
import Pango from 'gi://Pango';
import Shell from 'gi://Shell';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import {SwitcherPopup} from 'resource:///org/gnome/shell/ui/switcherPopup.js';

import {emLinhas, gradeDeJanelas} from './logica.js';
import {reflexo} from './miniatura.js';

const ATALHOS = ['switch-windows', 'switch-windows-backward'];
const ICONE = 20;
// Margens do cartão e altura do título, iguais às do CSS.
const BORDA = 16;
const TITULO = 28;
const ESPACO = 4;

function janelasAbertas() {
    const ajustes = new Gio.Settings({schema_id: 'org.gnome.shell.window-switcher'});
    const mesa = ajustes.get_boolean('current-workspace-only')
        ? global.workspace_manager.get_active_workspace() : null;
    // Um diálogo preso à janela conta como a própria janela.
    return global.display.get_tab_list(Meta.TabList.NORMAL_ALL, mesa)
        .map(j => j.is_attached_dialog() ? j.get_transient_for() : j)
        .filter((j, i, todas) => !j.skip_taskbar && j.get_compositor_private() && todas.indexOf(j) === i);
}

const Janelas = GObject.registerClass({
    Signals: {
        'item-activated': {param_types: [GObject.TYPE_INT]},
        'item-entered': {param_types: [GObject.TYPE_INT]},
        'item-removed': {param_types: [GObject.TYPE_INT]},
    },
}, class ChromeosJanelas extends St.BoxLayout {
    _init(janelas) {
        super._init({
            style_class: 'chromeos-alternar', orientation: Clutter.Orientation.VERTICAL, reactive: true,
        });
        const {scaleFactor} = St.ThemeContext.get_for_stage(global.stage);
        const {width, height} = Main.layoutManager.primaryMonitor;
        const {colunas, largura} = gradeDeJanelas(janelas.length,
            width / scaleFactor * 0.9, height / scaleFactor * 0.8, {borda: BORDA, titulo: TITULO, espaco: ESPACO});
        this.colunas = colunas;
        this._destacado = null;
        this.cartoes = janelas.map(janela => this._cartao(janela, largura * scaleFactor));
        this._arrumar();
        this.connect('destroy', () => this.cartoes.forEach(c => c.window.disconnectObject(this)));
    }

    _arrumar() {
        this.cartoes.forEach(c => c.get_parent()?.remove_child(c));
        this.destroy_all_children();
        for (const linha of emLinhas(this.cartoes, this.colunas)) {
            const caixa = new St.BoxLayout({
                style_class: 'chromeos-alternar-linha', x_align: Clutter.ActorAlign.CENTER,
            });
            linha.forEach(c => caixa.add_child(c));
            this.add_child(caixa);
        }
    }

    _cartao(janela, largura) {
        const cartao = new St.Button({style_class: 'chromeos-previa', reactive: true});
        const titulo = new St.Label({
            text: janela.title ?? '', x_expand: true, y_align: Clutter.ActorAlign.CENTER,
        });
        titulo.clutter_text.ellipsize = Pango.EllipsizeMode.END;
        const topo = new St.BoxLayout({style_class: 'chromeos-alternar-topo', width: largura});
        const app = Shell.WindowTracker.get_default().get_window_app(janela);
        topo.add_child(app?.create_icon_texture(ICONE) ??
            new St.Icon({icon_name: 'application-x-executable', icon_size: ICONE}));
        topo.add_child(titulo);
        const conteudo = new St.BoxLayout({orientation: Clutter.Orientation.VERTICAL});
        conteudo.add_child(topo);
        conteudo.add_child(reflexo(janela, largura));
        cartao.set({child: conteudo, label_actor: titulo});
        cartao.window = janela;
        cartao.connect('clicked', () => this.emit('item-activated', this.cartoes.indexOf(cartao)));
        cartao.connect('motion-event', () => {
            if (cartao !== this._destacado)
                this.emit('item-entered', this.cartoes.indexOf(cartao));
            return Clutter.EVENT_PROPAGATE;
        });
        janela.connectObject(
            'notify::title', () => (titulo.text = janela.title ?? ''),
            'unmanaged', () => this._retirar(cartao), this);
        return cartao;
    }

    _retirar(cartao) {
        const i = this.cartoes.indexOf(cartao);
        if (i < 0)
            return;
        cartao.window.disconnectObject(this);
        this.cartoes.splice(i, 1);
        if (cartao === this._destacado)
            this._destacado = null;
        cartao.destroy();
        this._arrumar();
        this.emit('item-removed', i);
    }

    highlight(i) {
        this._destacado?.remove_style_pseudo_class('selected');
        this._destacado = this.cartoes[i] ?? null;
        this._destacado?.add_style_pseudo_class('selected');
    }
});

const Alternador = GObject.registerClass(
class ChromeosAlternador extends SwitcherPopup {
    _init() {
        super._init();
        this._switcherList = new Janelas(janelasAbertas());
        this._items = this._switcherList.cartoes;
    }

    _keyPressHandler(tecla, acao) {
        const {colunas} = this._switcherList;
        const mover = passo => {
            const alvo = this._selectedIndex + passo;
            if (alvo >= 0 && alvo < this._items.length)
                this._select(alvo);
        };
        if (acao === Meta.KeyBindingAction.SWITCH_WINDOWS || tecla === Clutter.KEY_Right)
            this._select(this._next());
        else if (acao === Meta.KeyBindingAction.SWITCH_WINDOWS_BACKWARD || tecla === Clutter.KEY_Left)
            this._select(this._previous());
        else if (tecla === Clutter.KEY_Down)
            mover(colunas);
        else if (tecla === Clutter.KEY_Up)
            mover(-colunas);
        else if ([Clutter.KEY_w, Clutter.KEY_W, Clutter.KEY_F4, Clutter.KEY_Delete].includes(tecla))
            this._items[this._selectedIndex]?.window.delete(global.get_current_time());
        else
            return Clutter.EVENT_PROPAGATE;
        return Clutter.EVENT_STOP;
    }

    _finish(quando) {
        const escolhido = this._items[this._selectedIndex];
        if (escolhido)
            Main.activateWindow(escolhido.window);
        super._finish(quando);
    }
});

// Alt+Tab com as janelas em miniatura, no visual da barra.
export class Alternar {
    constructor(settings) {
        this._settings = settings;
    }

    enable() {
        this._settings.connectObject('changed::window-switcher', () => this._aplicar(), this);
        this._aplicar();
    }

    disable() {
        this._settings.disconnectObject(this);
        this._aberto?.destroy();
        this._ligar(Main.wm._startSwitcher.bind(Main.wm));
    }

    _aplicar() {
        this._ligar(this._settings.get_boolean('window-switcher')
            ? (_tela, _janela, _evento, atalho) => this._abrir(atalho)
            : Main.wm._startSwitcher.bind(Main.wm));
    }

    _ligar(acao) {
        ATALHOS.forEach(a => Main.wm.setCustomKeybindingHandler(a, Shell.ActionMode.NORMAL, acao));
    }

    _abrir(atalho) {
        Main.wm._workspaceSwitcherPopup?.destroy();
        const alternador = new Alternador();
        this._aberto = alternador;
        alternador.connect('destroy', () => {
            if (this._aberto === alternador)
                this._aberto = null;
        });
        if (!alternador.show(atalho.is_reversed(), atalho.get_name(), atalho.get_mask()))
            alternador.destroy();
    }
}
