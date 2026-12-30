import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import GObject from 'gi://GObject';
import Shell from 'gi://Shell';
import St from 'gi://St';

import {AppMenu} from 'resource:///org/gnome/shell/ui/appMenu.js';
import * as DND from 'resource:///org/gnome/shell/ui/dnd.js';
import * as Dash from 'resource:///org/gnome/shell/ui/dash.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {tr} from './textos.js';
import {acaoDoClique, sinaisDoIcone, tamanhoDoIcone, teclasDoAtalho, textoDoContador} from './logica.js';
import {iconeEmPlaca, usaPlacas} from './placa.js';

// Espaço em volta de cada ícone; acompanha o padding e a margem do CSS.
const FOLGA = 12;

export class MenuDoApp extends AppMenu {
    _updateGpuItem() {
        // Aplicativos sem arquivo .desktop não têm dados para escolher a GPU.
        if (!this._app?.appInfo) {
            this._onGpuMenuItem.hide();
            return;
        }
        super._updateGpuItem();
    }

    _visiveis() {
        return this._app?.get_windows().filter(j => !j.skip_taskbar && !j.minimized && j.can_minimize()) ?? [];
    }

    ocultar() {
        for (const janela of this._visiveis())
            janela.minimize();
    }

    // Como no macOS: ocultar e encerrar juntos no fim, com o nome do app e o atalho à direita.
    configurarMac(settings) {
        this._openWindowsHeader.label.text = tr('Janelas abertas');
        this._newWindowItem.label.text = tr('Nova janela');
        this._ocultarItem = this.addAction('', () => this.ocultar());
        this.box.set_child_below_sibling(this._ocultarItem, this._quitItem);
        this._atalhos = [[this._ocultarItem, 'mac-hide-app'], [this._quitItem, 'mac-quit-app']].map(([item, chave]) => {
            const rotulo = new St.Label({
                style_class: 'beira-menu-atalho', x_expand: true,
                x_align: Clutter.ActorAlign.END, y_align: Clutter.ActorAlign.CENTER,
            });
            item.add_child(rotulo);
            return [rotulo, () => settings.get_strv(chave)[0]];
        });
        this._nomear();
    }

    // Antes de abrir: o GNOME decide então quais linhas divisórias sobram.
    open(animar) {
        if (this._ocultarItem) {
            this._nomear();
            for (const [rotulo, ler] of this._atalhos) {
                const tecla = ler();
                rotulo.text = tecla ? teclasDoAtalho(tecla).join('+') : '';
                rotulo.visible = !!tecla;
            }
            this._ocultarItem.visible = this._visiveis().length > 0;
            if (this._app && this._toggleFavoriteItem.visible) {
                this._toggleFavoriteItem.label.text = this._appFavorites.isFavorite(this._app.get_id())
                    ? tr('Remover da dock') : tr('Manter na dock');
            }
        }
        super.open(animar);
    }

    _nomear() {
        const nome = this._app?.get_name() ?? '';
        this._ocultarItem.label.text = tr('Ocultar {}', nome).trim();
        this._quitItem.label.text = tr('Encerrar {}', nome).trim();
    }
}

const ShelfIcon = GObject.registerClass(
class ChromeosShelfIcon extends Dash.DashIcon {
    _init(app, contadores, flutuante, settings) {
        super._init(app);
        this._flutuante = flutuante;
        this._posicao = flutuante ? settings.get_string('dock-position') : 'bottom';
        this._salto = this._posicao === 'bottom' ? 'translation_y' : 'translation_x';
        this._preferencias = settings;
        if (flutuante) {
            app.connectObject('notify::state', () => {
                if (app.state === Shell.AppState.STARTING)
                    return;
                // Antes do primeiro quadro a posição ainda é zero, mas o salto já está agendado.
                this.remove_transition(this._salto.replace('_', '-'));
                if (this[this._salto])
                    this._pousar();
            }, this);
        }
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

    // A base pode chamar antes de o construtor terminar.
    _createIcon(tamanho) {
        return this._preferencias && usaPlacas(this._preferencias)
            ? iconeEmPlaca(this.app, tamanho) : super._createIcon(tamanho);
    }

    // Ponto e contador acompanham o ícone, de 20 a 64 px.
    ajustarSinais(tamanho) {
        if (!this._flutuante)
            return;
        const {ponto, letra} = sinaisDoIcone(tamanho);
        this._dot.style = `width: ${ponto}px; height: ${ponto}px;`;
        this._selo.style = `font-size: ${letra}px; min-width: ${letra}px;`;
    }

    _destino(origem) {
        if (!this._flutuante || !origem?.pilha || !origem.arquivo?.is_native())
            return null;
        const info = this.app.app_info;
        return info?.supports_files() || info?.supports_uris() ? info : null;
    }

    handleDragOver(origem) {
        return this._destino(origem) ? DND.DragMotionResult.COPY_DROP : super.handleDragOver(origem);
    }

    acceptDrop(origem) {
        const destino = this._destino(origem);
        if (!destino)
            return false;
        const {arquivo, id, pilha} = origem;
        pilha.menu.close();
        pilha.comArquivo(arquivo, id, f => destino.launch([f], global.create_app_launch_context(0, -1)));
        return true;
    }

    popupMenu() {
        if (!this._menu) {
            const menu = new MenuDoApp(this, St.Side[this._posicao.toUpperCase()], {favoritesSection: true, showSingleWindows: true});
            this._menu = menu;
            menu.setApp(this.app);
            if (this._flutuante)
                menu.configurarMac(this._preferencias);
            menu.connect('open-state-changed', (_menu, aberto) => {
                if (!aberto)
                    this._onMenuPoppedDown();
            });
            Main.overview.connectObject('hiding', () => menu.close(), this);
            Main.uiGroup.add_child(menu.actor);
            this._menuManager.addMenu(menu);
            this.connect('destroy', () => menu.destroy());
        }
        return super.popupMenu();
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

    animateLaunch() {
        if (!this._flutuante)
            return super.animateLaunch();
        if (!St.Settings.get().enable_animations || this._preferencias.get_boolean('dock-power-save'))
            return;
        this.ease({
            [this._salto]: (this._posicao === 'left' ? 1 : -1) * Math.round(this.height * 0.55), duration: 190,
            mode: Clutter.AnimationMode.EASE_OUT_QUAD,
            onComplete: () => this._pousar(),
        });
    }

    _pousar() {
        this.ease({[this._salto]: 0, duration: 220, mode: Clutter.AnimationMode.EASE_IN_QUAD});
    }

    getDragActor() {
        return this.app.create_icon_texture(this.icon.iconSize);
    }
});

// Reaproveita a dash do GNOME: favoritos, abertos, separador, dicas e arrastar.
export const AppList = GObject.registerClass({
    Signals: {'pagina-alterada': {}},
},
class ChromeosShelfApps extends Dash.Dash {
    _init(settings, previas, contadores, barra) {
        super._init();
        this._barra = barra;
        this._vertical = !!barra.vertical;
        this._eixo = this._vertical ? 'height' : 'width';
        this._inicio = this._vertical ? 'y' : 'x';
        this._ajuste = this._vertical ? 'vadjustment' : 'hadjustment';
        if (barra.flutuante) {
            // O layout nativo permite encolher a lista a zero, mesmo com ícones visíveis.
            this._box.layout_manager = new Clutter.BoxLayout();
            this._box.clip_to_allocation = false;
            if (this._vertical) {
                this._box.layout_manager.orientation = Clutter.Orientation.VERTICAL;
                this._dashContainer.orientation = Clutter.Orientation.VERTICAL;
            }
        }
        this._contadores = contadores;
        this._previas = previas;
        this.name = 'chromeosShelfApps';
        this._background.hide();
        this._showAppsIcon.hide();
        this._chaveIcone = barra.flutuante ? 'dock-icon-size' : 'icon-size';
        this.iconSize = settings.get_int(this._chaveIcone);

        this._settings = settings;
        this._settings.connectObject('changed::' + this._chaveIcone,
            () => this._adjustIconSize(), this);
        // O espaço livre muda quando a bandeja ou o status mudam de largura.
        barra.direita.connectObject('notify::' + this._eixo,
            () => this._queueRedisplay(), this);
        global.display.connectObject('workareas-changed',
            () => this._queueRedisplay(), this);
        this.connect('destroy', () => this._limparTemporizadores());
    }

    handleDragOver(origem, ator, x, y, tempo) {
        if (this._vertical) {
            // A dash calcula a posição do favorito como uma fração da largura.
            const largura = this._box.width - (this._separator?.width ?? 0) - (this._dragPlaceholder?.width ?? 0);
            const altura = this._box.height - (this._separator?.height ?? 0) - (this._dragPlaceholder?.height ?? 0);
            x = y * largura / Math.max(1, altura);
        }
        return super.handleDragOver(origem, ator, x, y, tempo);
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
        const icone = new ShelfIcon(app, this._contadores, this._barra.flutuante, this._settings);
        icone.connect('menu-state-changed',
            (o, aberto) => this._itemMenuStateChanged(item, aberto));
        item.setChild(icone);
        icone.label_actor = null;
        item.setLabelText(app.get_name());
        if (this._barra.flutuante) {
            icone.connect('key-focus-in', () => {
                if (!this._rolagem)
                    return;
                const a = this._rolagem[this._ajuste];
                if (item[this._inicio] < a.value)
                    a.value = item[this._inicio];
                else if (item[this._inicio] + item[this._eixo] > a.value + a.page_size)
                    a.value = item[this._inicio] + item[this._eixo] - a.page_size;
            });
            item.label.connect(this._vertical ? 'notify::allocation' : 'notify::visible', () => {
                if (!item.label.visible)
                    return;
                if (this._vertical) {
                    const {caixa, posicao} = this._barra;
                    const [px, py] = icone.get_transformed_position();
                    const [largura, altura] = icone.get_transformed_size();
                    const x = posicao === 'left' ? Math.max(caixa.x + caixa.width, px + largura)
                        : Math.min(caixa.x, px) - item.label.width;
                    item.label.translation_x = x - item.label.x;
                    item.label.translation_y = py + (altura - item.label.height) / 2 - item.label.y;
                } else {
                    item.label.translation_x = icone.translation_x;
                    item.label.translation_y = -Math.ceil(icone.height * 0.5);
                }
            });
        }
        icone.icon.setIconSize(this.iconSize);
        icone.ajustarSinais(this.iconSize);
        this._hookUpLabel(item, icone);
        return item;
    }

    // Com janelas abertas, a prévia substitui a dica com o nome.
    _syncLabel(item, icone) {
        if (!icone || !this._previas.aoPassar(icone))
            super._syncLabel(item, icone);
    }

    _paginar(largura, quantidade, escala) {
        const passo = this.iconSize + FOLGA;
        if (quantidade * passo <= largura) {
            if (this._rolagem) {
                this._box.remove_style_class_name('beira-paginada');
                this._rolagem.child.remove_child(this._box);
                this._rolagem.destroy();
                this._anterior.destroy();
                this._proximaPagina.destroy();
                this._rolagem = null;
                this._dashContainer.insert_child_at_index(this._box, 0);
            }
            return;
        }
        if (!this._rolagem) {
            this._barra._onda(null);
            this._dashContainer.remove_child(this._box);
            this._box.add_style_class_name('beira-paginada');
            const linha = new St.BoxLayout({orientation: this._dashContainer.orientation});
            linha.add_child(this._box);
            this._rolagem = new St.ScrollView({
                child: linha,
                hscrollbar_policy: this._vertical ? St.PolicyType.NEVER : St.PolicyType.EXTERNAL,
                vscrollbar_policy: this._vertical ? St.PolicyType.EXTERNAL : St.PolicyType.NEVER,
                y_expand: true,
            });
            const ajuste = this._rolagem[this._ajuste];
            const seta = (delta, nome, icone) => {
                const botao = new St.Button({
                    accessible_name: nome, can_focus: true, style_class: 'beira-pasta',
                    child: new St.Icon({icon_name: icone, icon_size: 16}),
                });
                botao.connect('clicked', () => {
                    ajuste.value += delta * ajuste.page_size;
                });
                return botao;
            };
            this._anterior = seta(-1, tr('Apps anteriores'), this._vertical ? 'go-up-symbolic' : 'go-previous-symbolic');
            this._proximaPagina = seta(1, tr('Próximos apps'), this._vertical ? 'go-down-symbolic' : 'go-next-symbolic');
            const atualizar = () => {
                this._anterior.reactive = ajuste.value > 0;
                this._proximaPagina.reactive = ajuste.value + ajuste.page_size < ajuste.upper;
                for (const botao of [this._anterior, this._proximaPagina]) {
                    botao.can_focus = botao.reactive;
                    botao.opacity = botao.reactive ? 255 : 85;
                }
                this.emit('pagina-alterada');
            };
            ajuste.connect('notify::value', atualizar);
            ajuste.connect('notify::page-size', atualizar);
            ajuste.connect('notify::upper', atualizar);
            this._dashContainer.add_child(this._anterior);
            this._dashContainer.add_child(this._rolagem);
            this._dashContainer.add_child(this._proximaPagina);
        }
        const medir = b => this._vertical ? b.get_preferred_height(-1)[1] : b.get_preferred_width(-1)[1];
        const setas = medir(this._anterior) + medir(this._proximaPagina);
        this._rolagem[this._eixo] = Math.max(1, Math.floor((largura - setas / escala) / passo)) * passo * escala;
    }

    destinoDoIcone(item) {
        if (this._rolagem) {
            const a = this._rolagem[this._ajuste];
            if (item[this._inicio] + item[this._eixo] / 2 < a.value)
                return this._anterior.child;
            if (item[this._inicio] + item[this._eixo] / 2 > a.value + a.page_size)
                return this._proximaPagina.child;
        }
        return item.child.icon?.icon;
    }

    _larguraLivre() {
        const {esquerda, direita, monitor} = this._barra;
        if (this._vertical) {
            const altura = a => a.get_preferred_height(-1)[1];
            return this._barra.caixa.height - altura(esquerda) - altura(direita) -
                48 * St.ThemeContext.get_for_stage(global.stage).scaleFactor;
        }
        const largura = monitor?.width ?? 0;
        const natural = ator => ator.get_preferred_width(-1)[1];
        if (this._barra.flutuante)
            return largura - natural(esquerda) - natural(direita) - 48 * St.ThemeContext.get_for_stage(global.stage).scaleFactor;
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
        const livre = this._larguraLivre() / scaleFactor;
        const preferido = this._settings.get_int(this._chaveIcone);
        const minimo = this._barra.flutuante ? Math.min(32, preferido) : 0;
        const tamanho = Math.max(minimo, tamanhoDoIcone(preferido, icones.length, livre, FOLGA));
        const mudou = tamanho !== this.iconSize;
        this.iconSize = tamanho;
        if (this._barra.flutuante)
            this._paginar(livre, icones.length, scaleFactor);
        if (this._vertical && this._separator)
            this._separator.set_size(Math.round(tamanho * scaleFactor), 1);
        if (!mudou)
            return;
        icones.forEach(item => {
            item.child.icon.setIconSize(tamanho);
            item.child.ajustarSinais(tamanho);
        });
        if (!this._vertical && this._separator)
            this._separator.height = tamanho;
        this.emit('icon-size-changed');
    }
});
