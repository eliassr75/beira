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
import {combina, emLinhas, enderecoDeSite, pesquisaNaWeb} from './logica.js';
import {VistaDaPasta} from './vistapasta.js';
import {tr} from './textos.js';

const COLUNAS = 5;
const MOTORES = ['google', 'duckduckgo', 'bing', 'none'];
const LARGURA = 640;
const ALTURA = 680;
const ICONE = 48;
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
        this._arquivos = new BuscaDeArquivos(settings);
        this._apps = Shell.AppSystem.get_default();
        this._controles = ParentalControlsManager.getDefault();
        this._acoes = SystemActions.getDefault();
        this._resultados = [];
        this._todos = [];
        this._mudou = true;

        this.menu = new PopupMenu.PopupMenu(launcher, 0, St.Side.BOTTOM);
        this.menu.actor.add_style_class_name('chromeos-painel');
        this.menu.setSourceAlignment(0);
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
        this._controles.connectObject('app-filter-changed', mudou, this);
        // Uma mudança mexe em várias chaves, às vezes no meio de um arraste: atualiza depois, uma vez só.
        this._pastas.connectObject('mudou', () => {
            this._mudou = true;
            if (!this._espera && this.menu.isOpen) {
                this._espera = GLib.idle_add_once(GLib.PRIORITY_DEFAULT, () => {
                    this._espera = 0;
                    this._aoMudarPastas();
                });
            }
        }, this);
    }

    destroy() {
        this._arquivos.cancelar();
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
        this.menu = null;
    }

    alternar() {
        this.menu.toggle();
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
        this._arrasto = new Arrasto(this._rolagem);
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
            this._acoes.forceUpdate();
            this._dimensionar();
            this._preencher();
            this._rolagem.vadjustment.value = 0;
            this._busca.grab_key_focus();
        } else {
            this._launcher.remove_style_class_name('aberto');
            this._vista.fechar();
            this._busca.set_text('');
        }
    }

    _dimensionar() {
        const {scaleFactor} = St.ThemeContext.get_for_stage(global.stage);
        const {height} = Main.layoutManager.getWorkAreaForMonitor(
            Main.layoutManager.findIndexForActor(this._launcher));
        const altura = Math.min(ALTURA, Math.floor(height / scaleFactor) - 80);
        this._conteudo.style = `width: ${LARGURA}px; height: ${altura}px;`;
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
        if (evento.get_state() & atalho || !letra || !/[\p{L}\p{N}]/u.test(letra))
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
            .filter(app => this._visivel(app)).slice(0, COLUNAS);
        if (this._mudou) {
            this._mudou = false;
            this._listados = this._apps.get_installed()
                .map(info => this._apps.lookup_app(info.get_id()))
                .filter(app => this._visivel(app))
                .sort((a, b) => a.get_name().localeCompare(b.get_name()));
            this._secaoTodos?.destroy();
            this._secaoTodos = this._secao(tr('Todos os apps'));
            this._listaDePastas = this._pastas.listar(this._listados);
            this._preencherTodos();
            this._inicio.add_child(this._secaoTodos);
        }
        this._secaoFrequentes?.destroy();
        this._secaoFrequentes = null;
        if (frequentes.length) {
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
        this._botoesDePasta = this._listaDePastas.map(p => this._botaoDaPasta(p));
        this._todos = this._listados.filter(app => !guardados.has(app)).map(app => this._botaoDoApp(app, {
            arrasta: true,
            aoSoltar: outro => this._novaPasta([app, outro]),
        }));
        this._grade(this._secaoTodos, [...this._botoesDePasta, ...this._todos]);
    }

    _novaPasta(apps) {
        this._abrirDepois = this._pastas.criar(apps.map(app => app.get_id()), tr('Nova pasta'));
    }

    _aoMudarPastas() {
        // O menu e os ícones apontam para botões que vão ser refeitos.
        this._menuDoApp?.destroy();
        this._menuDoApp = null;
        const nova = this._abrirDepois;
        this._abrirDepois = null;
        if (!this.menu.isOpen)
            return;
        this._preencher();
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
        this._rolagem.vadjustment.value = 0;
        if (!this._vista.editando)
            this._naPasta[0].grab_key_focus();
    }

    _fecharPasta() {
        const id = this._vista.pasta?.id;
        this._vista.fechar();
        this._mostrarArea();
        this._rolagem.vadjustment.value = this._rolagemAntes ?? 0;
        (this._botoesDePasta.find(b => b.pasta.id === id) ?? this._busca).grab_key_focus();
    }

    _mostrarArea() {
        const buscando = this._busca.text.trim() !== '';
        this._achados.visible = buscando;
        this._vista.ator.visible = !buscando && !!this._vista.pasta;
        this._inicio.visible = !buscando && !this._vista.pasta;
    }

    _botaoDaPasta(pasta) {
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
        this._arrasto.preparar(botao, {aoSoltar: app => this._pastas.guardar(pasta.id, app.get_id())});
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
        for (const linha of emLinhas(botoes, COLUNAS)) {
            const caixa = new St.BoxLayout({style_class: 'chromeos-painel-fila', x_expand: true});
            linha.forEach(botao => caixa.add_child(botao));
            secao.add_child(caixa);
        }
        return botoes;
    }

    _botaoDoApp(app, {arrasta = false, aoSoltar = null, pasta = null} = {}) {
        const conteudo = new St.BoxLayout({
            orientation: Clutter.Orientation.VERTICAL, x_expand: true,
        });
        const icone = app.create_icon_texture(ICONE);
        icone.x_align = Clutter.ActorAlign.CENTER;
        const nome = this._rotulo(app.get_name());
        conteudo.add_child(icone);
        conteudo.add_child(nome);

        const botao = this._botao('chromeos-painel-app', conteudo, nome,
            () => this._ativarApp(app));
        botao.app = app;
        botao.pastaDoApp = pasta;
        if (arrasta)
            this._arrasto.preparar(botao, {app, aoSoltar, icone: () => app.create_icon_texture(ICONE)});
        const gesto = new Clutter.ClickGesture({
            required_button: Clutter.BUTTON_SECONDARY, recognize_on_press: true,
        });
        gesto.connect('recognize', () => this._abrirMenuDoApp(botao));
        botao.add_action(gesto);
        botao.connect('popup-menu', () => this._abrirMenuDoApp(botao));
        return botao;
    }

    _botaoDaLinha(icone, texto, acao, detalhe = '') {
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
        const botao = this._botao('chromeos-painel-linha', conteudo, nome, acao);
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
            if (fecha)
                this.menu.close();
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
        if (!texto)
            return;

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
        const novas = arquivos.map(({uri, nome, pasta, icone}) => {
            const linha = this._botaoDaLinha(icone, nome, () => this._abrirArquivo(uri), pasta);
            linha.uri = uri;
            secao.add_child(linha);
            return linha;
        });
        this._achados.insert_child_below(secao, linhas[0]);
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
        }
    }
}
