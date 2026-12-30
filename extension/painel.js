import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Pango from 'gi://Pango';
import Shell from 'gi://Shell';
import St from 'gi://St';

import {ensureActorVisibleInScrollView} from 'resource:///org/gnome/shell/misc/animationUtils.js';
import * as ParentalControlsManager from 'resource:///org/gnome/shell/misc/parentalControlsManager.js';
import * as SystemActions from 'resource:///org/gnome/shell/misc/systemActions.js';
import {AppMenu} from 'resource:///org/gnome/shell/ui/appMenu.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';

import {BuscaDeArquivos} from './arquivos.js';
import {Arrasto} from './arrasto.js';
import {calcular} from './conta.js';
import {combina, emLinhas, enderecoDeSite, ordemDosModulos, pesquisaNaWeb} from './logica.js';
import {Paginas} from './paginas.js';
import {iconeEmPlaca, usaPlacas} from './placa.js';
import {VistaDaPasta} from './vistapasta.js';
import {tr} from './textos.js';
import {mostrarNoGerenciador} from './tote.js';

const COLUNAS = 5;
const MOTORES = ['google', 'duckduckgo', 'bing', 'none'];
const LARGURA = 640;
const ALTURA = 680;
const ICONE = 48;
// Altura de uma fila e do que fica em volta das páginas, no tema macOS.
const FILA_MAC = 92;
const NOME_MAC = 40;
const EM_VOLTA = 88;
const PASTA = 'pasta:';
const ICONE_NA_PASTA = 18;
const MAXIMO_NA_BUSCA = 12;
const SETAS = new Map([
    [Clutter.KEY_Up, St.DirectionType.UP],
    [Clutter.KEY_Down, St.DirectionType.DOWN],
    [Clutter.KEY_Left, St.DirectionType.LEFT],
    [Clutter.KEY_Right, St.DirectionType.RIGHT],
]);

// Painel de apps que abre acima do launcher, com busca.
export class Painel {
    constructor(launcher, settings, {pastas, acoes}) {
        this._launcher = launcher;
        this._pastas = pastas;
        this._espera = 0;
        this._acoesDaBarra = acoes;
        this._settings = settings;
        this._interface = new Gio.Settings({schema_id: 'org.gnome.desktop.interface'});
        this._arquivos = new BuscaDeArquivos(settings);
        this._apps = Shell.AppSystem.get_default();
        this._controles = ParentalControlsManager.getDefault();
        this._acoes = SystemActions.getDefault();
        this._historico = [];
        settings.connectObject('changed::quick-search-history', () => {
            this._historico = [];
            if (this._rapida && !this._busca.text)
                this._buscar();
        }, this);
        this._resultados = [];
        this._todos = [];
        this._mudou = true;

        this._mac = settings.get_string('shelf-layout') === 'macos';
        this.menu = new PopupMenu.PopupMenu(launcher, this._mac ? 0.5 : 0, St.Side.BOTTOM);
        if (this._mac) {
            this._ancora = new St.Widget({width: 1, height: 1});
            Main.uiGroup.add_child(this._ancora);
        }
        this.menu.actor.add_style_class_name('chromeos-painel');
        this.menu.setSourceAlignment(this._mac ? 0.5 : 0);
        this.menu.actor.hide();
        Main.uiGroup.add_child(this.menu.actor);
        // Antes do gerente de menus, que fecharia o painel no primeiro Esc.
        this.menu.actor.connect('captured-event', (_a, evento) => this._aoTeclar(evento));
        this._manager = new PopupMenu.PopupMenuManager(launcher);
        this._manager.addMenu(this.menu);
        this.menu.connect('open-state-changed', (_menu, aberto) => this._aoAlternar(aberto));

        this._montar();

        const mudou = () => {
            this._mudou = true;
            if (this.menu.isOpen)
                this._preencher();
        };
        this._apps.connectObject('installed-changed', mudou, this);
        settings.connectObject('changed::launcher-pages', mudou, 'changed::launcher-order', () => this._mudarDepois(), this);
        this._controles.connectObject('app-filter-changed', mudou, this);
        // Uma mudança mexe em várias chaves, às vezes no meio de um arraste: atualiza depois, uma vez só.
        this._pastas.connectObject('mudou', () => this._mudarDepois(), this);
    }

    _mudarDepois() {
        this._mudou = true;
        if (this._espera || !this.menu.isOpen)
            return;
        this._espera = GLib.idle_add_once(GLib.PRIORITY_DEFAULT, () => {
            this._espera = 0;
            this._aoMudarPastas();
        });
    }

    get _emPaginas() {
        return this._mac && !this._rapida && this._settings.get_boolean('launcher-pages');
    }

    destroy() {
        this._arquivos.cancelar();
        this._settings.disconnectObject(this);
        this._apps.disconnectObject(this);
        this._controles.disconnectObject(this);
        this._pastas.disconnectObject(this);
        if (this._espera)
            GLib.source_remove(this._espera);
        this._espera = 0;
        this._arrasto.terminar();
        this._menuDoApp?.destroy();
        this._menuDoApp = null;
        this.menu.close(false);
        // Conclui o layout pendente: recém-aberto, o painel ainda seria
        // desenhado depois de destruído.
        this.menu.actor.get_allocation_box();
        this.menu.destroy();
        this._ancora?.destroy();
        this.menu = null;
    }

    alternar() {
        this.menu.toggle();
    }

    buscaRapida() {
        if (this.privado)
            return;
        if (this.menu.isOpen) {
            this.menu.close();
            return;
        }
        const m = Main.layoutManager.primaryMonitor;
        this._rapida = true;
        this._ancora.set_position(m.x + Math.round(m.width / 2), m.y + Math.round(m.height * 0.105));
        this.menu.sourceActor = this._ancora;
        this.menu.actor.add_style_class_name('beira-busca');
        this.menu._boxPointer.updateArrowSide(St.Side.TOP);
        this.menu.open();
    }

    _montar() {
        this._conteudo = new St.BoxLayout({
            style_class: 'chromeos-painel-conteudo',
            orientation: Clutter.Orientation.VERTICAL,
        });
        this._busca = new St.Entry({
            style_class: 'chromeos-busca',
            hint_text: tr('Buscar apps, arquivos e na web ou fazer contas'),
            can_focus: true,
            x_expand: true,
            primary_icon: new St.Icon({icon_name: 'edit-find-symbolic', icon_size: 16}),
        });
        this._lista = new St.BoxLayout({
            style_class: 'chromeos-painel-lista',
            orientation: Clutter.Orientation.VERTICAL,
            x_expand: true,
        });
        this._rolagem = new St.ScrollView({
            style_class: 'chromeos-painel-rolagem vfade',
            overlay_scrollbars: true,
            x_expand: true,
            y_expand: true,
            child: this._lista,
        });
        this._inicio = new St.BoxLayout({orientation: Clutter.Orientation.VERTICAL, x_expand: true});
        this._achados = new St.BoxLayout({
            style_class: 'chromeos-painel-secao',
            orientation: Clutter.Orientation.VERTICAL, x_expand: true, visible: false,
        });
        this._arrasto = new Arrasto(this._rolagem, direcao => {
            if (this._inicio.visible)
                this._paginas?.ir(this._paginas.atual + direcao);
        });
        this._vista = new VistaDaPasta({
            voltar: () => this._fecharPasta(),
            renomear: (id, nome) => this._pastas.renomear(id, nome),
            desfazer: id => this._pastas.desfazer(id),
            tirar: app => this._pastas.tirar(app.get_id()),
            arrasto: this._arrasto,
        });
        this._lista.add_child(this._inicio);
        this._lista.add_child(this._vista.ator);
        this._lista.add_child(this._achados);
        this._conteudo.add_child(this._busca);
        this._conteudo.add_child(this._rolagem);
        this.menu.box.add_child(this._conteudo);

        this._busca.clutter_text.connect('text-changed', () => this._buscar());
        this._busca.clutter_text.connect('activate', () => this._resultados[0]?.ativar());
    }

    _aoAlternar(aberto) {
        if (aberto) {
            this._launcher.add_style_class_name('aberto');
            if (this._mac)
                this._crescer();
            this._acoes.forceUpdate();
            this._dimensionar();
            this._preencher();
            this._paginas?.ir(0, 0);
            this._rolagem.vadjustment.value = 0;
            this._busca.visible = !this.privado;
            if (!this.privado)
                this._busca.grab_key_focus();
        } else {
            if (this._mac) {
                this._rapida = false;
                this.menu.sourceActor = this._launcher;
                this.menu.actor.remove_style_class_name('beira-busca');
                this.menu._boxPointer.updateArrowSide(St.Side.BOTTOM);
                this._rolagem.show();
            }
            this._launcher.remove_style_class_name('aberto');
            this._vista.fechar();
            this._busca.set_text('');
        }
    }

    // Cresce a partir de onde veio, passa um pouco do tamanho e assenta.
    _crescer() {
        const {actor} = this.menu;
        actor.remove_transition('scale-x');
        actor.remove_transition('scale-y');
        if (!St.Settings.get().enable_animations || this._settings.get_boolean('dock-power-save')) {
            actor.set_scale(1, 1);
            return;
        }
        actor.set_pivot_point(0.5, this._rapida ? 0 : 1);
        actor.set_scale(0.94, 0.86);
        actor.ease({scale_x: 1, scale_y: 1, duration: 400, mode: Clutter.AnimationMode.EASE_OUT_BACK});
    }

    _dimensionar() {
        const {scaleFactor} = St.ThemeContext.get_for_stage(global.stage);
        const {x, y, width, height} = Main.layoutManager.getWorkAreaForMonitor(
            Main.layoutManager.findIndexForActor(this._launcher));
        const larguraLivre = Math.floor(width / scaleFactor) - 64;
        const colunas = this._mac ? Math.max(1, Math.min(this._rapida ? 5 : 8, Math.floor(larguraLivre / 128))) : COLUNAS;
        if (this._colunas !== colunas) {
            this._colunas = colunas;
            this._mudou = true;
        }
        if (this._rapida) {
            const largura = Math.min(LARGURA, larguraLivre);
            const limite = Math.min(420, Math.floor(height / scaleFactor * 0.55));
            this._conteudo.style = `width: ${largura}px;`;
            this._rolagem.style = `max-height: ${limite}px;`;
            this._rolagem.visible = !!this._busca.text.trim();
            return;
        }
        this._rolagem.style = null;
        const altura = Math.min(this._mac ? 760 : ALTURA, Math.floor(height / scaleFactor) - 80);
        // O nome cresce com o texto ampliado nas opções de acessibilidade.
        const texto = this._interface.get_double('text-scaling-factor');
        const filas = Math.max(1, Math.floor((altura - EM_VOLTA) / (FILA_MAC + NOME_MAC * texto)));
        if (this._filas !== filas) {
            this._filas = filas;
            this._mudou = true;
        }
        if (this._mac) {
            this._ancora.set_position(x + Math.floor(width / 2), y + Math.floor((height + altura * scaleFactor) / 2) + 24 * scaleFactor);
            this.menu._boxPointer.setPosition(this._ancora, 0.5);
        }
        this._conteudo.style = `width: ${this._colunas * 128}px; height: ${altura}px;`;
    }

    _aoTeclar(evento) {
        if (evento.type() !== Clutter.EventType.KEY_PRESS)
            return Clutter.EVENT_PROPAGATE;
        const texto = this._busca.clutter_text;
        const tecla = evento.get_key_symbol();
        if (this._vista.editando) {
            if (tecla !== Clutter.KEY_Escape)
                return Clutter.EVENT_PROPAGATE;
            this._vista.cancelar();
            return Clutter.EVENT_STOP;
        }
        if (tecla === Clutter.KEY_Escape && this._busca.text) {
            this._busca.set_text('');
            this._busca.grab_key_focus();
            return Clutter.EVENT_STOP;
        }
        if (tecla === Clutter.KEY_Escape && this._vista.pasta) {
            this._fecharPasta();
            return Clutter.EVENT_STOP;
        }
        const pagina = {[Clutter.KEY_Page_Up]: -1, [Clutter.KEY_Page_Down]: 1}[tecla];
        if (pagina && this._paginas && this._inicio.visible) {
            this._paginas.ir(this._paginas.atual + pagina);
            return Clutter.EVENT_STOP;
        }
        if (global.stage.get_key_focus() === texto) {
            if (tecla !== Clutter.KEY_Down)
                return Clutter.EVENT_PROPAGATE;
            const area = [this._achados, this._vista.ator, this._inicio].find(a => a.visible);
            area.navigate_focus(null, St.DirectionType.TAB_FORWARD, false);
            return Clutter.EVENT_STOP;
        }

        if (SETAS.has(tecla)) {
            const foco = global.stage.get_key_focus();
            this._conteudo.navigate_focus(foco, SETAS.get(tecla), false);
            return Clutter.EVENT_STOP;
        }

        // Digitar com um app selecionado continua a busca.
        const atalho = Clutter.ModifierType.CONTROL_MASK | Clutter.ModifierType.MOD1_MASK |
            Clutter.ModifierType.SUPER_MASK;
        const letra = evento.get_key_unicode();
        if (this.privado || evento.get_state() & atalho || !letra || !/[\p{L}\p{N}]/u.test(letra))
            return Clutter.EVENT_PROPAGATE;
        this._busca.grab_key_focus();
        texto.set_cursor_position(-1);
        texto.insert_text(letra, -1);
        return Clutter.EVENT_STOP;
    }

    _visivel(app) {
        return app?.app_info && this._controles.shouldShowApp(app.app_info);
    }

    _preencher() {
        const frequentes = Shell.AppUsage.get_default().get_most_used()
            .filter(app => this._visivel(app)).slice(0, this._colunas);
        if (this._mudou) {
            this._mudou = false;
            this._listados = this._apps.get_installed()
                .map(info => this._apps.lookup_app(info.get_id()))
                .filter(app => this._visivel(app))
                .sort((a, b) => a.get_name().localeCompare(b.get_name()));
            this._secaoTodos?.destroy();
            this._paginas = null;
            this._secaoTodos = this._emPaginas ? new St.BoxLayout({x_expand: true}) : this._secao(tr('Todos os apps'));
            this._listaDePastas = this._pastas.listar(this._listados);
            this._preencherTodos();
            this._inicio.add_child(this._secaoTodos);
        }
        this._secaoFrequentes?.destroy();
        this._secaoFrequentes = null;
        if (frequentes.length && !this._paginas) {
            this._secaoFrequentes = this._secao(tr('Mais usados'));
            this._grade(this._secaoFrequentes, frequentes.map(app => this._botaoDoApp(app, {arrasta: true})));
            this._inicio.insert_child_at_index(this._secaoFrequentes, 0);
        }
        this._buscar();
    }

    _secao(titulo) {
        const secao = new St.BoxLayout({style_class: 'chromeos-painel-secao', orientation: Clutter.Orientation.VERTICAL, x_expand: true});
        secao.add_child(new St.Label({style_class: 'chromeos-painel-titulo', text: titulo}));
        return secao;
    }

    // As pastas primeiro e, depois, os apps que não estão em nenhuma.
    _preencherTodos() {
        const guardados = new Set(this._listaDePastas.flatMap(p => p.apps));
        if (this._emPaginas) {
            this._preencherPaginas(guardados);
            return;
        }
        this._botoesDePasta = this._listaDePastas.map(p => this._botaoDaPasta(p));
        this._todos = this._listados.filter(app => !guardados.has(app)).map(app => this._botaoDoApp(app, {
            arrasta: true,
            aoSoltar: outro => this._novaPasta([app, outro]),
        }));
        this._grade(this._secaoTodos, [...this._botoesDePasta, ...this._todos]);
    }

    _preencherPaginas(guardados) {
        const itens = new Map([
            ...this._listaDePastas.map(p => [`${PASTA}${p.id}`, p]),
            ...this._listados.filter(app => !guardados.has(app)).map(app => [app.get_id(), app]),
        ]);
        this._ordem = ordemDosModulos(this._settings.get_strv('launcher-order'), [...itens.keys()]);
        this._botoesDePasta = [];
        this._todos = [];
        this._paginas = new Paginas(this._colunas, this._colunas * 128 - 14);
        this._secaoTodos.add_child(this._paginas.ator);
        for (const parte of emLinhas(this._ordem, this._colunas * this._filas)) {
            const pagina = this._paginas.acrescentar(new St.BoxLayout({
                style_class: 'chromeos-painel-secao', orientation: Clutter.Orientation.VERTICAL,
            }));
            const botoes = parte.map(id => {
                const aoInserir = (item, depois) => this._reordenar(item, id, depois);
                const item = itens.get(id);
                if (id.startsWith(PASTA)) {
                    const botao = this._botaoDaPasta(item, aoInserir);
                    this._botoesDePasta.push(botao);
                    return botao;
                }
                const botao = this._botaoDoApp(item, {arrasta: true, aoSoltar: outro => this._novaPasta([item, outro]), aoInserir});
                this._todos.push(botao);
                return botao;
            });
            // Andar com as setas até outra página leva a vista junto.
            const paginas = this._paginas;
            botoes.forEach(b => b.connect('key-focus-in', () => pagina !== paginas.atual && paginas.ir(pagina)));
            this._grade(paginas.pagina(pagina), botoes);
        }
    }

    _reordenar(item, alvo, depois) {
        // Quem sai de uma pasta para a grade deixa de ser dela.
        if (!item.startsWith(PASTA) && !this._ordem.includes(item))
            this._pastas.tirar(item);
        const ordem = this._ordem.filter(id => id !== item);
        ordem.splice(ordem.indexOf(alvo) + (depois ? 1 : 0), 0, item);
        this._settings.set_strv('launcher-order', ordem);
    }

    _surgir(ator) {
        if (!this._mac)
            return;
        ator.set_pivot_point(0.5, 0.3);
        ator.set({scale_x: 0.92, scale_y: 0.92, opacity: 0});
        ator.ease({scale_x: 1, scale_y: 1, opacity: 255, duration: 180, mode: Clutter.AnimationMode.EASE_OUT_CUBIC});
    }

    _novaPasta(apps) {
        const ids = apps.map(app => app.get_id());
        const id = this._pastas.criar(ids, tr('Nova pasta'));
        this._abrirDepois = id;
        if (!this._emPaginas)
            return;
        // A pasta nasce no lugar do app que recebeu o outro.
        const ordem = this._ordem.map(i => i === ids[0] ? `${PASTA}${id}` : i).filter(i => !ids.includes(i));
        this._settings.set_strv('launcher-order', ordem);
    }

    _aoMudarPastas() {
        // O menu e os ícones apontam para botões que vão ser refeitos.
        this._menuDoApp?.destroy();
        this._menuDoApp = null;
        const nova = this._abrirDepois;
        this._abrirDepois = null;
        if (!this.menu.isOpen)
            return;
        const pagina = this._paginas?.atual ?? 0;
        this._preencher();
        this._paginas?.ir(pagina, 0);
        const aberta = this._vista.pasta?.id;
        if (nova)
            this._abrirPasta(nova, true);
        else if (aberta && this._listaDePastas.some(p => p.id === aberta))
            this._abrirPasta(aberta);
        else if (aberta)
            this._fecharPasta();
        if (!global.stage.get_key_focus())
            this._busca.grab_key_focus();
    }

    _abrirPasta(id, editar = false) {
        const pasta = this._listaDePastas.find(p => p.id === id);
        if (!pasta)
            return;
        if (!this._vista.pasta)
            this._rolagemAntes = this._rolagem.vadjustment.value;
        this._busca.set_text('');
        this._vista.mostrar(pasta, ator => {
            this._naPasta = this._grade(ator, pasta.apps.map(app => this._botaoDoApp(app, {arrasta: true, pasta})));
        }, editar);
        this._mostrarArea();
        this._surgir(this._vista.ator);
        this._rolagem.vadjustment.value = 0;
        if (!this._vista.editando)
            this._naPasta[0].grab_key_focus();
    }

    _fecharPasta() {
        const id = this._vista.pasta?.id;
        this._vista.fechar();
        this._mostrarArea();
        this._surgir(this._inicio);
        this._rolagem.vadjustment.value = this._rolagemAntes ?? 0;
        (this._botoesDePasta.find(b => b.pasta.id === id) ?? this._busca).grab_key_focus();
    }

    _mostrarArea() {
        const buscando = this._busca.text.trim() !== '';
        const recentes = this._rapida && this._historico.length > 0 && !this.privado;
        if (this._rapida)
            this._rolagem.visible = buscando || recentes;
        if (!buscando && recentes) {
            this._achados.show();
            this._inicio.hide();
            this._vista.ator.hide();
            return;
        }
        this._achados.visible = buscando;
        this._vista.ator.visible = !buscando && !!this._vista.pasta;
        this._inicio.visible = !buscando && !this._vista.pasta;
    }

    _botaoDaPasta(pasta, aoInserir = null) {
        const conteudo = new St.BoxLayout({orientation: Clutter.Orientation.VERTICAL, x_expand: true});
        const icone = new St.BoxLayout({
            style_class: 'chromeos-pasta-icone', orientation: Clutter.Orientation.VERTICAL,
            x_align: Clutter.ActorAlign.CENTER,
        });
        for (const inicio of [0, 2]) {
            const linha = new St.BoxLayout({style_class: 'chromeos-pasta-linha'});
            pasta.apps.slice(inicio, inicio + 2)
                .forEach(app => linha.add_child(app.create_icon_texture(ICONE_NA_PASTA)));
            icone.add_child(linha);
        }
        const nome = this._rotulo(pasta.nome);
        conteudo.add_child(icone);
        conteudo.add_child(nome);
        const botao = this._botao('chromeos-painel-app', conteudo, nome,
            () => this._abrirPasta(pasta.id), false);
        botao.pasta = pasta;
        this._arrasto.preparar(botao, {
            aoSoltar: app => this._pastas.guardar(pasta.id, app.get_id()),
            aoInserir, item: `${PASTA}${pasta.id}`,
            icone: aoInserir && (() => new St.Icon({icon_name: 'folder', icon_size: ICONE})),
        });
        return botao;
    }

    _rotulo(texto) {
        const nome = new St.Label({text: texto, x_align: Clutter.ActorAlign.CENTER});
        nome.clutter_text.set({
            line_wrap: true,
            line_wrap_mode: Pango.WrapMode.WORD,
            ellipsize: Pango.EllipsizeMode.END,
        });
        return nome;
    }

    _grade(secao, botoes) {
        for (const linha of emLinhas(botoes, this._colunas)) {
            const caixa = new St.BoxLayout({style_class: 'chromeos-painel-fila', x_expand: true});
            linha.forEach(botao => caixa.add_child(botao));
            secao.add_child(caixa);
        }
        return botoes;
    }

    _botaoDoApp(app, {arrasta = false, aoSoltar = null, pasta = null, aoInserir = null} = {}) {
        const conteudo = new St.BoxLayout({
            orientation: Clutter.Orientation.VERTICAL, x_expand: true,
        });
        const tamanho = this._mac && !this._rapida ? 62 : ICONE;
        const icone = usaPlacas(this._settings) ? iconeEmPlaca(app, tamanho) : app.create_icon_texture(tamanho);
        icone.x_align = Clutter.ActorAlign.CENTER;
        const nome = this._rotulo(app.get_name());
        conteudo.add_child(icone);
        conteudo.add_child(nome);

        const botao = this._botao('chromeos-painel-app', conteudo, nome,
            () => this._ativarApp(app));
        botao.app = app;
        botao.pastaDoApp = pasta;
        if (arrasta)
            this._arrasto.preparar(botao, {app, aoSoltar, aoInserir, icone: () => app.create_icon_texture(ICONE)});
        const gesto = new Clutter.ClickGesture({
            required_button: Clutter.BUTTON_SECONDARY, recognize_on_press: true,
        });
        gesto.connect('recognize', () => this._abrirMenuDoApp(botao));
        botao.add_action(gesto);
        botao.connect('popup-menu', () => this._abrirMenuDoApp(botao));
        return botao;
    }

    _botaoDaLinha(icone, texto, acao, detalhe = '', fecha = true) {
        const conteudo = new St.BoxLayout({style_class: 'chromeos-painel-linha-conteudo'});
        const nome = new St.Label({text: texto, y_align: Clutter.ActorAlign.CENTER});
        const gicon = typeof icone === 'string' ? new Gio.ThemedIcon({name: icone}) : icone;
        conteudo.add_child(new St.Icon({gicon, icon_size: 20, fallback_icon_name: 'text-x-generic-symbolic'}));
        conteudo.add_child(nome);
        if (detalhe) {
            const resto = new St.Label({
                style_class: 'chromeos-painel-detalhe', text: detalhe, x_expand: true,
                y_align: Clutter.ActorAlign.CENTER,
            });
            resto.clutter_text.ellipsize = Pango.EllipsizeMode.MIDDLE;
            conteudo.add_child(resto);
        }
        const botao = this._botao('chromeos-painel-linha', conteudo, nome, acao, fecha);
        botao.x_expand = true;
        botao.x_align = Clutter.ActorAlign.FILL;
        conteudo.x_expand = true;
        return botao;
    }

    _botao(classe, filho, nome, acao, fecha = true) {
        const botao = new St.Button({
            style_class: classe, child: filho, can_focus: true, track_hover: true, label_actor: nome,
        });
        botao.ativar = () => {
            if (fecha) {
                const texto = this._busca.text.trim();
                if (this._rapida && !this.privado && texto && texto.length <= 120 &&
                    this._settings.get_boolean('quick-search-history'))
                    this._historico = [texto, ...this._historico.filter(t => t !== texto)].slice(0, 5);
                this.menu.close();
            }
            acao();
        };
        botao.connect('clicked', () => botao.ativar());
        botao.connect('key-focus-in', () => ensureActorVisibleInScrollView(this._rolagem, botao));
        return botao;
    }

    _ativarApp(app) {
        const [, , teclas] = global.get_pointer();
        if (teclas & Clutter.ModifierType.CONTROL_MASK && app.can_open_new_window())
            app.open_new_window(-1);
        else
            app.activate();
    }

    _buscar() {
        const texto = this._busca.text.trim();
        this._arquivos.cancelar();
        this._achados.destroy_all_children();
        this._resultados = [];
        this._mostrarArea();
        if (this.privado)
            return;
        if (!texto) {
            if (this._rapida && this._historico.length) {
                const secao = this._secao(tr('Recentes'));
                for (const anterior of this._historico) {
                    const linha = this._botaoDaLinha('document-open-recent-symbolic', anterior, () => {
                        this._busca.set_text(anterior);
                        this._busca.grab_key_focus();
                    }, '', false);
                    secao.add_child(linha);
                    this._resultados.push(linha);
                }
                secao.add_child(this._botaoDaLinha('edit-clear-all-symbolic', tr('Limpar buscas'), () => {
                    this._historico = [];
                    this._buscar();
                    this._busca.grab_key_focus();
                }, '', false));
                this._achados.add_child(secao);
            }
            return;
        }

        const conta = calcular(texto);
        if (conta) {
            const linha = this._botaoDaLinha('accessories-calculator-symbolic',
                `${texto.replace(/^=\s*/, '')} = ${conta.texto}`, () => this._copiar(conta.copiar), tr('Enter copia o resultado'));
            this._achados.add_child(linha);
            this._resultados.push(linha);
        }

        const site = conta ? null : enderecoDeSite(texto);
        if (site) {
            const linha = this._botaoDaLinha('web-browser-symbolic', tr('Abrir {}', texto), () => this._abrirSite(site));
            this._achados.add_child(linha);
            this._resultados.push(linha);
        }

        const uso = Shell.AppUsage.get_default();
        const apps = Shell.AppSystem.search(texto)
            .flatMap(grupo => grupo.sort((a, b) => uso.compare(a, b)))
            .map(id => this._apps.lookup_app(id))
            .filter(app => this._visivel(app))
            .slice(0, MAXIMO_NA_BUSCA);
        if (this._rapida && apps.length)
            this._achados.add_child(new St.Label({style_class: 'chromeos-painel-titulo', text: tr('Aplicativos')}));
        if (apps.length)
            this._resultados.push(...this._grade(this._achados, apps.map(app => this._botaoDoApp(app))));

        const pastas = this._listaDePastas.filter(p => combina(p.nome, texto)).map(p => this._botaoDaPasta(p));
        if (pastas.length)
            this._resultados.push(...this._grade(this._achados, pastas));

        const linhas = this._acoes.getMatchingActions(texto.toLowerCase().split(/\s+/)).map(id =>
            this._botaoDaLinha(this._acoes.getIconName(id), this._acoes.getName(id),
                () => this._acoes.activateAction(id)));
        linhas.push(...this._acoesDaBarra.filter(a => combina(`${a.nome} ${a.termos}`, texto))
            .map(a => this._botaoDaLinha(a.icone, a.nome, a.acao)));
        const web = pesquisaNaWeb(MOTORES[this._settings.get_enum('web-search')], texto);
        if (web) {
            linhas.push(this._botaoDaLinha('web-browser-symbolic',
                tr('Pesquisar “{}” no {}', texto, web.nome), () => this._abrirSite(web.uri)));
        }
        linhas.push(this._botaoDaLinha('edit-find-symbolic',
            tr('Buscar “{}” em arquivos, configurações e mais', texto), () => this._buscaCompleta(texto)));
        if (this._rapida)
            this._achados.add_child(new St.Label({style_class: 'chromeos-painel-titulo', text: tr('Ações')}));
        linhas.forEach(linha => this._achados.add_child(linha));
        this._resultados.push(...linhas);
        this._resultados[0].add_style_class_name('padrao');
        this._rolagem.vadjustment.value = 0;
        if (!conta && !site)
            this._arquivos.buscar(texto, arquivos => this._mostrarArquivos(arquivos, linhas));
    }

    // Os arquivos chegam depois e entram entre os apps e as outras linhas.
    _mostrarArquivos(arquivos, linhas) {
        const secao = this._secao(tr('Arquivos'));
        let aberta = null;
        const novas = arquivos.map(({uri, nome, pasta, icone}) => {
            const linha = this._botaoDaLinha(icone, nome, () => this._abrirArquivo(uri), pasta);
            linha.uri = uri;
            secao.add_child(linha);
            if (this._rapida) {
                const arquivo = Gio.File.new_for_uri(uri);
                const caminho = arquivo.get_path();
                if (caminho) {
                    const acoes = new St.BoxLayout({style_class: 'beira-acoes-arquivo', visible: false});
                    for (const [rotulo, agir] of [
                        [tr('Mostrar na pasta'), () => mostrarNoGerenciador(arquivo, 'ShowItems')],
                        [tr('Copiar caminho'), () => this._copiar(caminho)],
                    ]) {
                        const botao = new St.Button({label: rotulo, can_focus: true, style_class: 'button'});
                        botao.connect('clicked', () => {
                            this.menu.close();
                            agir();
                        });
                        acoes.add_child(botao);
                    }
                    secao.add_child(acoes);
                    const mostrar = () => {
                        if (aberta === acoes)
                            return;
                        aberta?.hide();
                        aberta = acoes;
                        acoes.show();
                    };
                    linha.connect('key-focus-in', mostrar);
                    linha.connect('notify::hover', () => {
                        if (linha.hover)
                            mostrar();
                    });
                    const leitura = new Gio.Cancellable();
                    linha.connect('destroy', () => leitura.cancel());
                    arquivo.query_info_async('standard::size,thumbnail::path,thumbnail::is-valid',
                        Gio.FileQueryInfoFlags.NOFOLLOW_SYMLINKS, GLib.PRIORITY_LOW, leitura, (f, res) => {
                            if (leitura.is_cancelled())
                                return;
                            let info;
                            try {
                                info = f.query_info_finish(res);
                            } catch {
                                // Um resultado do índice pode já ter sido removido.
                                return;
                            }
                            const miniatura = info.get_attribute_byte_string('thumbnail::path');
                            if (miniatura && info.get_attribute_boolean('thumbnail::is-valid')) {
                                const gicon = new Gio.FileIcon({file: Gio.File.new_for_path(miniatura)});
                                acoes.insert_child_at_index(new St.Icon({gicon, icon_size: 52}), 0);
                            }
                            acoes.add_child(new St.Label({text: GLib.format_size(info.get_size()),
                                style_class: 'chromeos-painel-detalhe', y_align: Clutter.ActorAlign.CENTER}));
                        });
                }
            }
            return linha;
        });
        this._achados.insert_child_below(secao, this._rapida ? linhas[0].get_previous_sibling() : linhas[0]);
        this._resultados[0].remove_style_class_name('padrao');
        this._resultados.splice(this._resultados.indexOf(linhas[0]), 0, ...novas);
        this._resultados[0].add_style_class_name('padrao');
    }

    _copiar(texto) {
        St.Clipboard.get_default().set_text(St.ClipboardType.CLIPBOARD, texto);
    }

    _abrirSite(uri) {
        this._abrir(uri, tr('Não foi possível abrir o navegador'));
    }

    _abrirArquivo(uri) {
        this._abrir(uri, tr('Não foi possível abrir o arquivo'));
    }

    _abrir(uri, erro) {
        Gio.AppInfo.launch_default_for_uri_async(uri, global.create_app_launch_context(0, -1), null, (_o, res) => {
            try {
                Gio.AppInfo.launch_default_for_uri_finish(res);
            } catch (e) {
                Main.notifyError(erro, e.message);
            }
        });
    }

    _buscaCompleta(texto) {
        Main.overview.show();
        Main.overview.searchEntry.grab_key_focus();
        Main.overview.searchEntry.set_text(texto);
    }

    _abrirMenuDoApp(botao) {
        this._menuDoApp?.destroy();
        const menu = new AppMenu(botao, St.Side.LEFT, {favoritesSection: true});
        this._menuDoApp = menu;
        menu.setApp(botao.app);
        menu.actor.hide();
        Main.uiGroup.add_child(menu.actor);
        this._gerenteDoApp = new PopupMenu.PopupMenuManager(botao);
        this._gerenteDoApp.addMenu(menu);
        this._porPastasNoMenu(menu, botao);
        menu.connect('activate', () => {
            if (!this._ficarAberto)
                this.menu.close();
            this._ficarAberto = false;
        });
        menu.open();
    }

    // Mexer nas pastas não fecha o launcher, ao contrário do resto do menu.
    _porPastasNoMenu(menu, {app, pastaDoApp}) {
        const id = app.get_id();
        const item = (texto, acao) => {
            const novo = new PopupMenu.PopupMenuItem(texto);
            novo.connect('activate', () => {
                this._ficarAberto = true;
                acao();
            });
            return novo;
        };
        const atual = this._listaDePastas.find(p => p.apps.includes(app)) ?? pastaDoApp;
        const lista = new PopupMenu.PopupSubMenuMenuItem(atual ? tr('Mudar de pasta') : tr('Pôr numa pasta'));
        lista.menu.addMenuItem(item(tr('Nova pasta'), () => this._novaPasta([app])));
        this._listaDePastas.filter(p => p !== atual)
            .forEach(p => lista.menu.addMenuItem(item(p.nome, () => this._pastas.guardar(p.id, id))));
        // Logo depois de fixar na barra.
        let lugar = menu._getMenuItems().indexOf(menu._toggleFavoriteItem) + 1 || undefined;
        menu.addMenuItem(lista, lugar);
        if (atual) {
            lugar &&= lugar + 1;
            menu.addMenuItem(item(tr('Tirar da pasta'), () => this._pastas.tirar(id)), lugar);
        } else if (this._emPaginas) {
            const i = this._ordem.indexOf(id);
            if (i > 0)
                menu.addMenuItem(item(tr('Mover para trás'), () => this._reordenar(id, this._ordem[i - 1], false)), lugar && ++lugar);
            if (i >= 0 && i + 1 < this._ordem.length)
                menu.addMenuItem(item(tr('Mover para a frente'), () => this._reordenar(id, this._ordem[i + 1], true)), lugar && ++lugar);
        }
    }
}
