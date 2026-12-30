import Clutter from 'gi://Clutter';
import GObject from 'gi://GObject';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {AppList} from './apps.js';
import {AutoHide} from './autohide.js';
import {Destinos} from './destinos.js';
import {Fundo} from './fundo.js';
import {Launcher} from './launcher.js';
import {Dock, Topo} from './macos.js';
import {MenuDaBarra} from './menu.js';

// Menus com arquivos, cópias e textos da pessoa.
const PESSOAIS = ['chromeos-tote', 'chromeos-historico', 'chromeos-nota'];

// O painel do GNOME, já levado para baixo pelo Shelf.
class BarraPrincipal {
    principal = true;
    painel = Main.panel;
    caixa = Main.layoutManager.panelBox;
    esquerda = Main.panel._leftBox;
    centro = Main.panel._centerBox;
    direita = Main.panel._rightBox;

    get indice() {
        return Main.layoutManager.primaryIndex;
    }

    get monitor() {
        return Main.layoutManager.primaryMonitor;
    }

    destruir() {}
}

// Uma barra própria para outro monitor: só a hora do lado direito, porque a
// bandeja e os menus de status existem uma vez só.
class BarraExtra {
    principal = false;

    constructor(settings, indice) {
        this._settings = settings;
        this.indice = indice;
        this.monitor = Main.layoutManager.monitors[indice];

        const lado = (name, x_align) => new St.BoxLayout({name, x_expand: true, y_expand: true, x_align});
        this.esquerda = lado('panelLeft', Clutter.ActorAlign.START);
        this.centro = lado('panelCenter', Clutter.ActorAlign.CENTER);
        this.direita = lado('panelRight', Clutter.ActorAlign.END);
        // O nome e a classe trazem os mesmos estilos da barra principal.
        this.painel = new St.Widget({
            name: 'panel', style_class: 'chromeos-shelf', reactive: true, x_expand: true,
            layout_manager: new Clutter.BinLayout(),
        });
        for (const parte of [this.esquerda, this.centro, this.direita])
            this.painel.add_child(parte);
        this.caixa = new St.BoxLayout({name: 'chromeosBarraExtra'});
        this.caixa.add_child(this.painel);

        const hora = new St.Label({style_class: 'clock', y_align: Clutter.ActorAlign.CENTER});
        Main.panel.statusArea.dateMenu?._clockDisplay.bind_property(
            'text', hora, 'text', GObject.BindingFlags.SYNC_CREATE);
        this.direita.add_child(new St.Bin({
            style_class: 'panel-button clock-display chromeos-relogio', child: hora,
        }));

        settings.connectObject('changed::shelf-height', () => this._posicionar(), this);
        St.ThemeContext.get_for_stage(global.stage).connectObject('notify::scale-factor',
            () => this._posicionar(), this);
        this._posicionar();
        Main.layoutManager.addChrome(this.caixa, {affectsStruts: true, trackFullscreen: true});
    }

    _posicionar() {
        const {scaleFactor} = St.ThemeContext.get_for_stage(global.stage);
        const altura = this._settings.get_int('shelf-height') * scaleFactor;
        const {x, y, width, height} = this.monitor;
        this.painel.height = altura;
        this.caixa.width = width;
        this.caixa.set_position(x, y + height - altura);
    }

    destruir() {
        this._settings.disconnectObject(this);
        St.ThemeContext.get_for_stage(global.stage).disconnectObject(this);
        this.caixa.destroy();
    }
}

// Launcher, apps, menu, cor e ocultação automática de uma barra.
class Conteudo {
    constructor(barra, {settings, previas, contadores, abrirPreferencias, cuida, pastas, acoes}) {
        this._settings = settings;
        this.barra = barra;
        this.launcher = new Launcher(settings, {pastas, acoes});
        barra.esquerda.insert_child_at_index(this.launcher, 0);
        this.apps = new AppList(settings, previas, contadores, barra);
        settings.connectObject('changed::apps-position', () => this._posicionarApps(), this);
        this._posicionarApps();

        this.destinos = new Destinos(this.apps, barra, janela => cuida(barra, janela));
        this.destinos.enable();
        this._fundo = new Fundo(settings, barra.painel);
        this._fundo.enable();
        this._menu = new MenuDaBarra(settings, this.launcher, abrirPreferencias, barra, acoes);
        this.autohide = new AutoHide(settings, barra);
        this.autohide.segurar = () => previas.aberta;
        this.autohide.enable();
    }

    get monitor() {
        return this.barra.indice;
    }

    _posicionarApps() {
        this.apps.get_parent()?.remove_child(this.apps);
        if (!this.barra.flutuante && this._settings.get_string('apps-position') === 'left')
            this.barra.esquerda.insert_child_above(this.apps, this.launcher);
        else
            this.barra.centro.add_child(this.apps);
        this.apps._queueRedisplay();
    }

    destruir() {
        this._settings.disconnectObject(this);
        this.autohide.disable();
        this._menu.destroy();
        this.destinos.disable();
        this._fundo.disable();
        this.apps.destroy();
        this.launcher.destroy();
        this.barra.destruir();
    }
}

// A barra principal e, se a opção estiver ligada, uma em cada outro monitor.
export class Barras {
    constructor(settings, {previas, contadores, abrirPreferencias, pastas, acoes}) {
        this._settings = settings;
        this._previas = previas;
        this._acoes = acoes;
        this._pecas = {
            settings, previas, contadores, abrirPreferencias, pastas, acoes,
            cuida: (barra, janela) => this._dona(janela) === barra,
        };
        this._extras = [];
        this.principal = null;
    }

    enable() {
        this._mac = this._settings.get_string('shelf-layout') === 'macos';
        this._pecas.acoes = this._acoes.filter(a => this._mac || !a.soMac);
        this._barraPrincipal = this._mac ? new Dock(this._settings) : new BarraPrincipal();
        this.principal = new Conteudo(this._barraPrincipal, this._pecas);
        if (this._mac)
            this._topo = new Topo(this.principal, this._pecas);
        this._settings.connectObject('changed::all-monitors', () => this._refazer(),
            'changed::share-privacy', () => this._privacidade(), this);
        Main.layoutManager.connectObject('monitors-changed', () => this._refazer(), this);
        const {screenSharing, screenRecording, quickSettings} = Main.panel.statusArea;
        this._indicadores = [screenSharing, screenRecording, quickSettings?._remoteAccess?._indicator].filter(Boolean);
        for (const indicador of this._indicadores)
            indicador.connectObject('notify::visible', () => this._privacidade(), this);
        this._refazer();
    }

    _privacidade() {
        const ativo = this._mac && this._settings.get_boolean('share-privacy') && this._indicadores.some(i => i.visible);
        const bandeja = Main.messageTray;
        if (ativo && !this._bloqueouAvisos) {
            this._bloqueouAvisos = true;
            this._bloqueioPedido = bandeja._bannerBlocked;
            bandeja.bannerBlocked = true;
            // O GNOME libera os avisos ao fechar um menu do painel. Guarde o pedido
            // dele e só o atenda quando o compartilhamento terminar.
            Object.defineProperty(bandeja, 'bannerBlocked', {
                configurable: true,
                get: () => true,
                set: valor => {
                    this._bloqueioPedido = valor;
                },
            });
        } else if (!ativo && this._bloqueouAvisos) {
            this._bloqueouAvisos = false;
            delete bandeja.bannerBlocked;
            bandeja.bannerBlocked = this._bloqueioPedido;
        }
        this._travarMenus(ativo);
        this._previas.privado = ativo;
        if (ativo)
            this._previas.fechar();
        if (!this._mac)
            return;
        for (const {launcher, barra} of this.todas) {
            launcher.painel.privado = ativo;
            if (ativo) {
                launcher.painel.menu.close(false);
                barra.pilha.menu.close(false);
            }
            barra._miniaturas.visible = !ativo;
        }
    }

    // Nem o atalho do teclado abre estes menus durante o compartilhamento.
    _travarMenus(ativo) {
        for (const menu of this._travados ?? [])
            delete menu.open;
        this._travados = [];
        if (!ativo)
            return;
        const menus = PESSOAIS.map(papel => Main.panel.statusArea[papel]?.menu);
        for (const {barra} of this.todas)
            menus.push(barra.pilha.menu);
        for (const menu of menus.filter(Boolean)) {
            menu.close(false);
            menu.open = () => {};
            this._travados.push(menu);
        }
    }

    disable() {
        for (const indicador of this._indicadores)
            indicador.disconnectObject(this);
        this._indicadores = [];
        this._privacidade();
        this._settings.disconnectObject(this);
        Main.layoutManager.disconnectObject(this);
        this._previas.fechar();
        this._retirarExtras();
        this._topo?.destruir();
        this._topo = null;
        this.principal.destruir();
        this.principal = null;
    }

    get todas() {
        return [this.principal, ...this._extras];
    }

    // A barra do monitor da janela ou, se ele não tiver uma, a principal.
    _dona(janela) {
        const extra = this._extras.find(e => e.monitor === janela.get_monitor());
        return extra?.barra ?? this._barraPrincipal;
    }

    _retirarExtras() {
        this._extras.forEach(e => e.destruir());
        this._extras = [];
    }

    _refazer() {
        this._previas.fechar();
        this._retirarExtras();
        const {monitors, primaryIndex} = Main.layoutManager;
        if (this._settings.get_boolean('all-monitors') && primaryIndex >= 0) {
            this._extras = monitors.map((_m, i) => i).filter(i => i !== primaryIndex)
                .map(i => new Conteudo(this._mac ? new Dock(this._settings, i) : new BarraExtra(this._settings, i), this._pecas));
        }
        this._privacidade();
        this.principal.destinos.atualizar();
    }
}
