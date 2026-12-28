import Clutter from 'gi://Clutter';
import Meta from 'gi://Meta';
import St from 'gi://St';

import {InjectionManager} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Layout from 'resource:///org/gnome/shell/ui/layout.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as Panel from 'resource:///org/gnome/shell/ui/panel.js';

const CLASSE = 'chromeos-shelf';
// A mesma folga da folha de estilo.
const FOLGA = 7;

// Leva o painel original para a base da tela e reorganiza seus itens.
export class Shelf {
    constructor(settings) {
        this._settings = settings;
        this._injections = new InjectionManager();
        this._apertados = new Set();
    }

    enable() {
        const shelf = this;

        // O Shell recoloca o painel no topo a cada mudança de monitor.
        this._injections.overrideMethod(Layout.LayoutManager.prototype, '_updateBoxes',
            original => function (...args) {
                original.call(this, ...args);
                shelf._posicionar();
            });
        this._injections.overrideMethod(Layout.LayoutManager.prototype, '_updatePanelBarrier',
            () => function () {
                this._destroyPanelBarrier();
                const m = this.primaryMonitor;
                // O canto da tela escolhido pela pessoa já tem a sua, no mesmo lugar.
                if (!m || !this.panelBox.height || shelf._settings.get_enum('corner-bottom-right'))
                    return;
                this._rightPanelBarrier = new Meta.Barrier({
                    backend: global.backend,
                    x1: m.x + m.width, y1: m.y + m.height - this.panelBox.height,
                    x2: m.x + m.width, y2: m.y + m.height,
                    directions: Meta.BarrierDirection.NEGATIVE_X,
                });
            });
        // ...e refaz a ordem dos itens a cada mudança de sessão.
        this._injections.overrideMethod(Panel.Panel.prototype, '_updatePanel',
            original => function (...args) {
                original.call(this, ...args);
                shelf._organizar();
            });
        this._injections.overrideMethod(Panel.Panel.prototype, '_onMenuSet',
            original => function (indicator) {
                original.call(this, indicator);
                shelf._virarMenu(indicator, St.Side.BOTTOM);
            });

        Main.panel.add_style_class_name(CLASSE);
        // Arrastar a janela maximizada pelo painel só faz sentido no topo.
        Main.panel._clickGesture.enabled = false;
        for (const indicator of this._indicadores()) {
            this._virarMenu(indicator, St.Side.BOTTOM);
            indicator.connectObject('menu-set',
                () => this._virarMenu(indicator, St.Side.BOTTOM), this);
        }
        this._settings.connectObject('changed::shelf-height',
            () => this._posicionar(), this);
        St.ThemeContext.get_for_stage(global.stage).connectObject('notify::scale-factor',
            () => this._posicionar(), this);

        const direita = Main.panel._rightBox;
        direita.connectObject('child-added', (_d, caixa) => this._apertar(caixa.child), this);
        direita.get_children().forEach(caixa => this._apertar(caixa.child));

        this._organizar();
        this._posicionar();
    }

    // A bandeja do Ubuntu fixa a folga no próprio ícone, e isso ganha da folha
    // de estilo: sem ajuste, os apps ficariam mais espaçados que o resto.
    _apertar(botao) {
        if (!botao || this._apertados.has(botao))
            return;
        const ajustar = () => {
            if (!botao.style?.includes('-natural-hpadding'))
                return;
            botao._natHPadding = FOLGA * St.ThemeContext.get_for_stage(global.stage).scaleFactor;
            botao.queue_relayout();
        };
        this._apertados.add(botao);
        botao.connectObject('style-changed', ajustar,
            'destroy', () => this._apertados.delete(botao), this._apertados);
        ajustar();
    }

    _soltarFolgas() {
        Main.panel._rightBox.disconnectObject(this);
        for (const botao of this._apertados) {
            botao.disconnectObject(this._apertados);
            if (botao.style?.includes('-natural-hpadding')) {
                botao._natHPadding = botao.get_theme_node().get_length('-natural-hpadding');
                botao.queue_relayout();
            }
        }
        this._apertados.clear();
    }

    disable() {
        this._injections.clear();
        this._soltarFolgas();
        this._settings.disconnectObject(this);
        St.ThemeContext.get_for_stage(global.stage).disconnectObject(this);
        for (const indicator of this._indicadores()) {
            indicator.disconnectObject(this);
            this._virarMenu(indicator, St.Side.TOP);
        }

        const {activities, dateMenu, quickSettings} = Main.panel.statusArea;
        quickSettings?.remove_style_class_name('chromeos-pilula');
        const {panel} = Main.sessionMode;
        activities?.container.set({visible: panel.left.includes('activities')});
        if (dateMenu && panel.center.includes('dateMenu')) {
            this._mover(dateMenu.container, Main.panel._centerBox, 0);
            Main.messageTray.bannerAlignment = Clutter.ActorAlign.CENTER;
        }

        Main.panel._clickGesture.enabled = true;
        Main.panel.remove_style_class_name(CLASSE);
        Main.panel.height = -1;
        Main.layoutManager._updateBoxes();
    }

    _indicadores() {
        return Object.values(Main.panel.statusArea).filter(i => i);
    }

    _virarMenu(indicator, lado) {
        indicator.menu?._boxPointer?.updateArrowSide(lado);
    }

    _posicionar() {
        const m = Main.layoutManager.primaryMonitor;
        if (!m)
            return;
        const {scaleFactor} = St.ThemeContext.get_for_stage(global.stage);
        const altura = this._settings.get_int('shelf-height') * scaleFactor;
        Main.panel.height = altura;
        Main.layoutManager.panelBox.set_position(m.x, m.y + m.height - altura);
    }

    organizar() {
        this._organizar();
    }

    _organizar() {
        const {activities, dateMenu, quickSettings} = Main.panel.statusArea;
        activities?.container.hide();
        if (!dateMenu || !quickSettings)
            return;
        const direita = Main.panel._rightBox;
        dateMenu.container.get_parent()?.remove_child(dateMenu.container);
        direita.insert_child_below(dateMenu.container, quickSettings.container);
        for (const papel of ['chromeos-celular', 'chromeos-foco', 'chromeos-recursos', 'chromeos-nota', 'chromeos-historico', 'chromeos-programas', 'chromeos-tote']) {
            const botao = Main.panel.statusArea[papel];
            if (!botao)
                continue;
            botao.container.get_parent()?.remove_child(botao.container);
            direita.insert_child_below(botao.container, dateMenu.container);
        }
        const mesas = Main.panel.statusArea['chromeos-mesas'];
        if (mesas) {
            mesas.container.get_parent()?.remove_child(mesas.container);
            // Logo depois do launcher, que é sempre o primeiro.
            Main.panel._leftBox.insert_child_at_index(mesas.container, 1);
        }
        quickSettings.add_style_class_name('chromeos-pilula');
        Main.messageTray.bannerAlignment = Clutter.ActorAlign.END;
    }

    _mover(ator, destino, indice) {
        ator.get_parent()?.remove_child(ator);
        destino.insert_child_at_index(ator, indice);
    }
}
