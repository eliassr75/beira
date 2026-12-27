import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import GObject from 'gi://GObject';
import Shell from 'gi://Shell';
import St from 'gi://St';

import * as Dash from 'resource:///org/gnome/shell/ui/dash.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {acaoDoClique, tamanhoDoIcone, textoDoContador} from './logica.js';

// Espaço em volta de cada ícone; acompanha o padding e a margem do CSS.
const FOLGA = 12;

const ShelfIcon = GObject.registerClass(
class ChromeosShelfIcon extends Dash.DashIcon {
    _init(app, contadores) {
        super._init(app);
        this._contadores = contadores;
        this._selo = new St.Label({
            style_class: 'chromeos-selo', x_expand: true, y_expand: true,
            x_align: Clutter.ActorAlign.END, y_align: Clutter.ActorAlign.START,
        });
        this._iconContainer.add_child(this._selo);
        contadores.connectObject('mudou', (_c, id) => {
            if (id === null || id === app.get_id())
                this._contar();
        }, this);
        this._contar();
        const tracker = Shell.WindowTracker.get_default();
        tracker.connectObject('notify::focus-app', () => this._marcarFoco(), this);
        this._marcarFoco();
    }

    _contar() {
        this._selo.text = textoDoContador(this._contadores.de(this.app.get_id()));
        this._selo.visible = this._selo.text !== '';
    }

    _marcarFoco() {
        if (Shell.WindowTracker.get_default().focus_app === this.app)
            this.add_style_class_name('focado');
        else
            this.remove_style_class_name('focado');
    }

    activate(button) {
        const estado = Clutter.get_current_event()?.get_state() ?? 0;
        const novaJanela = button === Clutter.BUTTON_MIDDLE ||
            (estado & Clutter.ModifierType.CONTROL_MASK) !== 0;
        const janelas = this.app.get_windows().filter(w => !w.skip_taskbar);
        const focada = !Main.overview.visible && janelas.some(w => w.has_focus());

        switch (novaJanela ? 'abrir' : acaoDoClique(janelas.length, focada)) {
        case 'focar':
            Main.activateWindow(janelas[0]);
            break;
        case 'minimizar':
            janelas[0].minimize();
            break;
        case 'alternar':
            Main.activateWindow(this._proxima(janelas));
            break;
        default:
            super.activate(button);
        }
    }

    // Ordem fixa (a de criação), para que cliques seguidos passem por todas.
    _proxima(janelas) {
        const ordem = janelas.toSorted((a, b) => a.get_stable_sequence() - b.get_stable_sequence());
        const atual = ordem.findIndex(w => w.has_focus());
        return ordem[(atual + 1) % ordem.length];
    }

    getDragActor() {
        return this.app.create_icon_texture(this.icon.iconSize);
    }
});

// Reaproveita a dash do GNOME: favoritos, abertos, separador, dicas e arrastar.
export const AppList = GObject.registerClass(
class ChromeosShelfApps extends Dash.Dash {
    _init(settings, previas, contadores, barra) {
        super._init();
        this._barra = barra;
        this._contadores = contadores;
        this._previas = previas;
        this.name = 'chromeosShelfApps';
        this._background.hide();
        this._showAppsIcon.hide();
        this.iconSize = settings.get_int('icon-size');

        this._settings = settings;
        this._settings.connectObject('changed::icon-size',
            () => this._adjustIconSize(), this);
        // O espaço livre muda quando a bandeja ou o status mudam de largura.
        barra.direita.connectObject('notify::width',
            () => this._queueRedisplay(), this);
        global.display.connectObject('workareas-changed',
            () => this._queueRedisplay(), this);
        this.connect('destroy', () => this._limparTemporizadores());
    }

    _limparTemporizadores() {
        for (const id of ['_showLabelTimeoutId', '_resetHoverTimeoutId']) {
            if (this[id] > 0)
                GLib.source_remove(this[id]);
            this[id] = 0;
        }
    }

    _createAppItem(app) {
        const item = new Dash.DashItemContainer();
        const icone = new ShelfIcon(app, this._contadores);
        icone.connect('menu-state-changed',
            (o, aberto) => this._itemMenuStateChanged(item, aberto));
        item.setChild(icone);
        icone.label_actor = null;
        item.setLabelText(app.get_name());
        icone.icon.setIconSize(this.iconSize);
        this._hookUpLabel(item, icone);
        return item;
    }

    // Com janelas abertas, a prévia substitui a dica com o nome.
    _syncLabel(item, icone) {
        if (!icone || !this._previas.aoPassar(icone))
            super._syncLabel(item, icone);
    }

    _larguraLivre() {
        const {esquerda, direita, monitor} = this._barra;
        const largura = monitor?.width ?? 0;
        const natural = ator => ator.get_preferred_width(-1)[1];
        // Com o centro vazio, o painel dá a cada lado no máximo metade da tela.
        if (esquerda.contains(this))
            return largura / 2 - (natural(esquerda) - natural(this));
        return largura - 2 * Math.max(natural(esquerda), natural(direita));
    }

    _adjustIconSize() {
        if (!this._settings)
            return;
        const icones = this._box.get_children()
            .filter(item => item.child?.icon && !item.animatingOut);
        const {scaleFactor} = St.ThemeContext.get_for_stage(global.stage);
        const tamanho = tamanhoDoIcone(this._settings.get_int('icon-size'),
            icones.length, this._larguraLivre() / scaleFactor, FOLGA);
        if (tamanho === this.iconSize)
            return;
        this.iconSize = tamanho;
        icones.forEach(item => item.child.icon.setIconSize(tamanho));
        if (this._separator)
            this._separator.height = tamanho;
        this.emit('icon-size-changed');
    }
});
