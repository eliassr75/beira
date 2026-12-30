import Clutter from 'gi://Clutter';
import Cogl from 'gi://Cogl';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import GObject from 'gi://GObject';
import Meta from 'gi://Meta';
import Pango from 'gi://Pango';
import Shell from 'gi://Shell';
import St from 'gi://St';

import * as SystemActions from 'resource:///org/gnome/shell/misc/systemActions.js';
import * as DND from 'resource:///org/gnome/shell/ui/dnd.js';
import * as ModalDialog from 'resource:///org/gnome/shell/ui/modalDialog.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as ParentalControlsManager from 'resource:///org/gnome/shell/misc/parentalControlsManager.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';
import {getInputSourceManager} from 'resource:///org/gnome/shell/ui/status/keyboard.js';

import {MenuDoApp} from './apps.js';
import {MenusApp} from './menusapp.js';
import {alturaDaBarra, comRecente, emLinhas, ondaDaDock} from './logica.js';
import {noPalco} from './nopalco.js';
import {reflexo} from './miniatura.js';
import {abrir, mostrarNoGerenciador, recentes} from './tote.js';
import {tr} from './textos.js';

const CENTRO = Clutter.ActorAlign.CENTER;
// Em pixels lógicos: a altura de cada item do leque e o espaço à direita dos
// ícones, igual ao das etiquetas, para a coluna ficar em cima do ícone da dock.
const LINHA_DO_LEQUE = 58;
const LADO_DO_LEQUE = 306;

function pasta(nome, icone) {
    return new St.Button({
        accessible_name: nome, can_focus: true, y_align: CENTRO, style_class: 'beira-pasta',
        child: new St.Icon({icon_name: icone}),
    });
}

function menuDaDock(botao, lado) {
    const menu = new PopupMenu.PopupMenu(botao, 0.5, lado);
    Main.uiGroup.add_child(menu.actor);
    menu.actor.hide();
    const gerente = new PopupMenu.PopupMenuManager(botao);
    gerente.addMenu(menu);
    botao.connect('clicked', () => menu.toggle());
    botao.connect('destroy', () => menu.destroy());
    return menu;
}

class Pilha {
    constructor(botao, settings, lado) {
        this._settings = settings;
        this.abrir = abrir;
        this.pasta = GLib.get_user_special_dir(GLib.UserDirectory.DIRECTORY_DOWNLOAD) ??
            GLib.build_filenamev([GLib.get_home_dir(), 'Downloads']);
        this.menu = menuDaDock(botao, lado);
        this.grade = new St.BoxLayout({orientation: Clutter.Orientation.VERTICAL});
        this.menu.box.add_child(this.grade);
        const mostrar = () => mostrarNoGerenciador(Gio.File.new_for_path(this.pasta), 'ShowFolders');
        this._verPasta = this.menu.addAction(tr('Abrir pasta'), mostrar, 'folder-open-symbolic');
        this._lado = lado;
        // No leque, a pasta vem no alto, com a mesma forma dos arquivos.
        this._ponta = new St.Bin({x_align: Clutter.ActorAlign.END});
        this.menu.box.insert_child_at_index(this._ponta, 0);
        this._abrirPasta = () => {
            this.menu.close();
            mostrar();
        };
        this.menu.connect('open-state-changed', (_menu, aberta) => {
            this._leitura?.cancel();
            this.grade.destroy_all_children();
            this._ponta.destroy_all_children();
            if (aberta)
                this._carregar().catch(logError);
        });
    }

    async _carregar() {
        const leitura = new Gio.Cancellable();
        this._leitura = leitura;
        const leque = this._settings.get_boolean('downloads-fan');
        const {scaleFactor} = St.ThemeContext.get_for_stage(global.stage);
        const cabem = Math.floor(Main.layoutManager.primaryMonitor.height / scaleFactor / LINHA_DO_LEQUE) - 4;
        const itens = await recentes(this.pasta, () => true, leque ? Math.min(9, Math.max(3, cabem)) : 9, leitura);
        if (leitura.is_cancelled())
            return;
        if (!itens.length)
            this.grade.add_child(new St.Label({text: tr('Nenhum download recente'), style_class: 'chromeos-painel-titulo'}));
        if (this._settings.get_boolean('downloads-by-name'))
            itens.sort((a, b) => a.info.get_display_name().localeCompare(b.info.get_display_name()));
        else if (leque)
            itens.reverse(); // O mais novo fica perto da dock.
        const solto = leque && itens.length > 0;
        if (solto)
            this.menu.actor.add_style_class_name('beira-leque');
        else
            this.menu.actor.remove_style_class_name('beira-leque');
        this._verPasta.visible = !solto;
        this._ponta.visible = solto;
        if (solto) {
            const seta = new St.Icon({icon_name: 'go-up-symbolic', style_class: 'beira-leque-pasta', icon_size: 24});
            const botao = new St.Button({
                child: this._noLeque(tr('Abrir pasta'), seta, itens.length), style_class: 'beira-leque-item',
                can_focus: true, accessible_name: tr('Abrir pasta'),
            });
            botao.connect('clicked', this._abrirPasta);
            this._ponta.child = botao;
            this._surgir(botao, itens.length);
        }
        for (const grupo of emLinhas(itens, leque ? 1 : 3)) {
            const linha = new St.BoxLayout({x_align: leque ? Clutter.ActorAlign.END : CENTRO});
            this.grade.add_child(linha);
            for (const {arquivo, info} of grupo) {
                const nome = info.get_display_name();
                const icone = new St.Icon({gicon: info.get_icon(), icon_size: leque ? 48 : 44, x_align: CENTRO});
                this._miniatura(arquivo, icone, leitura);
                let caixa;
                if (leque) {
                    caixa = this._noLeque(nome, icone, itens.length - this.grade.get_n_children());
                } else {
                    caixa = new St.BoxLayout({orientation: Clutter.Orientation.VERTICAL});
                    caixa.add_child(icone);
                    caixa.add_child(new St.Label({text: nome, y_align: CENTRO}));
                }
                const item = new St.Button({
                    child: caixa, style_class: leque ? 'beira-leque-item' : 'chromeos-painel-app', can_focus: true, accessible_name: nome,
                });
                item.connect('clicked', () => {
                    this.menu.close();
                    this.abrir(arquivo);
                });
                item.connect('key-press-event', (_ator, evento) => {
                    if (evento.get_key_symbol() !== Clutter.KEY_space)
                        return Clutter.EVENT_PROPAGATE;
                    this.menu.close(false);
                    Gio.DBus.session.call('org.gnome.NautilusPreviewer', '/org/gnome/NautilusPreviewer',
                        'org.gnome.NautilusPreviewer2', 'ShowFile',
                        new GLib.Variant('(ssbs)', [arquivo.get_uri(), '', false, '']),
                        null, Gio.DBusCallFlags.NONE, 5000, null, (bus, resultado) => {
                            try {
                                bus.call_finish(resultado);
                            } catch (e) {
                                Main.notifyError(tr('Prévia indisponível'), tr('Verifique se o GNOME Sushi está instalado.'));
                            }
                        });
                    return Clutter.EVENT_STOP;
                });
                const id = info.get_attribute_string('id::file');
                if (id && arquivo.is_native()) {
                    item._delegate = {
                        pilha: this, arquivo, id,
                        getDragActor: () => new St.Icon({gicon: info.get_icon(), icon_size: 40}),
                        getDragActorSource: () => icone,
                    };
                    DND.makeDraggable(item);
                }
                linha.add_child(item);
                if (leque)
                    this._surgir(item, itens.length - this.grade.get_n_children());
            }
        }
    }

    // Etiqueta e ícone numa curva que sai do ícone da dock. A altura conta de baixo para cima.
    _noLeque(nome, icone, altura) {
        const caixa = new St.BoxLayout();
        const rotulo = new St.Label({text: nome, style_class: 'beira-leque-nome', y_align: CENTRO});
        // O meio some antes do fim: arquivos parecidos costumam mudar no final do nome.
        rotulo.clutter_text.ellipsize = Pango.EllipsizeMode.MIDDLE;
        caixa.add_child(rotulo);
        const moldura = new St.Bin({child: icone, style_class: 'beira-leque-icone'});
        moldura.set_pivot_point(0.5, 0.5);
        caixa.add_child(moldura);
        if (this._lado === St.Side.BOTTOM) {
            caixa.style = `margin-right: ${LADO_DO_LEQUE - Math.round(altura ** 2 * 0.9)}px;`;
            moldura.rotation_angle_z = altura * 1.6;
        }
        return caixa;
    }

    // Os itens saem da dock, um pouco depois do outro.
    _surgir(item, altura) {
        if (!St.Settings.get().enable_animations || this._settings.get_boolean('dock-power-save'))
            return;
        item.set({opacity: 0, translation_y: 24 + altura * 14});
        item.ease({
            opacity: 255, translation_y: 0, delay: altura * 12, duration: 220,
            mode: Clutter.AnimationMode.EASE_OUT_CUBIC,
        });
    }

    // Imagens e documentos que já têm miniatura no sistema aparecem com ela.
    _miniatura(arquivo, icone, leitura) {
        arquivo.query_info_async('thumbnail::path,thumbnail::is-valid', Gio.FileQueryInfoFlags.NONE,
            GLib.PRIORITY_DEFAULT_IDLE, leitura, (f, res) => {
                try {
                    const info = f.query_info_finish(res);
                    const caminho = info.get_attribute_byte_string('thumbnail::path');
                    if (caminho && info.get_attribute_boolean('thumbnail::is-valid') && !leitura.is_cancelled())
                        icone.gicon = new Gio.FileIcon({file: Gio.File.new_for_path(caminho)});
                } catch (e) {
                    if (!e.matches?.(Gio.IOErrorEnum, Gio.IOErrorEnum.CANCELLED))
                        console.debug(`Miniatura indisponível: ${e.message}`);
                }
            });
    }

    comArquivo(arquivo, id, acao) {
        arquivo.query_info_async('standard::type,id::file', Gio.FileQueryInfoFlags.NOFOLLOW_SYMLINKS,
            GLib.PRIORITY_DEFAULT, null, (f, res) => {
                try {
                    const info = f.query_info_finish(res);
                    if (info.get_file_type() !== Gio.FileType.REGULAR || info.get_attribute_string('id::file') !== id)
                        throw new Error(tr('O arquivo mudou. Abra Downloads novamente.'));
                    acao(f);
                } catch (e) {
                    Main.notifyError(tr('Não foi possível concluir'), e.message);
                }
            });
    }

    destruir() {
        this._leitura?.cancel();
        this.menu.close(false);
    }
}

// Limita o deslocamento à borda para preservar a nitidez dos ícones.
const Lente = GObject.registerClass(class BeiraLente extends Shell.GLSLEffect {
    vfunc_build_pipeline() {
        this.add_glsl_snippet(Cogl.SnippetHook.FRAGMENT, 'uniform vec2 tamanho; uniform vec4 pintura;', `
            vec2 uv = cogl_tex_coord_in[0].xy;
            vec2 meio = tamanho * 0.5;
            vec2 p = uv * pintura.zw + pintura.xy - meio;
            float raio = min(19.0, meio.y);
            vec2 canto = abs(p) - meio + raio;
            vec2 borda = max(canto, vec2(0.0));
            float d = raio - length(borda) - min(max(canto.x, canto.y), 0.0);
            vec2 normal = sign(p) * borda / max(length(borda), 0.001);
            float faixa = 1.0 - smoothstep(0.0, 6.0, d);
            vec2 origem = uv - normal * faixa * clamp(d, 0.0, 2.0) / pintura.zw;
            vec4 cor = texture2D(cogl_sampler0, origem);
            float luz = dot(normal, vec2(-0.45, -0.89));
            float brilho = smoothstep(-1.0, 1.0, d) * faixa * (0.06 + 0.16 * max(luz, 0.0));
            cor.rgb = mix(cor.rgb, vec3(cor.a), brilho);
            cogl_color_out = cor * cogl_color_in;
        `, true);
    }
});

// O primeiro filho fica atrás do conteúdo do segundo, do mesmo tamanho.
const Camadas = GObject.registerClass(class BeiraCamadas extends Clutter.LayoutManager {
    vfunc_get_preferred_width(caixa, altura) {
        return caixa.get_last_child()?.get_preferred_width(altura) ?? [0, 0];
    }

    vfunc_get_preferred_height(caixa, largura) {
        return caixa.get_last_child()?.get_preferred_height(largura) ?? [0, 0];
    }

    vfunc_allocate(caixa, area) {
        const moldura = caixa.get_last_child();
        moldura.allocate(area);
        const conteudo = moldura.get_first_child();
        if (conteudo && moldura !== caixa.get_first_child())
            caixa.get_first_child().allocate(conteudo.get_allocation_box());
    }
});

export class Dock {
    flutuante = true;

    constructor(settings, indice = null) {
        this._settings = settings;
        this._indice = indice;
        this.posicao = settings.get_string('dock-position');
        this.vertical = this.posicao !== 'bottom';
        this.lado = St.Side[this.posicao.toUpperCase()];
        this.principal = indice === null;
        this.painel = new St.BoxLayout({
            name: this.vertical ? 'beira-lateral' : 'panel', style_class: 'chromeos-shelf beira-dock',
            reactive: true, x_align: CENTRO, y_align: Clutter.ActorAlign.START,
        });
        this.esquerda = new St.BoxLayout();
        this.centro = new St.BoxLayout();
        this.direita = new St.BoxLayout({style_class: 'beira-pastas'});
        for (const parte of [this.esquerda, this.centro, this.direita])
            this.painel.add_child(parte);
        this._recentes = new St.BoxLayout();
        this.direita.add_child(this._recentes);
        this._observarRecentes();
        this._downloads = pasta(tr('Pasta de downloads'), 'folder-download');
        this.direita.add_child(this._downloads);
        this.pilha = new Pilha(this._downloads, settings, this.lado);
        this._pastas = pasta(tr('Pastas fixadas'), 'folder');
        this.direita.add_child(this._pastas);
        const menu = menuDaDock(this._pastas, this.lado);
        const atualizarPastas = () => {
            menu.close(false);
            menu.removeAll();
            const caminhos = new Set(settings.get_strv('dock-folders').filter(p => GLib.path_is_absolute(p)));
            this._pastas.visible = caminhos.size > 0;
            const nomes = [...caminhos].map(p => GLib.path_get_basename(p));
            for (const caminho of caminhos) {
                const local = Gio.File.new_for_path(caminho);
                const nome = local.get_basename();
                const titulo = nomes.indexOf(nome) === nomes.lastIndexOf(nome) ? nome : local.get_parse_name();
                const item = menu.addAction(titulo, () => mostrarNoGerenciador(local, 'ShowFolders'), 'folder-symbolic');
                item.label.style = 'max-width: 32em;';
                item.accessible_name = local.get_parse_name();
            }
        };
        settings.connectObject('changed::dock-folders', atualizarPastas, this);
        atualizarPastas();
        this._lixeira = pasta(tr('Lixeira'), 'user-trash');
        this.direita.add_child(this._lixeira);
        this._observarLixeira();
        this._miniaturas = new St.BoxLayout();
        this.direita.insert_child_below(this._miniaturas, this._lixeira);
        // No encerramento do Shell o painel pode sumir antes de disable().
        this.painel.connect('destroy', () => {
            this._encerrado = true;
            if (this._pendente)
                GLib.source_remove(this._pendente);
            this._pendente = 0;
        });
        const agendar = () => {
            if (!this._encerrado && !this._pendente)
                this._pendente = GLib.idle_add_once(GLib.PRIORITY_DEFAULT, () => {
                    this._pendente = 0;
                    this._minimizadas();
                });
        };
        const acompanharMesa = () => {
            this._mesa?.disconnectObject(this);
            this._mesa = global.workspace_manager.get_active_workspace();
            this._mesa.connectObject('window-added', agendar, 'window-removed', agendar, this);
            agendar();
        };
        global.workspace_manager.connectObject('active-workspace-changed', acompanharMesa, this);
        acompanharMesa();
        global.window_manager.connectObject('minimize', agendar, 'unminimize', agendar, this);
        global.display.connectObject('window-entered-monitor', agendar, this);
        settings.connectObject('changed::all-monitors', agendar, this);
        this._pastas.connect('notify::visible', agendar);
        this._recentes.connect(this.vertical ? 'notify::height' : 'notify::width', agendar);
        this._separador = new St.Widget({
            reactive: true, can_focus: true, style_class: 'beira-separador',
            accessible_name: tr('Tamanho dos ícones'),
        });
        this._separador.add_child(new St.Widget({
            style_class: 'beira-traco', x_align: CENTRO, y_expand: true,
        }));
        this._separador.layout_manager = new Clutter.BinLayout();
        this.painel.insert_child_below(this._separador, this.direita);
        if (this.vertical) {
            this.painel.add_style_class_name('beira-lateral');
            this.painel.x_align = this.posicao === 'left' ? Clutter.ActorAlign.END : Clutter.ActorAlign.START;
            this.painel.y_align = CENTRO;
            for (const parte of [this.painel, this.esquerda, this.centro, this.direita, this._recentes, this._miniaturas])
                parte.orientation = Clutter.Orientation.VERTICAL;
            const traco = this._separador.get_first_child();
            traco.x_expand = true;
            traco.x_align = Clutter.ActorAlign.FILL;
            traco.y_align = CENTRO;
        }
        this._ajustarSeparador();
        this._bordas = [new St.Widget({width: 0}), new St.Widget({width: 0})];
        this.painel.insert_child_at_index(this._bordas[0], 0);
        this.painel.add_child(this._bordas[1]);
        this.painel.connect('captured-event', (_ator, evento) => {
            if (evento.type() === Clutter.EventType.MOTION && !this._arrasto)
                this._onda(evento.get_coords()[this.vertical ? 1 : 0]);
            return Clutter.EVENT_PROPAGATE;
        });
        this.painel.connectObject('leave-event', () => {
            if (!this.painel.has_pointer)
                this._onda(null);
            return Clutter.EVENT_PROPAGATE;
        }, this.centro);
        // O vidro fica atrás dos ícones: dentro do painel, os que crescem sairiam deformados na borda.
        this.fundo = new St.Widget({style_class: 'beira-placa-dock'});
        this.caixa = new St.Widget({layout_manager: new Camadas()});
        this.caixa.add_child(this.fundo);
        // O vidro acompanha a dock quando ela se oculta.
        for (const o of ['translation-x', 'translation-y', 'opacity'])
            this.painel.bind_property(o, this.fundo, o, GObject.BindingFlags.SYNC_CREATE);
        this.caixa.add_child(new St.Bin({child: this.painel}));
        Main.layoutManager.addChrome(this.caixa, {affectsStruts: true, trackFullscreen: true});
        const ampliar = () => {
            this._zoom = settings.get_int('dock-magnification') / 100;
            this._onda(null);
        };
        settings.connectObject('changed::dock-magnification', ampliar, this);
        ampliar();
        settings.connectObject('changed::dock-icon-size', () => this._posicionar(), this);
        St.ThemeContext.get_for_stage(global.stage).connectObject('notify::scale-factor', () => this._posicionar(), this);
        if (this.principal)
            Main.layoutManager.connectObject('monitors-changed', () => this._posicionar(), this);
        this._posicionar();
        const st = St.Settings.get();
        const dimensionar = () => {
            const lente = this.fundo.get_effect('beira-lente');
            if (!lente || !this.fundo.has_allocation())
                return;
            const escala = St.ThemeContext.get_for_stage(global.stage).scaleFactor;
            const caixa = this.fundo.get_allocation_box();
            const externa = this.fundo.get_theme_node().get_paint_box(caixa);
            lente.set_uniform_float(lente.get_uniform_location('tamanho'), 2,
                [Math.max(1, caixa.get_width() / escala), Math.max(1, caixa.get_height() / escala)]);
            lente.set_uniform_float(lente.get_uniform_location('pintura'), 4,
                [externa.x1 - caixa.x1, externa.y1 - caixa.y1, externa.get_width(), externa.get_height()]
                    .map(v => v / escala));
        };
        this.fundo.connect('notify::allocation', dimensionar);
        const vidro = () => {
            this._economia = settings.get_boolean('dock-power-save');
            if (this._economia)
                this._onda(null);
            if (st.high_contrast)
                this.fundo.add_style_class_name('beira-opaco');
            else
                this.fundo.remove_style_class_name('beira-opaco');
            this.fundo.remove_effect_by_name('beira-vidro');
            this.fundo.remove_effect_by_name('beira-lente');
            this.fundo.remove_style_class_name('beira-translucida');
            if (!this._economia && settings.get_boolean('dock-blur') && !st.high_contrast) {
                // Fora de 100%, o desfoque do GNOME copia o pedaço errado da tela.
                if (this.monitor && global.display.get_monitor_scale(this.indice) === 1) {
                    this.fundo.add_effect_with_name('beira-vidro', new Shell.BlurEffect({
                        mode: Shell.BlurMode.BACKGROUND, radius: 28, brightness: 1,
                    }));
                    // Só com o desfoque: sem ele, o que está atrás atrapalharia.
                    this.fundo.add_style_class_name('beira-translucida');
                }
                this.fundo.add_effect_with_name('beira-lente', new Lente());
                dimensionar();
            }
        };
        settings.connectObject('changed::dock-blur', vidro, 'changed::dock-power-save', vidro, this);
        Main.layoutManager.connectObject('monitors-changed', vidro, this.painel);
        st.connectObject('notify::high-contrast', vidro, 'notify::enable-animations', () => this._onda(null), this);
        vidro();
    }

    _observarRecentes() {
        const sistema = Shell.AppSystem.get_default();
        const controles = ParentalControlsManager.getDefault();
        const settings = this._settings;
        const caixa = this._recentes;
        let ids = [];
        const permitido = app => app?.app_info && app.state === Shell.AppState.STOPPED &&
            !global.settings.get_strv('favorite-apps').includes(app.get_id()) && controles.shouldShowApp(app.app_info);
        const atualizar = () => {
            caixa.destroy_all_children();
            if (!settings.get_boolean('dock-recent-apps')) {
                ids = [];
                return;
            }
            const tamanho = settings.get_int('dock-icon-size');
            const apps = ids.map(id => sistema.lookup_app(id)).filter(permitido);
            ids = apps.map(app => app.get_id());
            for (const app of apps) {
                const botao = new St.Button({
                    accessible_name: app.get_name(), can_focus: true, y_align: CENTRO,
                    style_class: 'beira-pasta', child: app.create_icon_texture(tamanho),
                });
                botao.connect('clicked', () => app.activate());
                caixa.add_child(botao);
            }
            if (ids.length)
                caixa.add_child(new St.Widget({style_class: 'beira-traco', style: 'margin: 8px 6px;'}));
        };
        sistema.connectObject('app-state-changed', (_s, app) => {
            if (!settings.get_boolean('dock-recent-apps'))
                return;
            const id = app.get_id();
            if (permitido(app))
                ids = comRecente(ids, id, 3);
            else if (!ids.includes(id))
                return;
            atualizar();
        }, 'installed-changed', atualizar, caixa);
        controles.connectObject('app-filter-changed', atualizar, caixa);
        global.settings.connectObject('changed::favorite-apps', atualizar, caixa);
        settings.connectObject('changed::dock-recent-apps', atualizar, 'changed::dock-icon-size', atualizar, caixa);
    }

    _confirmarLixeira(arquivo, id) {
        const dialogo = new ModalDialog.ModalDialog({destroyOnClose: true});
        this._dialogoLixeira = dialogo;
        dialogo.connect('destroy', () => {
            if (this._dialogoLixeira === dialogo)
                this._dialogoLixeira = null;
        });
        dialogo.contentLayout.add_child(new St.Label({text: tr('Mover para a lixeira')}));
        const caminho = new St.Label({text: arquivo.get_path(), style: 'max-width: 420px;'});
        caminho.clutter_text.line_wrap = true;
        dialogo.contentLayout.add_child(caminho);
        dialogo.addButton({label: tr('Cancelar'), action: () => dialogo.close(), key: Clutter.KEY_Escape, default: true});
        dialogo.addButton({label: tr('Mover para a lixeira'), action: () => {
            dialogo.close();
            this.pilha.comArquivo(arquivo, id, f => {
                f.trash_async(GLib.PRIORITY_DEFAULT, null, (a, r) => {
                    try {
                        a.trash_finish(r);
                        Main.notify(tr('Lixeira'), tr('Para recuperar o arquivo, abra a Lixeira e escolha Restaurar.'));
                    } catch (e) {
                        Main.notifyError(tr('Não foi possível concluir'), e.message);
                    }
                });
            });
        }});
        if (!dialogo.open())
            dialogo.destroy();
    }

    _observarLixeira() {
        const local = Gio.File.new_for_uri('trash:///');
        // A ação nativa de desafixar respeita as restrições de favoritos do GNOME.
        const desafixar = () => this.centro.get_first_child()?._showAppsIcon;
        this._lixeira._delegate = {
            handleDragOver: origem => origem?.pilha === this.pilha
                ? DND.DragMotionResult.MOVE_DROP : desafixar()?.handleDragOver(origem) ?? DND.DragMotionResult.CONTINUE,
            acceptDrop: origem => {
                if (origem?.pilha !== this.pilha)
                    return desafixar()?.acceptDrop(origem) ?? false;
                if (this._confirmacao)
                    return false;
                // O arraste precisa liberar o teclado antes de abrir o diálogo.
                this._confirmacao = GLib.idle_add_once(GLib.PRIORITY_DEFAULT_IDLE, () => {
                    this._confirmacao = 0;
                    this.pilha.menu.close(false);
                    this._confirmarLixeira(origem.arquivo, origem.id);
                });
                return true;
            },
        };
        this._lixeira.connect('clicked', () => mostrarNoGerenciador(local, 'ShowFolders'));
        const atualizar = () => {
            this._consulta?.cancel();
            const consulta = new Gio.Cancellable();
            this._consulta = consulta;
            local.query_info_async('trash::item-count', Gio.FileQueryInfoFlags.NONE,
                GLib.PRIORITY_DEFAULT, consulta, (pasta, resultado) => {
                    if (consulta.is_cancelled())
                        return;
                    try {
                        const info = pasta.query_info_finish(resultado);
                        this._lixeira.child.icon_name = info.get_attribute_uint32('trash::item-count')
                            ? 'user-trash-full' : 'user-trash';
                    } catch (e) {
                        if (!e.matches(Gio.IOErrorEnum, Gio.IOErrorEnum.NOT_SUPPORTED))
                            console.warn(e.message);
                    }
                });
        };
        try {
            this._monitorLixeira = local.monitor_directory(Gio.FileMonitorFlags.NONE, null);
            this._monitorLixeira.connect('changed', atualizar);
            atualizar();
        } catch (e) {
            // Sem o backend do GVfs o botão ainda abre o gerenciador de arquivos.
            if (!e.matches(Gio.IOErrorEnum, Gio.IOErrorEnum.NOT_SUPPORTED))
                console.warn(e.message);
        }
    }

    _minimizadas() {
        if (!this.monitor)
            return;
        this._miniaturas.destroy_all_children();
        const todas = !this._settings.get_boolean('all-monitors');
        const janelas = global.display.get_tab_list(Meta.TabList.NORMAL_ALL, this._mesa)
            .filter(j => j.minimized && !noPalco.has(j) && !j.skip_taskbar && j.get_compositor_private() &&
                (todas || j.get_monitor() === this.indice));
        const {scaleFactor} = St.ThemeContext.get_for_stage(global.stage);
        const tamanho = this._settings.get_int('dock-icon-size') * scaleFactor;
        // Preserve espaço para um app, as duas setas e as margens da dock.
        const total = this.vertical ? this.monitor.height : this.monitor.width;
        const medir = a => this.vertical ? a.get_preferred_height(-1)[1] : a.get_preferred_width(-1)[1];
        const livre = total - medir(this.esquerda) - medir(this.direita) - (this.vertical ? 208 : 144) * scaleFactor;
        const largura = Math.min(total / 3, livre);
        const limite = Math.max(1, Math.floor(largura / (tamanho + 8 * scaleFactor)));
        const visiveis = janelas.length > limite ? limite - 1 : janelas.length;
        for (const janela of janelas.slice(0, visiveis)) {
            const botao = new St.Button({
                style_class: 'beira-pasta', can_focus: true, y_align: CENTRO,
                accessible_name: janela.get_title() || tr('Aplicativos'),
                child: reflexo(janela, tamanho),
            });
            botao.connect('clicked', () => Main.activateWindow(janela));
            this._miniaturas.add_child(botao);
        }
        if (visiveis === janelas.length)
            return;
        const mais = new St.Button({
            label: `+${janelas.length - visiveis}`, style_class: 'beira-pasta',
            can_focus: true, y_align: CENTRO, accessible_name: tr('Mais janelas minimizadas'),
        });
        this._miniaturas.add_child(mais);
        const menu = menuDaDock(mais, this.lado);
        for (const janela of janelas.slice(visiveis))
            menu.addAction(janela.get_title() || tr('Aplicativos'), () => Main.activateWindow(janela));
    }

    _onda(x) {
        if (this._economia && x !== null)
            return;
        const apps = this.centro.get_first_child();
        if (!apps || !this.monitor)
            return;
        const botoes = [this.esquerda.get_first_child(),
            ...apps._box.get_children().map(item => item.child?.app ? item.child : item),
            this._separador, ...this._recentes.get_children().filter(b => b instanceof St.Button),
            this._downloads, this._pastas, ...this._miniaturas.get_children(), this._lixeira];
        const {scaleFactor} = St.ThemeContext.get_for_stage(global.stage);
        const passo = (apps.iconSize + 12) * scaleFactor;
        const eixo = this.vertical ? 'height' : 'width';
        const folga = (this.caixa[eixo] - this.painel[eixo]) / 2 + this._bordas[0][eixo];
        const animar = !apps._rolagem && St.Settings.get().enable_animations && x !== null;
        const largura = animar ? Math.max(0, Math.min(Math.ceil(passo * 1.35 * this._zoom), Math.floor(folga))) : 0;
        if (this._largura !== largura) {
            this._largura = largura;
            for (const borda of this._bordas)
                borda.ease({[eixo]: largura, duration: animar ? 90 : 160, mode: Clutter.AnimationMode.EASE_OUT_QUAD});
        }
        for (const botao of botoes) {
            if (!botao?.mapped)
                continue;
            if (this.vertical)
                botao.set_pivot_point(this.posicao === 'left' ? 0 : 1, 0.5);
            else
                botao.set_pivot_point(0.5, 1);
            const [bx, by] = botao.get_transformed_position();
            const centro = this.vertical ? by + botao.height * botao.scale_y / 2 - botao.translation_y
                : bx + botao.width * botao.scale_x / 2 - botao.translation_x;
            const onda = animar ? ondaDaDock(centro - x, passo, largura) : {x: 0, escala: 1};
            const escala = botao === this._separador ? 1 : onda.escala;
            botao.ease({scale_x: escala, scale_y: escala, [this.vertical ? 'translation_y' : 'translation_x']: onda.x,
                duration: x === null ? 160 : 90, mode: Clutter.AnimationMode.EASE_OUT_QUAD});
        }
    }

    _ajustarSeparador() {
        const distancia = evento => {
            const [x, y] = evento.get_coords();
            return this.vertical ? (this.posicao === 'left' ? -x : x) : y;
        };
        const tamanho = () => this._settings.get_int('dock-icon-size');
        const mudar = valor => this._settings.set_int('dock-icon-size', Math.clamp(Math.round(valor), 20, 64));
        this._separador.connect('button-press-event', (_ator, evento) => {
            if (evento.get_button() !== Clutter.BUTTON_PRIMARY || this._arrasto)
                return Clutter.EVENT_PROPAGATE;
            this._arrasto = {inicio: distancia(evento), tamanho: tamanho(), grab: global.stage.grab(this._separador)};
            this._onda(null);
            return Clutter.EVENT_STOP;
        });
        this._separador.connect('motion-event', (_ator, evento) => {
            if (!this._arrasto)
                return Clutter.EVENT_PROPAGATE;
            const {scaleFactor} = St.ThemeContext.get_for_stage(global.stage);
            mudar(this._arrasto.tamanho + (this._arrasto.inicio - distancia(evento)) / scaleFactor);
            return Clutter.EVENT_STOP;
        });
        this._separador.connect('button-release-event', () => {
            this._arrasto?.grab.dismiss();
            this._arrasto = null;
            return Clutter.EVENT_STOP;
        });
        this._separador.connect('key-press-event', (_ator, evento) => {
            const tecla = evento.get_key_symbol();
            if (tecla !== Clutter.KEY_Up && tecla !== Clutter.KEY_Down)
                return Clutter.EVENT_PROPAGATE;
            mudar(tamanho() + (tecla === Clutter.KEY_Up ? 2 : -2));
            return Clutter.EVENT_STOP;
        });
    }

    get indice() {
        return this._indice ?? Main.layoutManager.primaryIndex;
    }

    get monitor() {
        return Main.layoutManager.monitors[this.indice];
    }

    _posicionar() {
        if (!this.monitor)
            return;
        const {x, y, width, height} = this.monitor;
        const {scaleFactor} = St.ThemeContext.get_for_stage(global.stage);
        this._onda(null);
        const tamanho = this._settings.get_int('dock-icon-size');
        this._downloads.child.icon_size = tamanho;
        this._pastas.child.icon_size = tamanho;
        this._lixeira.child.icon_size = tamanho;
        this._minimizadas();
        const altura = alturaDaBarra(this._settings) * scaleFactor;
        if (this.vertical) {
            this.painel.width = altura - 10 * scaleFactor;
            const topo = this.principal ? 32 * scaleFactor : 0;
            this.caixa.set_size(altura, height - topo);
            this.caixa.set_position(this.posicao === 'left' ? x : x + width - altura, y + topo);
            return;
        }
        this.painel.height = altura - 10 * scaleFactor;
        this.caixa.set_size(width, altura);
        this.caixa.set_position(x, y + height - this.caixa.height);
    }

    destruir() {
        this._arrasto?.grab.dismiss();
        this._consulta?.cancel();
        this._monitorLixeira?.cancel();
        if (this._confirmacao)
            GLib.source_remove(this._confirmacao);
        this._dialogoLixeira?.destroy();
        this._mesa.disconnectObject(this);
        global.workspace_manager.disconnectObject(this);
        global.window_manager.disconnectObject(this);
        global.display.disconnectObject(this);
        this.pilha.destruir();
        this._settings.disconnectObject(this);
        St.Settings.get().disconnectObject(this);
        Main.layoutManager.disconnectObject(this);
        St.ThemeContext.get_for_stage(global.stage).disconnectObject(this);
        this.caixa.destroy();
    }
}

// O Shell controla a posição, a escala e a conclusão da animação. O shader só
// estreita a borda voltada para a dock em direção ao ícone durante a transição nativa.
const Funil = GObject.registerClass(class BeiraFunil extends Shell.GLSLEffect {
    vfunc_build_pipeline() {
        this.add_glsl_snippet(Cogl.SnippetHook.FRAGMENT,
            'uniform float alvo; uniform float forca; uniform float lado;', `
            vec2 uv = cogl_tex_coord_in[0].xy;
            if (lado != 0.0)
                uv = uv.yx;
            float largura = 1.0 - forca * smoothstep(0.0, 1.0, lado < 0.0 ? 1.0 - uv.y : uv.y);
            uv.x = alvo + (uv.x - alvo) / largura;
            cogl_color_out = uv.x < 0.0 || uv.x > 1.0
                ? vec4(0.0) : texture2D(cogl_sampler0, lado == 0.0 ? uv : uv.yx) * cogl_color_in;
            `, true);
    }
});

function curvar(_wm, ator, posicao) {
    const transicao = ator.get_transition('scale-x');
    if (!transicao || !St.Settings.get().enable_animations || St.Settings.get().high_contrast)
        return;
    const [ok, icone] = ator.meta_window.get_icon_geometry();
    if (!ok || !ator.width)
        return;
    for (const nome of ['x', 'y', 'scale-x', 'scale-y', 'opacity'])
        ator.get_transition(nome)?.set_progress_mode(Clutter.AnimationMode.EASE_IN_OUT_QUAD);
    const efeito = new Funil();
    const inicio = ator.meta_window.get_buffer_rect();
    const lado = posicao === 'bottom' ? 0 : posicao === 'left' ? -1 : 1;
    const alvo = Math.clamp(lado ? (icone.y + icone.height / 2 - inicio.y) / ator.height
        : (icone.x + icone.width / 2 - inicio.x) / ator.width, 0, 1);
    efeito.set_uniform_float(efeito.get_uniform_location('lado'), 1, [lado]);
    efeito.set_uniform_float(efeito.get_uniform_location('alvo'), 1, [alvo]);
    const forca = efeito.get_uniform_location('forca');
    ator.add_effect_with_name('beira-funil', efeito);
    transicao.connectObject('new-frame', () => {
        const t = transicao.get_progress();
        efeito.forca = 3.6 * t * (1 - t);
        efeito.set_uniform_float(forca, 1, [efeito.forca]);
        efeito.queue_repaint();
    }, 'stopped', () => {
        transicao.disconnectObject(efeito);
        if (ator.get_effect('beira-funil') === efeito)
            ator.remove_effect(efeito);
    }, efeito);
}

export class Topo {
    constructor(conteudo, {settings, abrirPreferencias}) {
        this._conteudo = conteudo;
        let movendo = false;
        const fundo = () => {
            const mesa = global.workspace_manager.get_active_workspace();
            const opaco = movendo || St.Settings.get().high_contrast || mesa.list_windows().some(j =>
                j.get_monitor() === Main.layoutManager.primaryIndex && j.showing_on_its_workspace() &&
                (j.is_maximized() || j.is_fullscreen()));
            if (opaco)
                Main.panel.add_style_class_name('beira-opaco');
            else
                Main.panel.remove_style_class_name('beira-opaco');
        };
        const animar = (wm, ator) => {
            if (!settings.get_boolean('dock-power-save') && settings.get_boolean('dock-funnel'))
                curvar(wm, ator, settings.get_string('dock-position'));
        };
        global.window_manager.connectObject('minimize', animar, 'unminimize', animar, this);
        global.window_manager.connectObject('map', fundo, 'destroy', fundo, 'minimize', fundo,
            'unminimize', fundo, 'size-changed', fundo, 'switch-workspace', fundo, this);
        global.display.connectObject('window-entered-monitor', fundo, 'restacked', fundo,
            'grab-op-begin', (_d, janela, op) => {
                movendo = op === Meta.GrabOp.MOVING && janela?.get_monitor() === Main.layoutManager.primaryIndex;
                fundo();
            },
            'grab-op-end', () => {
                movendo = false;
                fundo();
            }, this);
        Main.layoutManager.connectObject('monitors-changed', fundo, this);
        St.Settings.get().connectObject('notify::high-contrast', fundo, this);
        fundo();
        const sistema = SystemActions.getDefault();
        this._menu = new PanelMenu.Button(0, tr('Sistema'));
        this._menu.add_child(new St.Icon({icon_name: 'start-here-symbolic', icon_size: 17}));
        this._app = new PanelMenu.Button(0, tr('Aplicativos'));
        const nome = new St.Label({style_class: 'beira-sistema', y_align: CENTRO});
        this._app.add_child(nome);
        this._app.setMenu(new MenuDoApp(this._app, St.Side.TOP, {favoritesSection: true, showSingleWindows: true}));
        const acoes = new PopupMenu.PopupMenuSection();
        this._app.menu.addMenuItem(acoes, 0);
        this._tracker = Shell.WindowTracker.get_default();
        const janelas = () => this._tracker.focus_app?.get_windows().filter(j => !j.skip_taskbar) ?? [];
        // A ordem de Shell.App.get_windows() pode começar por uma janela minimizada.
        let alvo = null;
        const minimizar = acoes.addAction(tr('Minimizar'), () => {
            if (janelas().includes(alvo) && alvo.can_minimize())
                alvo.minimize();
        });
        this._app.menu.configurarMac(settings);
        const fechar = acoes.addAction(tr('Fechar janela'), () => {
            if (janelas().includes(alvo) && alvo.can_close())
                alvo.delete(global.get_current_time());
        });
        this._app.menu.connect('open-state-changed', (_menu, aberto) => {
            if (!aberto)
                return;
            const lista = janelas();
            alvo = lista.find(j => j === global.display.focus_window);
            minimizar.visible = !!alvo?.can_minimize();
            fechar.visible = !!alvo?.can_close();
        });
        const atualizar = () => {
            const app = this._tracker.focus_app;
            nome.text = app?.get_name() ?? 'Beira';
            this._app.accessible_name = nome.text;
            this._app.menu.setApp(app);
            this._app.setSensitive(!!app);
        };
        this._tracker.connectObject('notify::focus-app', atualizar, this);
        atualizar();
        const {menu} = this._menu;
        const ajustes = Shell.AppSystem.get_default().lookup_app('org.gnome.Settings.desktop');
        if (ajustes)
            menu.addAction(tr('Ajustes do sistema'), () => ajustes.activate());
        const separar = () => menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
        menu.addAction(tr('Configurações da barra'), abrirPreferencias);
        separar();
        menu.addAction(tr('Ver todas as janelas'), () => Main.overview.show());
        separar();
        menu.addAction(tr('Desligar o computador'), () => sistema.activatePowerOff());
        separar();
        menu.addAction(tr('Bloquear a tela'), () => sistema.activateLockScreen());
        menu.addAction(tr('Encerrar sessão'), () => sistema.activateLogout());
        Main.panel.addToStatusArea('beira-sistema', this._menu, 0, 'left');
        Main.panel.addToStatusArea('beira-app', this._app, 1, 'left');
        this._menus = new MenusApp();
        const flags = Meta.KeyBindingFlags.IGNORE_AUTOREPEAT;
        Main.wm.addKeybinding('mac-hide-app', settings, flags, Shell.ActionMode.NORMAL,
            () => this._app.menu.ocultar());
        Main.wm.addKeybinding('mac-quit-app', settings, flags, Shell.ActionMode.NORMAL,
            () => this._tracker.focus_app?.request_quit());
        this._busca = new St.Button({
            accessible_name: tr('Busca rápida'), can_focus: true, style_class: 'panel-button',
            child: new St.Icon({icon_name: 'edit-find-symbolic', icon_size: 16, style_class: 'system-status-icon'}),
        });
        this._busca.connect('clicked', () => this.buscar());
        Main.panel._rightBox.insert_child_at_index(this._busca, 0);
        Main.uiGroup.add_style_class_name('beira-mac');
        Main.layoutManager.overviewGroup.add_style_class_name('beira-visao');
        // O GNOME reserva Super+Espaço mesmo com um único idioma. Preserve as outras combinações.
        const fontes = getInputSourceManager();
        this._teclas = new Gio.Settings({schema_id: 'org.gnome.desktop.wm.keybindings'});
        this._atalho((display, janela, evento, tecla) => {
            if (evento?.get_key_symbol() === Clutter.KEY_space && this._teclas.get_strv('switch-input-source').includes('<Super>space') &&
                fontes._mruSources.length < 2 &&
                (Main.actionMode === Shell.ActionMode.NORMAL || conteudo.launcher.painel.menu.isOpen))
                this.buscar();
            else
                fontes._switchInputSource(display, janela, evento, tecla);
        });
    }

    buscar() {
        this._conteudo.launcher.painel.buscaRapida();
    }

    _atalho(acao) {
        const nome = 'switch-input-source';
        Main.wm.removeKeybinding(nome);
        getInputSourceManager()._keybindingAction = Main.wm.addKeybinding(nome,
            this._teclas,
            Meta.KeyBindingFlags.NONE, Shell.ActionMode.ALL, acao);
    }

    destruir() {
        const fontes = getInputSourceManager();
        this._atalho(fontes._switchInputSource.bind(fontes));
        this._tracker.disconnectObject(this);
        global.window_manager.disconnectObject(this);
        global.display.disconnectObject(this);
        Main.layoutManager.disconnectObject(this);
        St.Settings.get().disconnectObject(this);
        Main.panel.remove_style_class_name('beira-opaco');
        for (const ator of global.get_window_actors())
            ator.remove_effect_by_name('beira-funil');
        Main.wm.removeKeybinding('mac-hide-app');
        Main.wm.removeKeybinding('mac-quit-app');
        this._menus.destruir();
        this._busca.destroy();
        this._app.destroy();
        this._menu.destroy();
        Main.uiGroup.remove_style_class_name('beira-mac');
        Main.layoutManager.overviewGroup.remove_style_class_name('beira-visao');
    }
}
