import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import Meta from 'gi://Meta';
import Mtk from 'gi://Mtk';
import Pango from 'gi://Pango';
import Shell from 'gi://Shell';
import St from 'gi://St';

import {InjectionManager} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';
import {WindowMenu} from 'resource:///org/gnome/shell/ui/windowMenu.js';
import {TilePreview} from 'resource:///org/gnome/shell/ui/windowManager.js';

import {guardar, retomar} from './bloqueio.js';
import {celulaLivre, emLinhas, formatos, retanguloDaCelula} from './logica.js';
import {reflexo} from './miniatura.js';
import {tr} from './textos.js';

const ATALHO = 'snap-shortcut';
const NOME = 'chromeosEncaixes';
// O próprio topo da tela continua maximizando: o painel começa mais abaixo.
const DISTANCIA_DO_TOPO = 24;
const ZONA = 48;
const FOLGA = 48;
const INTERVALO = 30;
const ESPERA_ASSENTAR = 300;
const FORMATO = {largura: 84, altura: 54, vao: 3};
const CARTAO = {largura: 200, borda: 16, altura: 190, vao: 12};
const MAXIMO_SUGESTOES = 6;
const FLUTUANTE = {largura: 0.32, altura: 0.45, margem: 16};
// O assistente do Ubuntu e o original, de onde ele vem.
const ASSISTENTES = ['tiling-assistant@ubuntu.com', 'tiling-assistant@leleat-on-github'];
const UNCONSTRAINED = 1024;

const escala = () => St.ThemeContext.get_for_stage(global.stage).scaleFactor;
const existe = janela => !!janela.get_compositor_private();
const contem = (r, x, y) => x >= r.x && x < r.x + r.width && y >= r.y && y < r.y + r.height;
const areaDoMonitor = indice => Main.layoutManager.getWorkAreaForMonitor(indice);

function encaixavel(janela) {
    return !!janela && !janela.skip_taskbar && !janela.fullscreen && existe(janela) &&
        (janela.allows_move() && janela.allows_resize() || janela.is_maximized());
}

function moldura(ator) {
    const [x, y] = ator.get_transformed_position();
    return {x, y, width: ator.width, height: ator.height};
}

function assistente() {
    return ASSISTENTES.map(uuid => Main.extensionManager.lookup(uuid)?.stateObj)
        .find(ext => ext?._twm);
}

// Cobre a tela para receber mouse e teclado; fora do conteúdo, fecha.
class Camada {
    constructor(aoFechar) {
        this.ator = new St.Widget({name: NOME, reactive: true});
        this.ator.add_constraint(new Clutter.BindConstraint({
            source: global.stage, coordinate: Clutter.BindCoordinate.ALL,
        }));
        this.ator.connect('button-press-event', () => {
            aoFechar();
            return Clutter.EVENT_STOP;
        });
        this.ator.connect('touch-event', () => {
            aoFechar();
            return Clutter.EVENT_STOP;
        });
        this.ator.connect('key-press-event', (_a, evento) => this._aoTeclar(evento, aoFechar));
        Main.uiGroup.add_child(this.ator);
    }

    prender() {
        this._grab = Main.pushModal(this.ator, {actionMode: Shell.ActionMode.POPUP});
    }

    destruir() {
        if (this._grab)
            Main.popModal(this._grab);
        this._grab = null;
        this.ator.destroy();
    }

    _aoTeclar(evento, aoFechar) {
        const direcao = {
            [Clutter.KEY_Left]: St.DirectionType.LEFT,
            [Clutter.KEY_Right]: St.DirectionType.RIGHT,
            [Clutter.KEY_Up]: St.DirectionType.UP,
            [Clutter.KEY_Down]: St.DirectionType.DOWN,
            [Clutter.KEY_Tab]: St.DirectionType.TAB_FORWARD,
            [Clutter.KEY_ISO_Left_Tab]: St.DirectionType.TAB_BACKWARD,
        }[evento.get_key_symbol()];
        if (direcao !== undefined)
            this.ator.navigate_focus(global.stage.get_key_focus(), direcao, true);
        else if (evento.get_key_symbol() === Clutter.KEY_Escape)
            aoFechar();
        else
            return Clutter.EVENT_PROPAGATE;
        return Clutter.EVENT_STOP;
    }
}

// Os formatos desenhados em miniatura, no topo do monitor.
class Painel {
    constructor(monitor, pai, aoEscolher) {
        this.monitor = monitor;
        const area = areaDoMonitor(monitor);
        const e = escala();
        this.ator = new St.BoxLayout({name: NOME, style_class: 'chromeos-encaixes', reactive: true});
        this.celulas = [];
        for (const formato of formatos(area.height > area.width)) {
            const caixa = this._caixa(e);
            formato.forEach((celula, indice) => {
                const parte = retanguloDaCelula(celula.parte,
                    {x: 0, y: 0, width: caixa.width, height: caixa.height});
                const vao = FORMATO.vao * e;
                const ator = new St.Button({
                    style_class: 'chromeos-celula', can_focus: true, track_hover: true,
                    accessible_name: celula.nome,
                    x: parte.x + vao / 2, y: parte.y + vao / 2,
                    width: parte.width - vao, height: parte.height - vao,
                });
                caixa.add_child(ator);
                this.celulas.push({ator, formato, indice});
            });
        }
        this.celulas.push({ator: this._flutuante(e), flutuante: true});
        for (const celula of this.celulas)
            celula.ator.connect('clicked', () => aoEscolher?.(celula));
        pai.add_child(this.ator);

        const [, , largura] = this.ator.get_preferred_size();
        this.ator.set_position(Math.round(area.x + (area.width - largura) / 2),
            area.y + DISTANCIA_DO_TOPO * e);
        this.ator.opacity = 0;
        this.ator.ease({opacity: 255, duration: 120, mode: Clutter.AnimationMode.EASE_OUT_QUAD});
    }

    _caixa(e) {
        const caixa = new St.Widget({width: FORMATO.largura * e, height: FORMATO.altura * e});
        this.ator.add_child(caixa);
        return caixa;
    }

    _flutuante(e) {
        const caixa = this._caixa(e);
        const ator = new St.Button({
            style_class: 'chromeos-celula flutuante', can_focus: true, track_hover: true,
            accessible_name: tr('Janela flutuante'), width: caixa.width, height: caixa.height,
            child: new St.Widget({
                style_class: 'chromeos-celula-janela',
                width: 30 * e, height: 20 * e, x_expand: true, y_expand: true,
                x_align: Clutter.ActorAlign.END, y_align: Clutter.ActorAlign.END,
            }),
        });
        caixa.add_child(ator);
        return ator;
    }

    destacar(x, y) {
        const alvo = this.celulas.find(c => contem(moldura(c.ator), x, y)) ?? null;
        for (const celula of this.celulas) {
            if (celula === alvo)
                celula.ator.add_style_class_name('alvo');
            else
                celula.ator.remove_style_class_name('alvo');
        }
        return alvo;
    }

    // Um pouco de folga em volta, para o painel não piscar.
    perto(x, y) {
        const m = moldura(this.ator);
        const folga = FOLGA * escala();
        return x >= m.x - folga && x < m.x + m.width + folga && y < m.y + m.height + folga;
    }

    destruir() {
        this.ator.destroy();
    }
}

// Mostra, no espaço que sobrou, as outras janelas que podem ocupá-lo.
class Sugestao {
    constructor(retangulo, janelas, {aoEscolher, aoFechar}) {
        const e = escala();
        this._aoFechar = aoFechar;
        this._camada = new Camada(aoFechar);
        this.area = new St.Widget({
            style_class: 'chromeos-sugestao', layout_manager: new Clutter.BinLayout(),
            x: retangulo.x, y: retangulo.y, width: retangulo.width, height: retangulo.height,
        });
        const conteudo = new St.BoxLayout({
            style_class: 'chromeos-sugestao-conteudo', orientation: Clutter.Orientation.VERTICAL,
            x_expand: true, y_expand: true,
            x_align: Clutter.ActorAlign.CENTER, y_align: Clutter.ActorAlign.CENTER,
        });
        conteudo.add_child(new St.Label({
            style_class: 'chromeos-sugestao-titulo', text: tr('Completar com'),
            x_align: Clutter.ActorAlign.CENTER,
        }));

        const cabem = (total, cada) => Math.max(1, Math.floor(total / e / (cada + CARTAO.vao)));
        const colunas = Math.min(3, cabem(retangulo.width, CARTAO.largura + CARTAO.borda));
        const linhas = cabem(retangulo.height - 80 * e, CARTAO.altura);
        const mostradas = janelas.slice(0, Math.min(MAXIMO_SUGESTOES, colunas * linhas));
        this.cartoes = mostradas.map(janela => this._cartao(janela, CARTAO.largura * e, aoEscolher));
        for (const linha of emLinhas(this.cartoes, colunas)) {
            const caixa = new St.BoxLayout({x_align: Clutter.ActorAlign.CENTER});
            linha.forEach(cartao => caixa.add_child(cartao));
            conteudo.add_child(caixa);
        }
        this.area.add_child(conteudo);
        this._camada.ator.add_child(this.area);
        this._camada.prender();
        this.cartoes[0].grab_key_focus();
        this.area.opacity = 0;
        this.area.ease({opacity: 255, duration: 150, mode: Clutter.AnimationMode.EASE_OUT_QUAD});
    }

    _cartao(janela, largura, aoEscolher) {
        const conteudo = new St.BoxLayout({orientation: Clutter.Orientation.VERTICAL});
        const topo = new St.BoxLayout({style_class: 'chromeos-previa-topo', width: largura});
        const app = Shell.WindowTracker.get_default().get_window_app(janela);
        if (app)
            topo.add_child(app.create_icon_texture(18));
        const titulo = new St.Label({
            text: janela.title ?? '', x_expand: true, y_align: Clutter.ActorAlign.CENTER,
        });
        titulo.clutter_text.ellipsize = Pango.EllipsizeMode.END;
        topo.add_child(titulo);
        conteudo.add_child(topo);
        conteudo.add_child(reflexo(janela, largura));
        const cartao = new St.Button({
            style_class: 'chromeos-previa', can_focus: true, track_hover: true,
            child: conteudo, label_actor: titulo,
        });
        cartao._janela = janela;
        cartao.connect('clicked', () => aoEscolher(janela));
        janela.connectObject('unmanaging', () => this._retirar(cartao), cartao);
        return cartao;
    }

    _retirar(cartao) {
        this.cartoes = this.cartoes.filter(c => c !== cartao);
        cartao.destroy();
        if (this.cartoes.length)
            this.cartoes[0].grab_key_focus();
        else
            this._aoFechar();
    }

    destruir() {
        this._camada.destruir();
    }
}

// Encaixa janelas em partes da tela: arrastando até perto do topo ou por atalho.
export class Encaixes {
    constructor(settings) {
        this._settings = settings;
        this._ligado = false;
        this._painel = null;
        this._camada = null;
        this._sugestao = null;
        this._arraste = null;
        this._seguirId = 0;
        this._depoisId = 0;
        // Janelas encaixadas pela própria barra: {antes, agora}.
        this._encaixadas = new Map();
        // Janelas flutuantes e o lugar onde estavam.
        this._flutuantes = new Map();
    }

    enable() {
        this._settings.connectObject('changed::snap-layouts', () => this._aplicar(), this);
        this._aplicar();
    }

    disable() {
        this._settings.disconnectObject(this);
        this._desligar();
    }

    _aplicar() {
        if (this._settings.get_boolean('snap-layouts'))
            this._ligar();
        else
            this._desligar();
    }

    _ligar() {
        if (this._ligado)
            return;
        this._ligado = true;
        this._previa = new TilePreview();
        global.display.connectObject(
            'grab-op-begin', (_d, janela, op) => this._aoPegar(janela, op),
            'grab-op-end', () => this._aoSoltar(), this);
        Main.layoutManager.connectObject('monitors-changed', () => this._fecharTudo(), this);
        const [encaixadas, flutuantes] = retomar('encaixes') ?? [[], []];
        // Durante o bloqueio, alguma pode ter sido fechada.
        const abertas = new Set(global.display.list_all_windows());
        for (const [mapa, itens] of [[this._encaixadas, encaixadas], [this._flutuantes, flutuantes]]) {
            for (const [janela, dados] of itens.filter(([j]) => abertas.has(j)))
                this._lembrar(mapa, janela, dados);
        }
        Main.wm.addKeybinding(ATALHO, this._settings, Meta.KeyBindingFlags.IGNORE_AUTOREPEAT,
            Shell.ActionMode.NORMAL, () => this._aoAtalho());
        const encaixes = this;
        this._menus = new InjectionManager();
        this._menus.overrideMethod(WindowMenu.prototype, '_buildMenu', original => function (janela) {
            original.call(this, janela);
            encaixes._porNoMenu(this, janela);
        });
    }

    // Botão direito na barra de título, inclusive sobre os botões da janela.
    _porNoMenu(menu, janela) {
        if (!encaixavel(janela))
            return;
        const monitor = janela.get_monitor();
        const area = areaDoMonitor(monitor);
        const todos = formatos(area.height > area.width);
        const lista = new PopupMenu.PopupSubMenuMenuItem(tr('Encaixar'));
        for (const formato of [todos[0], todos.at(-1)]) {
            formato.forEach((celula, indice) =>
                lista.menu.addAction(celula.nome, () => this._escolher(janela, {formato, indice}, monitor)));
        }
        const antes = this._encaixadas.get(janela)?.antes;
        if (antes || janela.isTiled) {
            lista.menu.addAction(tr('Voltar ao tamanho de antes'), () => {
                this._encaixadas.delete(janela);
                if (antes)
                    janela.move_resize_frame(true, antes.x, antes.y, antes.width, antes.height);
                else
                    assistente()?._twm.untile(janela);
            });
        }
        menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
        menu.addMenuItem(lista);
    }

    _desligar() {
        if (!this._ligado)
            return;
        this._ligado = false;
        Main.wm.removeKeybinding(ATALHO);
        this._menus.clear();
        this._menus = null;
        global.display.disconnectObject(this);
        Main.layoutManager.disconnectObject(this);
        this._fecharTudo();
        this._previa.destroy();
        this._previa = null;
        // No bloqueio, as janelas ficam como estão.
        if (!guardar('encaixes', [[...this._encaixadas], [...this._flutuantes]])) {
            for (const janela of this._flutuantes.keys())
                janela.unmake_above();
        }
        for (const janela of [...this._flutuantes.keys(), ...this._encaixadas.keys()])
            janela.disconnectObject(this);
        this._flutuantes.clear();
        this._encaixadas.clear();
    }

    _fecharTudo() {
        this._pararDeSeguir();
        this._arraste = null;
        if (this._depoisId)
            GLib.source_remove(this._depoisId);
        this._depoisId = 0;
        this._fecharPainel();
        this._fecharSugestao();
    }

    _depois(tempo, acao) {
        if (this._depoisId)
            GLib.source_remove(this._depoisId);
        this._depoisId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, tempo, () => {
            this._depoisId = 0;
            acao();
            return GLib.SOURCE_REMOVE;
        });
    }

    // Arrastar

    _aoPegar(janela, op) {
        if ((op & ~UNCONSTRAINED) !== Meta.GrabOp.MOVING || !encaixavel(janela))
            return;
        this._fecharTudo();
        const [x, y] = global.get_pointer();
        this._arraste = {janela, x, y, armado: false, alvo: null, devolver: this._encaixadas.has(janela)};
        // Durante o arraste os eventos vão para o compositor: só resta consultar.
        this._seguirId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, INTERVALO, () => {
            this._seguir();
            return GLib.SOURCE_CONTINUE;
        });
    }

    _pararDeSeguir() {
        if (this._seguirId)
            GLib.source_remove(this._seguirId);
        this._seguirId = 0;
    }

    _seguir() {
        const {_arraste: arraste} = this;
        const [x, y] = global.get_pointer();
        if (!existe(arraste.janela))
            return;
        if (arraste.devolver && Math.hypot(x - arraste.x, y - arraste.y) > 10) {
            arraste.devolver = false;
            this._devolverTamanho(arraste.janela, x);
        }

        const monitor = Main.layoutManager.monitors.findIndex(m => contem(m, x, y));
        if (monitor < 0)
            return;
        const area = areaDoMonitor(monitor);
        const altura = y - area.y;
        if (this._painel && (this._painel.monitor !== monitor || !this._painel.perto(x, y))) {
            this._fecharPainel();
            arraste.alvo = null;
        }
        if (!this._painel) {
            // Quem pega uma janela que já está no topo não quer o painel na hora.
            if (altura > ZONA * escala() || altura <= 1)
                arraste.armado = true;
            const noMeio = Math.abs(x - area.x - area.width / 2) < area.width / 4;
            if (!arraste.armado || !noMeio || altura > ZONA * escala())
                return;
            this._painel = new Painel(monitor, Main.uiGroup, null);
        }

        arraste.alvo = this._painel.destacar(x, y);
        if (!arraste.alvo) {
            this._previa.close();
            return;
        }
        // O assistente do Ubuntu pode ter ficado com o encaixe da borda pendente.
        const mover = assistente()?._moveHandler;
        if (mover?._tileRect) {
            mover._tileRect = null;
            mover._tilePreview?.close();
        }
        this._previa.open(arraste.janela, new Mtk.Rectangle(this._destino(arraste.alvo, monitor)), monitor);
    }

    _aoSoltar() {
        const {_arraste: arraste} = this;
        if (!arraste)
            return;
        this._seguir();
        this._pararDeSeguir();
        this._arraste = null;
        const monitor = this._painel?.monitor;
        this._fecharPainel();
        // Com o botão ainda apertado, o arraste foi cancelado com Esc.
        const cancelado = global.get_pointer()[2] & Clutter.ModifierType.BUTTON1_MASK;
        if (!arraste.alvo || cancelado)
            return;
        // Espera o compositor concluir o arraste antes de mover a janela.
        this._depois(0, () => this._escolher(arraste.janela, arraste.alvo, monitor));
    }

    // Teclado

    _aoAtalho() {
        const janela = global.display.focus_window;
        if (this._painel || Main.overview.visible || !encaixavel(janela))
            return;
        this._fecharTudo();
        const monitor = janela.get_monitor();
        this._camada = new Camada(() => this._fecharPainel());
        this._painel = new Painel(monitor, this._camada.ator, celula => {
            this._fecharPainel();
            this._escolher(janela, celula, monitor);
        });
        this._camada.prender();
        this._painel.celulas[0].ator.grab_key_focus();
        janela.connectObject('unmanaging', () => this._fecharPainel(), this._camada.ator);
    }

    _fecharPainel() {
        this._previa?.close();
        this._painel?.destruir();
        this._painel = null;
        this._camada?.destruir();
        this._camada = null;
    }

    // Encaixar

    _destino(celula, monitor) {
        const area = areaDoMonitor(monitor);
        if (!celula.flutuante)
            return retanguloDaCelula(celula.formato[celula.indice].parte, area);
        const margem = FLUTUANTE.margem * escala();
        const width = Math.round(area.width * FLUTUANTE.largura);
        const height = Math.round(area.height * FLUTUANTE.altura);
        return {
            x: area.x + area.width - width - margem, y: area.y + area.height - height - margem,
            width, height,
        };
    }

    _escolher(janela, celula, monitor) {
        if (!existe(janela))
            return;
        if (celula.flutuante)
            this._flutuar(janela, this._destino(celula, monitor), monitor);
        else
            this._encaixar(janela, celula, monitor, new Map()).catch(e => console.error(e));
    }

    async _encaixar(janela, {formato, indice}, monitor, usadas) {
        this._esquecerFlutuante(janela);
        const destino = this._destino({formato, indice}, monitor);
        Main.activateWindow(janela);
        if (!await this._pedirAoAssistente(janela, destino, monitor) && this._ligado && existe(janela)) {
            const antes = janela.is_maximized() ? null
                : this._encaixadas.get(janela)?.antes ?? janela.get_frame_rect();
            this._mover(janela, destino, monitor);
            this._lembrar(this._encaixadas, janela, {antes, agora: destino});
        }
        if (!this._ligado)
            return;
        usadas.set(indice, janela);
        this._depois(ESPERA_ASSENTAR, () => {
            if (existe(janela))
                this._manterNaTela(janela, monitor);
            this._sugerir(formato, monitor, usadas);
        });
    }

    // Com o assistente ativo, ele encaixa: assim redimensionar em conjunto e
    // recuperar o tamanho valem também para o que foi encaixado por aqui.
    async _pedirAoAssistente(janela, {x, y, width, height}, monitor) {
        const ext = assistente();
        if (!ext)
            return false;
        try {
            const modulo = ext.dir.resolve_relative_path('src/extension/utility.js').get_uri();
            const {Rect} = await import(modulo);
            if (!existe(janela))
                return true;
            await ext._twm.tile(janela, new Rect(x, y, width, height),
                {openTilingPopup: false, monitorNr: monitor});
            return true;
        } catch (e) {
            console.warn(`Assistente de encaixe indisponível: ${e.message}`);
            return false;
        }
    }

    _mover(janela, {x, y, width, height}, monitor) {
        if (janela.is_maximized())
            janela.unmaximize();
        janela.move_to_monitor(monitor);
        // Alguns terminais só mudam de lugar se isso vier antes do tamanho.
        janela.move_frame(true, x, y);
        janela.move_resize_frame(true, x, y, width, height);
    }

    _lembrar(mapa, janela, dados) {
        if (!this._encaixadas.has(janela) && !this._flutuantes.has(janela)) {
            janela.connectObject(
                'unmanaging', () => {
                    this._encaixadas.delete(janela);
                    this._flutuantes.delete(janela);
                },
                'notify::maximized-vertically', () => {
                    if (janela.is_maximized())
                        this._esquecerFlutuante(janela);
                }, this);
        }
        mapa.set(janela, dados);
    }

    // Um app com tamanho mínimo maior que a parte sairia pela borda da tela.
    _manterNaTela(janela, monitor) {
        const area = areaDoMonitor(monitor);
        const r = janela.get_frame_rect();
        const x = Math.max(area.x, Math.min(r.x, area.x + area.width - r.width));
        const y = Math.max(area.y, Math.min(r.y, area.y + area.height - r.height));
        if (x !== r.x || y !== r.y)
            janela.move_frame(true, x, y);
    }

    _devolverTamanho(janela, ponteiro) {
        const {antes, agora} = this._encaixadas.get(janela);
        this._encaixadas.delete(janela);
        const r = janela.get_frame_rect();
        // Se a pessoa mudou o tamanho depois, vale o que ela escolheu.
        if (!antes || Math.abs(r.width - agora.width) > 20 || Math.abs(r.height - agora.height) > 40)
            return;
        const x = Math.round(ponteiro - (ponteiro - r.x) * antes.width / r.width);
        janela.move_resize_frame(true, x, r.y, antes.width, antes.height);
    }

    // Flutuar

    _flutuar(janela, destino, monitor) {
        const antes = this._flutuantes.get(janela);
        if (antes && janela.is_above()) {
            this._esquecerFlutuante(janela);
            janela.move_resize_frame(true, antes.x, antes.y, antes.width, antes.height);
            return;
        }
        const ext = assistente();
        if (janela.isTiled)
            ext?._twm.untile(janela);
        this._lembrar(this._flutuantes, janela, janela.get_frame_rect());
        this._encaixadas.delete(janela);
        this._mover(janela, destino, monitor);
        janela.make_above();
        Main.activateWindow(janela);
        this._depois(ESPERA_ASSENTAR, () => {
            if (existe(janela))
                this._manterNaTela(janela, monitor);
        });
    }

    _esquecerFlutuante(janela) {
        if (this._flutuantes.delete(janela))
            janela.unmake_above();
    }

    // Sugerir o par

    _sugerir(formato, monitor, usadas) {
        if (!this._settings.get_boolean('snap-suggestions') || Main.overview.visible || Main.modalCount > 0)
            return;
        const doPar = new Set(usadas.values());
        const outras = global.display
            .get_tab_list(Meta.TabList.NORMAL, global.workspace_manager.get_active_workspace())
            .filter(j => encaixavel(j) && !doPar.has(j) && !this._flutuantes.has(j));
        const visiveis = global.display.sort_windows_by_stacking(outras).reverse()
            .filter(j => !j.minimized && j.get_monitor() === monitor)
            .map(j => j.get_frame_rect());
        const area = areaDoMonitor(monitor);
        const indice = formato.findIndex((c, i) =>
            !usadas.has(i) && celulaLivre(retanguloDaCelula(c.parte, area), visiveis));
        if (indice < 0 || !outras.length)
            return;
        this._sugestao = new Sugestao(retanguloDaCelula(formato[indice].parte, area), outras, {
            aoEscolher: janela => {
                this._fecharSugestao();
                this._encaixar(janela, {formato, indice}, monitor, usadas).catch(e => console.error(e));
            },
            aoFechar: () => this._fecharSugestao(),
        });
    }

    _fecharSugestao() {
        this._sugestao?.destruir();
        this._sugestao = null;
    }
}
